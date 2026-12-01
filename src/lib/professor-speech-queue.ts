"use client";

import { useSyncExternalStore } from "react";
import { audioCoordinator } from "./audio-coordinator";
import {
  formatTextForSpeech,
  segmentTextForTts,
  type SpeechSubject,
} from "./speech-formatter";
import type { TtsModelTier } from "./voice";

export type SpeechQueueStatus =
  | "idle"
  | "synthesizing"
  | "playing"
  | "paused"
  | "autoplay_blocked"
  | "error";

export interface ProfessorSpeechSnapshot {
  activeResponseId: string | null;
  status: SpeechQueueStatus;
  segmentIndex: number;
  totalSegments: number;
  rate: number;
  engine: "gemini" | "browser" | null;
  errorReason: string | null;
}

const SERVER_SNAPSHOT: ProfessorSpeechSnapshot = {
  activeResponseId: null,
  status: "idle",
  segmentIndex: 0,
  totalSegments: 0,
  rate: 1.0,
  engine: null,
  errorReason: null,
};

interface QueuedSegment {
  index: number;
  spokenText: string;
  state: "pending" | "fetching" | "ready" | "fallback" | "played" | "failed";
  blobUrl?: string;
  controller?: AbortController;
}

interface BeginOptions {
  rate: number;
  modelTier: TtsModelTier;
  subject?: SpeechSubject;
  customApiKey?: string;
  autoPlay: boolean;
}

const MAX_BLOB_CACHE = 40;
const MAX_CONCURRENT_TTS = 2;
const PREFETCH_AHEAD = 2;
const FETCH_TIMEOUT_MS = 16_000;

function fnv1aHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

class ProfessorSpeechQueue {
  private generation = 0;
  private activeResponseId: string | null = null;
  private status: SpeechQueueStatus = "idle";
  private segments: QueuedSegment[] = [];
  private playIndex = 0;
  private finishedReceiving = false;
  private inFlightFetches = 0;
  private responseSegments = new Map<string, string[]>();
  private rate = 1.0;
  private modelTier: TtsModelTier = "gemini-3.8-flash-tts";
  private subject: SpeechSubject = "gd";
  private customApiKey?: string;
  private autoPlay = true;
  private engine: "gemini" | "browser" | null = null;
  private errorReason: string | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private browserUtterance: SpeechSynthesisUtterance | null = null;
  private blobCache = new Map<string, string>();
  private listeners = new Set<() => void>();
  private snapshot: ProfessorSpeechSnapshot = SERVER_SNAPSHOT;

  private rebuildSnapshot(): void {
    this.snapshot = {
      activeResponseId: this.activeResponseId,
      status: this.status,
      segmentIndex: this.playIndex,
      totalSegments: this.segments.length,
      rate: this.rate,
      engine: this.engine,
      errorReason: this.errorReason,
    };
  }

  private emit(): void {
    this.rebuildSnapshot();
    for (const fn of this.listeners) fn();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ProfessorSpeechSnapshot => this.snapshot;
  getServerSnapshot = (): ProfessorSpeechSnapshot => SERVER_SNAPSHOT;

  private getCacheKey(spokenText: string): string {
    return `${this.modelTier}:${spokenText.length}:${fnv1aHash(spokenText)}`;
  }

  private cacheGet(key: string): string | undefined {
    const val = this.blobCache.get(key);
    if (!val) return undefined;
    this.blobCache.delete(key);
    this.blobCache.set(key, val);
    return val;
  }

  private cacheSet(key: string, url: string): void {
    const previous = this.blobCache.get(key);
    this.blobCache.delete(key);
    this.blobCache.set(key, url);
    if (previous) this.revokeWhenUnused(previous);
    this.trimCache();
  }

  private retiredUrls = new Set<string>();

  private revokeWhenUnused(url: string): void {
    if (this.segments.slice(this.playIndex).some((segment) => segment.blobUrl === url)) {
      this.retiredUrls.add(url);
    } else {
      URL.revokeObjectURL(url);
      this.retiredUrls.delete(url);
    }
  }

  private trimCache(): void {
    for (const url of this.retiredUrls) this.revokeWhenUnused(url);
    while (this.blobCache.size > MAX_BLOB_CACHE) {
      const oldest = this.blobCache.entries().next().value;
      if (!oldest) break;
      this.blobCache.delete(oldest[0]);
      this.revokeWhenUnused(oldest[1]);
    }
  }

  /**
   * Call synchronously inside user click/submit handler so Safari/iOS trusts
   * the reused <audio> element for upcoming async playback.
   */
  primeAudioElement(): void {
    audioCoordinator.unlockAudioOnGesture();
    if (!this.audioEl) {
      this.audioEl = audioCoordinator.getPrimedAudioElement();
    }
  }

  beginResponse(responseId: string, opts: BeginOptions): void {
    this.stopInternal(true);
    this.generation++;
    this.activeResponseId = responseId;
    this.segments = [];
    this.playIndex = 0;
    this.finishedReceiving = false;
    this.rate = Math.max(0.75, Math.min(1.6, opts.rate || 1.0));
    this.modelTier = opts.modelTier;
    this.subject = opts.subject ?? "gd";
    this.customApiKey = opts.customApiKey;
    this.autoPlay = opts.autoPlay;
    this.engine = null;
    this.errorReason = null;
    this.status = opts.autoPlay ? "synthesizing" : "idle";
    this.emit();
  }

  enqueueText(responseId: string, rawChunk: string): void {
    if (responseId !== this.activeResponseId || !this.autoPlay) return;
    const isFirst = this.segments.length === 0;
    const pieces = segmentTextForTts(rawChunk, {
      firstChunkMaxChars: isFirst ? 240 : 480,
      maxChars: 520,
      subject: this.subject,
    });
    if (pieces.length === 0) return;

    for (const piece of pieces) {
      const spoken = piece.spokenText.trim();
      if (!spoken) continue;
      const cacheKey = this.getCacheKey(spoken);
      const cachedUrl = this.cacheGet(cacheKey);
      const list = this.responseSegments.get(responseId) ?? [];
      list.push(spoken);
      this.responseSegments.set(responseId, list);
      if (this.responseSegments.size > 30) {
        const oldest = this.responseSegments.keys().next().value;
        if (oldest) this.responseSegments.delete(oldest);
      }
      this.segments.push({
        index: this.segments.length,
        spokenText: spoken,
        state: cachedUrl ? "ready" : "pending",
        blobUrl: cachedUrl,
      });
    }

    if (this.status === "idle" && this.autoPlay) {
      this.status = "synthesizing";
    }
    this.emit();
    this.pump();
  }

  finishResponse(responseId: string): void {
    if (responseId !== this.activeResponseId) return;
    this.finishedReceiving = true;
    if (this.segments.length === 0) {
      this.status = "idle";
      this.emit();
      return;
    }
    this.pump();
  }

  replayResponse(responseId: string, fullText: string, opts: Omit<BeginOptions, "autoPlay">): void {
    this.primeAudioElement();
    const cachedList = this.responseSegments.get(responseId);
    this.beginResponse(responseId, { ...opts, autoPlay: true });
    const segmentTexts =
      cachedList && cachedList.length > 0
        ? cachedList
        : segmentTextForTts(fullText, {
            firstChunkMaxChars: 240,
            maxChars: 540,
            subject: opts.subject,
          })
            .map((p) => p.spokenText.trim())
            .filter(Boolean);
    for (const spoken of segmentTexts) {
      const cachedUrl = this.cacheGet(this.getCacheKey(spoken));
      this.segments.push({
        index: this.segments.length,
        spokenText: spoken,
        state: cachedUrl ? "ready" : "pending",
        blobUrl: cachedUrl,
      });
    }
    this.finishedReceiving = true;
    if (this.segments.length === 0) {
      this.status = "idle";
      this.emit();
      return;
    }
    this.emit();
    this.pump();
  }

  setRate(nextRate: number): void {
    const clamped = Math.max(0.75, Math.min(1.6, nextRate));
    this.rate = clamped;
    if (this.audioEl) {
      this.audioEl.playbackRate = clamped;
    }
    this.emit();
  }

  pause(): void {
    if (this.status !== "playing" && this.status !== "synthesizing") return;
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        if (window.speechSynthesis.speaking) window.speechSynthesis.pause();
      } catch {
        // ignore
      }
    }
    this.status = "paused";
    this.emit();
  }

  resume(): void {
    if (this.status !== "paused" && this.status !== "autoplay_blocked") return;
    this.primeAudioElement();
    const gen = this.generation;
    const responseId = this.activeResponseId;
    if (!responseId) return;

    audioCoordinator.claim({
      kind: "professor",
      id: responseId,
      label: "Professor IA",
      stop: () => this.stop(),
      pause: () => this.pause(),
    });

    if (this.audioEl?.onended && this.audioEl.paused && this.status === "paused") {
      this.status = "playing";
      this.emit();
      void this.audioEl.play().catch(() => {
        if (this.generation !== gen) return;
        this.status = "autoplay_blocked";
        this.emit();
      });
      return;
    }

    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      window.speechSynthesis.paused
    ) {
      window.speechSynthesis.resume();
      this.status = "playing";
      this.emit();
      return;
    }

    this.status = "synthesizing";
    this.emit();
    this.pump();
  }

  unlockAndPlayPending(): void {
    this.resume();
  }

  stop(): void {
    this.stopInternal(true);
  }

  private stopInternal(releaseCoordinator: boolean): void {
    const prevId = this.activeResponseId;
    this.generation++;

    for (const seg of this.segments) {
      seg.controller?.abort();
      seg.controller = undefined;
    }
    this.inFlightFetches = 0;

    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.removeAttribute("src");
      try {
        this.audioEl.load();
      } catch {
        // ignore
      }
    }

    const hadBrowserUtterance = this.browserUtterance !== null;
    if (this.browserUtterance) {
      this.browserUtterance.onend = null;
      this.browserUtterance.onerror = null;
      this.browserUtterance = null;
    }
    if (hadBrowserUtterance && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    this.activeResponseId = null;
    this.segments = [];
    this.trimCache();
    this.playIndex = 0;
    this.finishedReceiving = false;
    this.status = "idle";
    this.errorReason = null;

    if (releaseCoordinator && prevId) {
      audioCoordinator.release("professor", prevId);
    }
    this.emit();
  }

  private pump(): void {
    const gen = this.generation;
    if (!this.activeResponseId || !this.autoPlay) return;
    this.trimCache();
    if (this.status === "paused" || this.status === "autoplay_blocked") return;

    // 1. Prefetch up to PREFETCH_AHEAD segments respecting MAX_CONCURRENT_TTS
    const prefetchLimit = Math.min(
      this.segments.length,
      this.playIndex + PREFETCH_AHEAD + 1
    );
    for (let i = this.playIndex; i < prefetchLimit; i++) {
      if (this.inFlightFetches >= MAX_CONCURRENT_TTS) break;
      const seg = this.segments[i];
      if (seg && seg.state === "pending") {
        void this.fetchSegment(seg, gen);
      }
    }

    // 2. If currently playing audio, wait for it to finish
    if (this.status === "playing") return;

    // 3. Check if queue finished
    if (this.playIndex >= this.segments.length) {
      if (this.finishedReceiving) {
        const finishedId = this.activeResponseId;
        this.status = "idle";
        this.emit();
        if (finishedId) {
          audioCoordinator.release("professor", finishedId);
        }
      }
      return;
    }

    const current = this.segments[this.playIndex];
    if (!current) return;

    if (current.state === "ready" && current.blobUrl) {
      void this.playBlobSegment(current, gen);
    } else if (current.state === "fallback") {
      this.playBrowserSegment(current, gen);
    } else if (current.state === "failed") {
      this.playIndex++;
      this.pump();
    } else if (current.state === "pending" && this.inFlightFetches < MAX_CONCURRENT_TTS) {
      void this.fetchSegment(current, gen);
    }
  }

  private async fetchSegment(seg: QueuedSegment, gen: number, attempt = 0): Promise<void> {
    if (gen !== this.generation) return;
    seg.state = "fetching";
    const controller = new AbortController();
    seg.controller = controller;
    if (attempt === 0) this.inFlightFetches++;

    const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: seg.spokenText,
          professor: "monge",
          subject: this.subject,
          modelTier: this.modelTier,
          customApiKey: this.customApiKey,
        }),
      });

      if (gen !== this.generation) return;

      if (!res.ok) {
        if (res.status >= 500 && attempt < 1) {
          window.clearTimeout(timeout);
          await new Promise((r) => window.setTimeout(r, 450));
          return await this.fetchSegment(seg, gen, attempt + 1);
        }
        seg.state = "fallback";
        return;
      }

      const data = (await res.json()) as {
        fallback?: boolean;
        reason?: string;
        audioBase64?: string;
        mimeType?: string;
      };

      if (gen !== this.generation) return;

      if (!data.fallback && data.audioBase64) {
        const url = base64ToBlobUrl(data.audioBase64, data.mimeType || "audio/wav");
        this.cacheSet(this.getCacheKey(seg.spokenText), url);
        seg.blobUrl = url;
        seg.state = "ready";
      } else {
        seg.state = "fallback";
        if (data.reason) this.errorReason = data.reason;
      }
    } catch {
      if (gen !== this.generation) return;
      if (attempt < 1) {
        window.clearTimeout(timeout);
        await new Promise((r) => window.setTimeout(r, 450));
        return await this.fetchSegment(seg, gen, attempt + 1);
      }
      seg.state = "fallback";
    } finally {
      window.clearTimeout(timeout);
      if (seg.controller === controller) {
        seg.controller = undefined;
        this.inFlightFetches = Math.max(0, this.inFlightFetches - 1);
      }
      if (gen === this.generation) {
        this.pump();
      }
    }
  }

  private async playBlobSegment(seg: QueuedSegment, gen: number): Promise<void> {
    if (gen !== this.generation || !seg.blobUrl || !this.activeResponseId) return;

    const responseId = this.activeResponseId;
    audioCoordinator.claim({
      kind: "professor",
      id: responseId,
      label: "Professor IA",
      stop: () => this.stop(),
      pause: () => this.pause(),
    });

    const audio = this.audioEl ?? audioCoordinator.getPrimedAudioElement() ?? new Audio();
    this.audioEl = audio;
    audio.onended = null;
    audio.onerror = null;
    audio.muted = false;
    audio.src = seg.blobUrl;
    audio.playbackRate = this.rate;

    this.engine = "gemini";
    this.status = "playing";
    this.emit();

    audio.onended = () => {
      if (gen !== this.generation) return;
      audio.onended = null;
      audio.onerror = null;
      seg.state = "played";
      this.playIndex++;
      this.status = "synthesizing";
      this.emit();
      this.pump();
    };

    audio.onerror = () => {
      if (gen !== this.generation) return;
      audio.onended = null;
      audio.onerror = null;
      seg.state = "fallback";
      this.status = "synthesizing";
      this.emit();
      this.pump();
    };

    try {
      await audio.play();
    } catch (err) {
      if (gen !== this.generation || this.getSnapshot().status === "paused") return;
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "AbortError") {
        audio.onended = null;
        audio.onerror = null;
        this.status = "autoplay_blocked";
        this.emit();
      } else {
        seg.state = "fallback";
        this.status = "synthesizing";
        this.emit();
        this.pump();
      }
    }
  }

  private playBrowserSegment(seg: QueuedSegment, gen: number): void {
    if (gen !== this.generation || !this.activeResponseId) return;

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      seg.state = "failed";
      this.playIndex++;
      this.status = "synthesizing";
      this.emit();
      this.pump();
      return;
    }

    const responseId = this.activeResponseId;
    audioCoordinator.claim({
      kind: "professor",
      id: responseId,
      label: "Professor IA",
      stop: () => this.stop(),
      pause: () => this.pause(),
    });

    const speakNow = () => {
      if (gen !== this.generation || this.status !== "playing") return;
      const voices = window.speechSynthesis.getVoices();
      const ptVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("pt"));
      const voice =
        ptVoices.find((v) => /antonio|daniel|felipe|google|male|masc/i.test(v.name)) ||
        ptVoices[0];

      const u = new SpeechSynthesisUtterance(formatTextForSpeech(seg.spokenText, this.subject));
      u.lang = "pt-BR";
      u.rate = Math.max(0.75, Math.min(1.5, this.rate));
      u.pitch = 0.94;
      if (voice) u.voice = voice;

      u.onend = () => {
        if (gen !== this.generation) return;
        this.browserUtterance = null;
        seg.state = "played";
        this.playIndex++;
        this.status = "synthesizing";
        this.emit();
        this.pump();
      };

      u.onerror = (ev) => {
        if (gen !== this.generation) return;
        if (ev.error === "canceled" || ev.error === "interrupted") return;
        this.browserUtterance = null;
        seg.state = "failed";
        this.playIndex++;
        this.status = "synthesizing";
        this.emit();
        this.pump();
      };

      this.browserUtterance = u;
      this.engine = "browser";
      this.status = "playing";
      this.emit();
      window.speechSynthesis.speak(u);
    };

    this.status = "playing";
    this.emit();
    if (window.speechSynthesis.getVoices().length === 0) {
      let called = false;
      const once = () => {
        if (called) return;
        called = true;
        window.speechSynthesis.removeEventListener("voiceschanged", once);
        speakNow();
      };
      window.speechSynthesis.addEventListener("voiceschanged", once);
      window.setTimeout(once, 250);
    } else {
      speakNow();
    }
  }
}

export const professorSpeechQueue = new ProfessorSpeechQueue();

export function useProfessorSpeechState(): ProfessorSpeechSnapshot {
  return useSyncExternalStore(
    professorSpeechQueue.subscribe,
    professorSpeechQueue.getSnapshot,
    professorSpeechQueue.getServerSnapshot
  );
}
