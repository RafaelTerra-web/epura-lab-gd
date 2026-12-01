"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioCoordinator } from "./audio-coordinator";
import { formatTextForSpeech } from "./speech-formatter";

export type TtsModelTier = "gemini-3.8-flash-tts" | "gemini-3.8-flash-lite-tts";

export interface VoiceState {
  speakingId: string | null;
  loadingId: string | null;
  activeSpeaker: "monge" | "epura" | null;
  engine: "gemini-3.8" | "browser" | null;
  modelUsed: string | null;
  fallbackReason: string | null;
  speak: (
    id: string,
    text: string,
    professor?: "monge" | "epura" | "dialogue",
    rate?: number,
    customApiKey?: string,
    modelTier?: TtsModelTier,
    claimAudio?: boolean
  ) => Promise<void>;
  stop: () => void;
}

const MAX_CACHE_ITEMS = 24;

function hashText(str: string): string {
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
  return URL.createObjectURL(new Blob([bytes], { type: mimeType || "audio/wav" }));
}

export function useProfessorVoice(): VoiceState {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [activeSpeaker, setActiveSpeaker] = useState<"monge" | "epura" | null>(
    null
  );
  const [engine, setEngine] = useState<"gemini-3.8" | "browser" | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, { blobUrl: string; model: string }>>(
    new Map()
  );
  const manifestRef = useRef<Set<string> | null>(null);
  const requestSeqRef = useRef(0);
  const activeIdRef = useRef<string | null>(null);

  const stop = useCallback(() => {
    requestSeqRef.current++;
    abortRef.current?.abort();
    abortRef.current = null;

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    const prevId = activeIdRef.current;
    activeIdRef.current = null;
    if (prevId) {
      audioCoordinator.release("card_tts", prevId);
    }
    setSpeakingId(null);
    setLoadingId(null);
    setActiveSpeaker(null);
  }, []);

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      stop();
      for (const entry of cache.values()) {
        if (entry.blobUrl.startsWith("blob:")) {
          try {
            URL.revokeObjectURL(entry.blobUrl);
          } catch {
            // ignore
          }
        }
      }
      cache.clear();
    };
  }, [stop]);

  const speakWithBrowser = useCallback(
    (
      seq: number,
      id: string,
      text: string,
      _professor: "monge" | "epura" | "dialogue",
      rate: number,
      claimAudio: boolean
    ) => {
      if (seq !== requestSeqRef.current) return;
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSpeakingId(null);
        setActiveSpeaker(null);
        return;
      }

      const startSpeak = () => {
        if (seq !== requestSeqRef.current) return;
        window.speechSynthesis.cancel();

        const voices = window.speechSynthesis.getVoices();
        const ptVoices = voices.filter((v) =>
          v.lang.toLowerCase().startsWith("pt")
        );
        const preferred =
          ptVoices.find((v) =>
            /antonio|daniel|felipe|google|male|masc/i.test(v.name)
          ) || ptVoices[0];

        const cleanText = formatTextForSpeech(text);
        activeIdRef.current = id;
        if (claimAudio) audioCoordinator.claim({
          kind: "card_tts",
          id,
          label: "Narração",
          stop,
        });

        setEngine("browser");
        setModelUsed("pt-BR Web Speech (Masc.)");
        setSpeakingId(id);
        setActiveSpeaker("monge");

        const u = new SpeechSynthesisUtterance(cleanText);
        u.lang = "pt-BR";
        u.rate = Math.max(0.75, Math.min(1.4, rate));
        u.pitch = 0.92;
        if (preferred) u.voice = preferred;
        u.onend = () => {
          if (seq !== requestSeqRef.current) return;
          activeIdRef.current = null;
          audioCoordinator.release("card_tts", id);
          setSpeakingId(null);
          setActiveSpeaker(null);
        };
        u.onerror = (ev) => {
          if (seq !== requestSeqRef.current) return;
          if (ev.error === "canceled" || ev.error === "interrupted") return;
          activeIdRef.current = null;
          audioCoordinator.release("card_tts", id);
          setSpeakingId(null);
          setActiveSpeaker(null);
        };
        window.speechSynthesis.speak(u);
      };

      if (window.speechSynthesis.getVoices().length === 0) {
        let ran = false;
        const onVoices = () => {
          if (ran) return;
          ran = true;
          window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
          startSpeak();
        };
        window.speechSynthesis.addEventListener("voiceschanged", onVoices);
        window.setTimeout(onVoices, 250);
      } else {
        startSpeak();
      }
    },
    [stop]
  );

  const speak = useCallback(
    async (
      id: string,
      text: string,
      professor: "monge" | "epura" | "dialogue" = "monge",
      rate = 1.0,
      customApiKey?: string,
      modelTier: TtsModelTier = "gemini-3.8-flash-tts",
      claimAudio = true
    ) => {
      if (speakingId === id || loadingId === id) {
        stop();
        return;
      }
      audioCoordinator.unlockAudioOnGesture();
      stop();
      const seq = requestSeqRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      setLoadingId(id);

      const cacheKey = `${modelTier}:${professor}:${text.length}:${hashText(text)}`;
      const cached = cacheRef.current.get(cacheKey);

      const playAudioUrl = async (url: string, usedModel: string) => {
        if (seq !== requestSeqRef.current) return;
        const audio = new Audio(url);
        audio.setAttribute("playsinline", "true");
        audio.playbackRate = Math.max(0.75, Math.min(1.4, rate));
        audioRef.current = audio;
        activeIdRef.current = id;

        if (claimAudio) audioCoordinator.claim({
          kind: "card_tts",
          id,
          label: "Narração",
          stop,
        });

        audio.onended = () => {
          if (seq !== requestSeqRef.current) return;
          activeIdRef.current = null;
          audioCoordinator.release("card_tts", id);
          setSpeakingId(null);
          setActiveSpeaker(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          if (seq !== requestSeqRef.current) return;
          setLoadingId(null);
          speakWithBrowser(seq, id, text, professor, rate, claimAudio);
        };

        setLoadingId(null);
        setEngine("gemini-3.8");
        setModelUsed(usedModel);
        setFallbackReason(null);
        setActiveSpeaker(professor === "epura" ? "epura" : "monge");
        setSpeakingId(id);
        await audio.play();
      };

      if (cached) {
        try {
          await playAudioUrl(cached.blobUrl, cached.model);
          return;
        } catch {
          if (seq !== requestSeqRef.current) return;
          setLoadingId(null);
          speakWithBrowser(seq, id, text, professor, rate, claimAudio);
          return;
        }
      }

      // 1. Check pre-generated static WAV manifest (0 API cost)
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
      if (safeId) {
        try {
          if (!manifestRef.current) {
            const mRes = await fetch("/audio/manifest.json", {
              signal: controller.signal,
            });
            const ids = mRes.ok ? ((await mRes.json()) as string[]) : [];
            manifestRef.current = new Set(Array.isArray(ids) ? ids : []);
          }
          if (seq !== requestSeqRef.current) return;
          if (manifestRef.current.has(safeId)) {
            await playAudioUrl(
              `/audio/${safeId}.wav`,
              "gemini-3.8-flash-tts (pré-gerado)"
            );
            return;
          }
        } catch {
          if (seq !== requestSeqRef.current) return;
        }
      }

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ text, professor, customApiKey, modelTier }),
        });
        if (seq !== requestSeqRef.current) return;

        const data = (await res.json()) as {
          fallback?: boolean;
          reason?: string;
          audioBase64?: string;
          mimeType?: string;
          modelUsed?: string;
        };

        if (seq !== requestSeqRef.current) return;

        if (!data.fallback && data.audioBase64) {
          const blobUrl = base64ToBlobUrl(
            data.audioBase64,
            data.mimeType || "audio/wav"
          );
          const used = data.modelUsed || modelTier;
          if (cacheRef.current.size >= MAX_CACHE_ITEMS) {
            const oldestKey = cacheRef.current.keys().next().value;
            if (oldestKey) {
              const old = cacheRef.current.get(oldestKey);
              cacheRef.current.delete(oldestKey);
              if (old?.blobUrl.startsWith("blob:")) {
                URL.revokeObjectURL(old.blobUrl);
              }
            }
          }
          cacheRef.current.set(cacheKey, { blobUrl, model: used });
          await playAudioUrl(blobUrl, used);
          return;
        }
        if (data.reason) {
          setFallbackReason(data.reason);
        }
      } catch {
        if (seq !== requestSeqRef.current) return;
        setFallbackReason("network_error");
      }

      if (seq !== requestSeqRef.current) return;
      setLoadingId(null);
      speakWithBrowser(seq, id, text, professor, rate, claimAudio);
    },
    [loadingId, speakingId, speakWithBrowser, stop]
  );

  return {
    speakingId,
    loadingId,
    activeSpeaker,
    engine,
    modelUsed,
    fallbackReason,
    speak,
    stop,
  };
}
