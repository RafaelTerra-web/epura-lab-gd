"use client";

import { useSyncExternalStore } from "react";

export type AudioChannelKind = "video" | "professor" | "card_tts" | "mic";

export interface AudioOwnerMeta {
  episodeId?: string;
  episodeTitle?: string;
  getCurrentTime?: () => number;
  durationSec?: number;
}

export interface AudioOwner {
  kind: AudioChannelKind;
  id: string;
  label?: string;
  stop: () => void;
  pause?: () => void;
  resume?: () => void;
  meta?: AudioOwnerMeta;
}

export interface PausedLessonSnapshot {
  videoId: string;
  episodeId: string;
  episodeTitle: string;
  timestampSec: number;
  durationSec: number;
  resume: () => void;
}

export interface AudioCoordinatorSnapshot {
  activeKind: AudioChannelKind | null;
  activeId: string | null;
  activeLabel: string | null;
  pausedLesson: {
    videoId: string;
    episodeId: string;
    episodeTitle: string;
    timestampSec: number;
    durationSec: number;
  } | null;
  unlocked: boolean;
}

const SERVER_SNAPSHOT: AudioCoordinatorSnapshot = {
  activeKind: null,
  activeId: null,
  activeLabel: null,
  pausedLesson: null,
  unlocked: false,
};

class AudioCoordinator {
  private activeOwner: AudioOwner | null = null;
  private pausedLessonForProfessor: PausedLessonSnapshot | null = null;
  private listeners = new Set<() => void>();
  private unlocked = false;
  private unlockListenersBound = false;
  private primedAudioEl: HTMLAudioElement | null = null;
  private snapshot: AudioCoordinatorSnapshot = SERVER_SNAPSHOT;

  private rebuildSnapshot(): void {
    const p = this.pausedLessonForProfessor;
    this.snapshot = {
      activeKind: this.activeOwner?.kind ?? null,
      activeId: this.activeOwner?.id ?? null,
      activeLabel: this.activeOwner?.label ?? null,
      pausedLesson: p
        ? {
            videoId: p.videoId,
            episodeId: p.episodeId,
            episodeTitle: p.episodeTitle,
            timestampSec: p.timestampSec,
            durationSec: p.durationSec,
          }
        : null,
      unlocked: this.unlocked,
    };
  }

  private emit(): void {
    this.rebuildSnapshot();
    for (const fn of this.listeners) {
      fn();
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AudioCoordinatorSnapshot => {
    return this.snapshot;
  };

  getServerSnapshot = (): AudioCoordinatorSnapshot => {
    return SERVER_SNAPSHOT;
  };

  /**
   * Claim exclusive active speech/audio ownership.
   * Enforces:
   * - Professor / Mic claiming pauses any playing video and records it for "Continuar aula"
   *   (ONLY if the video was actively playing — never for manually paused videos).
   * - Video claiming stops any active professor, card TTS, mic, or other video.
   * - Never allows two voices to overlap simultaneously.
   */
  claim(owner: AudioOwner): void {
    const prev = this.activeOwner;

    if (prev && (prev.kind !== owner.kind || prev.id !== owner.id)) {
      if (owner.kind === "professor" || owner.kind === "mic") {
        if (prev.kind === "video") {
          const ts = prev.meta?.getCurrentTime?.() ?? 0;
          const dur = prev.meta?.durationSec ?? 0;
          const resumeFn = prev.resume;
          try {
            if (prev.pause) prev.pause();
            else prev.stop();
          } catch {
            // ignore
          }
          if (resumeFn) {
            this.pausedLessonForProfessor = {
              videoId: prev.id,
              episodeId: prev.meta?.episodeId ?? "",
              episodeTitle: prev.meta?.episodeTitle ?? prev.label ?? "Aula",
              timestampSec: ts,
              durationSec: dur,
              resume: resumeFn,
            };
          }
        } else {
          try {
            prev.stop();
          } catch {
            // ignore
          }
        }
      } else if (owner.kind === "video") {
        try {
          prev.stop();
        } catch {
          // ignore
        }
        this.pausedLessonForProfessor = null;
      } else if (owner.kind === "card_tts") {
        try {
          if (prev.kind === "video" && prev.pause) prev.pause();
          else prev.stop();
        } catch {
          // ignore
        }
      }
    } else if (owner.kind === "video") {
      this.pausedLessonForProfessor = null;
    }

    this.activeOwner = owner;
    this.emit();
  }

  /**
   * Release ownership when playback finishes naturally.
   * Does NOT auto-resume pausedLessonForProfessor so the user explicitly chooses "Continuar aula".
   */
  release(kind: AudioChannelKind, id: string): void {
    if (this.activeOwner?.kind === kind && this.activeOwner?.id === id) {
      this.activeOwner = null;
      this.emit();
    }
  }

  /**
   * Called when the student manually pauses a video player.
   * Ensures we never treat a manually paused video as "paused for professor".
   */
  notifyManualVideoPause(videoId: string): void {
    let changed = false;
    if (this.activeOwner?.kind === "video" && this.activeOwner.id === videoId) {
      this.activeOwner = null;
      changed = true;
    }
    if (this.pausedLessonForProfessor?.videoId === videoId) {
      this.pausedLessonForProfessor = null;
      changed = true;
    }
    if (changed) this.emit();
  }

  /**
   * Called when a video player unmounts so stale resume closures are never held.
   */
  unregisterVideo(videoId: string): void {
    let changed = false;
    if (this.activeOwner?.kind === "video" && this.activeOwner.id === videoId) {
      this.activeOwner = null;
      changed = true;
    }
    if (this.pausedLessonForProfessor?.videoId === videoId) {
      this.pausedLessonForProfessor = null;
      changed = true;
    }
    if (changed) this.emit();
  }

  /**
   * Resumes the video lesson paused when the professor started speaking.
   */
  resumePausedLesson(): boolean {
    const snap = this.pausedLessonForProfessor;
    if (!snap) return false;
    this.pausedLessonForProfessor = null;

    if (this.activeOwner && this.activeOwner.kind !== "video") {
      const prev = this.activeOwner;
      this.activeOwner = null;
      try {
        prev.stop();
      } catch {
        // ignore
      }
    }

    this.emit();
    try {
      snap.resume();
      return true;
    } catch {
      return false;
    }
  }

  clearPausedLesson(): void {
    if (!this.pausedLessonForProfessor) return;
    this.pausedLessonForProfessor = null;
    this.emit();
  }

  /**
   * Stop all active speech/audio (used on subject change, Hub navigation, logout).
   */
  stopAll(reason?: string): void {
    void reason;
    const prev = this.activeOwner;
    this.activeOwner = null;
    this.pausedLessonForProfessor = null;

    if (prev) {
      try {
        prev.stop();
      } catch {
        // ignore
      }
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    this.emit();
  }

  /**
   * Returns a single reusable <audio playsInline> element primed on user gesture for Safari/iOS.
   */
  getPrimedAudioElement(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.primedAudioEl) {
      const el = new Audio();
      el.setAttribute("playsinline", "true");
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      el.preload = "auto";
      this.primedAudioEl = el;
    }
    return this.primedAudioEl;
  }

  /**
   * Synchronously called inside user gestures (Send click, Play click, etc.)
   * to unlock Safari/iOS audio playback policies.
   */
  unlockAudioOnGesture(): void {
    if (typeof window === "undefined") return;

    const el = this.getPrimedAudioElement();
    if (el && el.paused && !el.src) {
      // Minimal valid 44-byte silent WAV data URI for Safari gesture unlock
      const silence = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      el.src = silence;
      el.muted = true;
      void el
        .play()
        .then(() => {
          if (el.src !== silence) return;
          el.pause();
          el.muted = false;
          el.removeAttribute("src");
          el.load();
        })
        .catch(() => {
          if (el.src !== silence) return;
          el.muted = false;
          el.removeAttribute("src");
        });
    }

    if (!this.unlocked) {
      this.unlocked = true;
      this.emit();
    }
  }

  /**
   * Bind passive global first-interaction listeners once to unlock audio early.
   */
  bindAutoUnlock(): void {
    if (typeof window === "undefined" || this.unlockListenersBound) return;
    this.unlockListenersBound = true;
    const onFirstGesture = () => {
      this.unlockAudioOnGesture();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("touchstart", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });
  }
}

export const audioCoordinator = new AudioCoordinator();

export function useAudioCoordinatorSnapshot(): AudioCoordinatorSnapshot {
  return useSyncExternalStore(
    audioCoordinator.subscribe,
    audioCoordinator.getSnapshot,
    audioCoordinator.getServerSnapshot
  );
}
