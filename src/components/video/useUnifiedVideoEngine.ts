"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouthFrame } from "@/components/LipSyncMascot";
import { audioCoordinator } from "@/lib/audio-coordinator";
import { playVideoSound, type VideoSound } from "@/lib/video-effects";
import { sfx } from "@/lib/sfx";
import type {
  CompletedCheckpointEntry,
  UserProgress,
  VideoEpisodeProgress,
  VideoPlayerId,
} from "@/lib/storage";
import type { ActiveVideoContext, VideoSeekCommand } from "@/lib/tutor-types";
import type { TtsModelTier, VoiceState } from "@/lib/voice";

export interface UnifiedSceneCue {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  subtitle: string;
  soundCue?: VideoSound;
  script?: string;
}

export interface UnifiedEpisodeDescriptor {
  id: string;
  title: string;
  number: string;
  audioSrc: string;
  defaultDurationSec: number;
  scenes: UnifiedSceneCue[];
}

export interface TimingsEntry {
  audioSrc?: string;
  duration?: number;
  scenes?: Array<{
    id: string;
    label?: string;
    subtitle?: string;
    startSec: number;
    endSec: number;
  }>;
}

export interface SoundBeatCue {
  at: number;
  sound: VideoSound;
}

export interface SharedPlayerPrefsProps {
  videoPrefs?: Partial<UserProgress["preferences"]>;
  onUpdateVideoPrefs?: (patch: Partial<UserProgress["preferences"]>) => void;
  savedVideoProgress?: Record<string, VideoEpisodeProgress>;
  onVideoProgressSave?: (
    playerId: VideoPlayerId,
    episodeId: string,
    episodeTitle: string,
    currentTimeSec: number,
    durationSec: number,
    completed?: boolean
  ) => void;
  completedCheckpoints?: Record<string, CompletedCheckpointEntry>;
  onPlaybackContextChange?: (ctx: ActiveVideoContext | null) => void;
  seekCommand?: VideoSeekCommand | null;
  onSeekCommandConsumed?: (seq: number) => void;
  onAskProfessorAboutMoment?: () => void;
}

interface UseUnifiedVideoEngineParams extends SharedPlayerPrefsProps {
  playerId: VideoPlayerId;
  episodes: UnifiedEpisodeDescriptor[];
  timingsUrl: string;
  initialEpisodeId?: string | null;
  enableTtsFallback?: boolean;
  voice?: VoiceState;
  voiceRate?: number;
  customApiKey?: string;
  ttsModelTier?: TtsModelTier;
  onEpisodeWatched?: (episodeId: string) => void;
  getBeatCues?: (episodeId: string, scenes: UnifiedSceneCue[]) => SoundBeatCue[];
  checkpointActiveRef?: { readonly current: boolean };
  onNotifySeek?: (sec: number) => void;
}

export function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function useUnifiedVideoEngine({
  playerId,
  episodes,
  timingsUrl,
  initialEpisodeId,
  enableTtsFallback = false,
  voice,
  voiceRate = 1.0,
  customApiKey,
  ttsModelTier = "gemini-3.8-flash-tts",
  onEpisodeWatched,
  getBeatCues,
  videoPrefs,
  onUpdateVideoPrefs,
  savedVideoProgress,
  onVideoProgressSave,
  onPlaybackContextChange,
  seekCommand,
  onSeekCommandConsumed,
  checkpointActiveRef,
  onNotifySeek,
}: UseUnifiedVideoEngineParams) {
  const [epIndex, setEpIndex] = useState(() => {
    if (!initialEpisodeId) return 0;
    const found = episodes.findIndex((e) => e.id === initialEpisodeId);
    return found >= 0 ? found : 0;
  });

  const [timings, setTimings] = useState<Record<string, TimingsEntry>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [metadata, setMetadata] = useState<{ episodeId: string; duration: number }>();
  const [pendingPlayback, setPendingPlayback] = useState<{
    episodeId: string;
    timeSec?: number;
    autoPlay: boolean;
  }>();
  const [playbackRate, setPlaybackRateState] = useState<number>(
    videoPrefs?.videoPlaybackRate ?? 1.0
  );
  const [volume, setVolumeState] = useState<number>(
    videoPrefs?.videoVolume ?? 0.9
  );
  const [isMuted, setIsMutedState] = useState<boolean>(
    videoPrefs?.videoMuted ?? false
  );
  const [showCaptions, setShowCaptionsState] = useState<boolean>(
    videoPrefs?.showCaptions ?? true
  );
  const [autoAdvanceNext, setAutoAdvanceNextState] = useState<boolean>(
    videoPrefs?.autoAdvanceNext ?? true
  );
  const [mouth, setMouth] = useState<MouthFrame>("closed");
  const [energy, setEnergy] = useState(0);
  const [upNextVisible, setUpNextVisible] = useState(false);
  const [upNextProgress, setUpNextProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mixGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);
  const playbackRequestRef = useRef(0);
  const smoothEnergyRef = useRef(0);
  const currentMouthRef = useRef<MouthFrame>("closed");
  const lastMouthSwitchRef = useRef(0);
  const prevAudioStepRef = useRef<number | null>(null);
  const lastSceneIdRef = useRef<string | null>(null);
  const spokenFallbackRef = useRef<string | null>(null);
  const lastSavedAtRef = useRef(0);
  const lastContextEmitAtRef = useRef(0);
  const restoredEpRef = useRef<string | null>(null);
  const watchedBucketsRef = useRef<Set<number>>(new Set());
  const consumedSeekSeqRef = useRef<number>(0);

  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const onProgressSaveRef = useRef(onVideoProgressSave);
  onProgressSaveRef.current = onVideoProgressSave;
  const onContextChangeRef = useRef(onPlaybackContextChange);
  onContextChangeRef.current = onPlaybackContextChange;
  const onEpisodeWatchedRef = useRef(onEpisodeWatched);
  onEpisodeWatchedRef.current = onEpisodeWatched;
  const onNotifySeekRef = useRef(onNotifySeek);
  onNotifySeekRef.current = onNotifySeek;

  // Sync external preference updates if changed from Settings drawer
  useEffect(() => {
    if (typeof videoPrefs?.videoPlaybackRate === "number") {
      setPlaybackRateState(videoPrefs.videoPlaybackRate);
    }
    if (typeof videoPrefs?.showCaptions === "boolean") {
      setShowCaptionsState(videoPrefs.showCaptions);
    }
    if (typeof videoPrefs?.videoVolume === "number") {
      setVolumeState(videoPrefs.videoVolume);
    }
    if (typeof videoPrefs?.videoMuted === "boolean") {
      setIsMutedState(videoPrefs.videoMuted);
    }
    if (typeof videoPrefs?.autoAdvanceNext === "boolean") {
      setAutoAdvanceNextState(videoPrefs.autoAdvanceNext);
    }
  }, [
    videoPrefs?.autoAdvanceNext,
    videoPrefs?.showCaptions,
    videoPrefs?.videoMuted,
    videoPrefs?.videoPlaybackRate,
    videoPrefs?.videoVolume,
  ]);

  // Fetch timings.json safely with AbortController
  useEffect(() => {
    const controller = new AbortController();
    fetch(timingsUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: Record<string, TimingsEntry>) => setTimings(d || {}))
      .catch(() => {});
    return () => controller.abort();
  }, [timingsUrl]);

  const activeEpisode = episodes[epIndex] ?? episodes[0];
  const epTiming = timings[activeEpisode.id];
  const audioSrc = epTiming?.audioSrc || activeEpisode.audioSrc;

  const activeEpisodeRef = useRef(activeEpisode);
  activeEpisodeRef.current = activeEpisode;

  const scenes: UnifiedSceneCue[] = useMemo(() => {
    if (!epTiming?.scenes?.length) return activeEpisode.scenes;
    return activeEpisode.scenes.map((sc, idx) => {
      const timed =
        epTiming.scenes?.find((ts) => ts.id === sc.id) ?? epTiming.scenes?.[idx];
      if (!timed) return sc;
      return { ...sc, startSec: timed.startSec, endSec: timed.endSec };
    });
  }, [activeEpisode.scenes, epTiming]);

  const effectiveDuration = Math.max(
    1,
    audioFailed
      ? scenes[scenes.length - 1]?.endSec || activeEpisode.defaultDurationSec
      : (metadata?.episodeId === activeEpisode.id ? metadata.duration : 0) ||
          epTiming?.duration ||
          scenes[scenes.length - 1]?.endSec ||
          activeEpisode.defaultDurationSec
  );
  const effectiveDurationRef = useRef(effectiveDuration);
  effectiveDurationRef.current = effectiveDuration;

  const sceneIndex = useMemo(() => {
    const idx = scenes.findIndex(
      (sc, i) =>
        currentTime >= sc.startSec &&
        (currentTime < sc.endSec || i === scenes.length - 1)
    );
    return idx >= 0 ? idx : 0;
  }, [scenes, currentTime]);

  const activeScene = scenes[sceneIndex] ?? scenes[0];
  const sceneSpan = Math.max(0.2, activeScene.endSec - activeScene.startSec);
  const sceneSeconds = Math.max(0, currentTime - activeScene.startSec);
  const sceneT = clamp01(sceneSeconds / sceneSpan);

  const beatCues = useMemo(() => {
    return getBeatCues ? getBeatCues(activeEpisode.id, scenes) : [];
  }, [activeEpisode.id, getBeatCues, scenes]);
  const beatCuesRef = useRef(beatCues);
  beatCuesRef.current = beatCues;

  const videoLevel = isMuted ? 0 : volume;
  const videoLevelRef = useRef(videoLevel);
  videoLevelRef.current = videoLevel;

  // iOS-safe WebAudio graph: MediaElementSource -> AnalyserNode -> GainNode -> destination
  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioCtxRef.current) {
      if (audioCtxRef.current?.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      const mix = ctx.createGain();
      mix.gain.value = videoLevelRef.current;

      const source = ctx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(mix);
      mix.connect(ctx.destination);

      audio.volume = 1;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      mixGainRef.current = mix;

      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // graceful fallback
    }
  }, []);

  const playCueSound = useCallback((sound: VideoSound) => {
    const ctx = audioCtxRef.current;
    const mix = mixGainRef.current;
    if (ctx && mix && videoLevelRef.current > 0.01 && sfx.isEnabled() && ctx.state === "running") {
      playVideoSound(ctx, mix, sound);
    }
  }, []);

  // Cleanup AudioContext, AudioCoordinator, and fallback TTS on unmount!
  useEffect(() => {
    const playbackRequest = playbackRequestRef;
    return () => {
      const curT = currentTimeRef.current;
      const latestEp = activeEpisodeRef.current;
      if (curT > 2 && latestEp) {
        onProgressSaveRef.current?.(
          playerId,
          latestEp.id,
          `${latestEp.number} · ${latestEp.title}`,
          curT,
          effectiveDurationRef.current,
          false
        );
      }
      playbackRequest.current++;
      audioCoordinator.unregisterVideo(playerId);
      onContextChangeRef.current?.(null);
      if (enableTtsFallback) {
        voiceRef.current?.stop();
      }
      void audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
      analyserRef.current = null;
      mixGainRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerId]);

  // Restore saved timestamp when entering an episode (if > 2s and not near the end)
  useEffect(() => {
    if (restoredEpRef.current === activeEpisode.id) return;
    restoredEpRef.current = activeEpisode.id;
    const saved = savedVideoProgress?.[activeEpisode.id];
    if (
      saved &&
      !saved.completed &&
      saved.currentTimeSec > 2 &&
      saved.currentTimeSec < effectiveDuration - 5
    ) {
      const t = saved.currentTimeSec;
      currentTimeRef.current = t;
      setCurrentTime(t);
      if (audioRef.current && !audioFailed) {
        try {
          audioRef.current.currentTime = t;
        } catch {
          // will apply on loadedmetadata
        }
      }
    }
  }, [activeEpisode.id, audioFailed, effectiveDuration, savedVideoProgress]);

  // Sync audio playbackRate & volume
  useEffect(() => {
    const audio = audioRef.current;
    const ctx = audioCtxRef.current;
    const mix = mixGainRef.current;
    if (ctx && mix) {
      mix.gain.setTargetAtTime(videoLevel, ctx.currentTime, 0.012);
    } else if (audio) {
      audio.volume = videoLevel;
    }
    if (audio) {
      audio.muted = isMuted;
      audio.playbackRate = playbackRate;
    }
  }, [videoLevel, isMuted, playbackRate, epIndex]);

  // Scene change cue sound + optional TTS fallback
  useEffect(() => {
    if (!isPlaying) {
      lastSceneIdRef.current = activeScene.id;
      return;
    }
    if (lastSceneIdRef.current !== activeScene.id) {
      lastSceneIdRef.current = activeScene.id;
      if (beatCuesRef.current.length === 0) {
        playCueSound(activeScene.soundCue ?? "whoosh");
      }
    }
    if (enableTtsFallback && audioFailed && !isMuted && activeScene.script) {
      const key = `${playerId}-fb-${activeEpisode.id}:${activeScene.id}`;
      if (spokenFallbackRef.current !== key) {
        spokenFallbackRef.current = key;
        void voiceRef.current?.speak(
          key,
          activeScene.script,
          "monge",
          Math.max(0.85, Math.min(1.35, voiceRate * playbackRate)),
          customApiKey,
          ttsModelTier,
          false
        );
      }
    }
  }, [
    activeEpisode.id,
    activeScene.id,
    activeScene.script,
    activeScene.soundCue,
    audioFailed,
    customApiKey,
    enableTtsFallback,
    isMuted,
    isPlaying,
    playCueSound,
    playbackRate,
    playerId,
    ttsModelTier,
    voiceRate,
  ]);

  // Pause & Resume internal helpers for AudioCoordinator and checkpoints
  const pausePlaybackInternal = useCallback((isManual: boolean) => {
    audioRef.current?.pause();
    if (enableTtsFallback) voiceRef.current?.stop();
    playbackRequestRef.current++;
    setIsPlaying(false);
    setEnergy(0);
    if (currentMouthRef.current !== "closed") {
      currentMouthRef.current = "closed";
      setMouth("closed");
    }
    if (isManual) {
      audioCoordinator.notifyManualVideoPause(playerId);
    }
    onProgressSaveRef.current?.(
      playerId,
      activeEpisode.id,
      `${activeEpisode.number} · ${activeEpisode.title}`,
      currentTimeRef.current,
      effectiveDuration,
      false
    );
  }, [activeEpisode.id, activeEpisode.number, activeEpisode.title, effectiveDuration, enableTtsFallback, playerId]);

  const startPlaybackInternal = useCallback(async () => {
    const request = ++playbackRequestRef.current;
    audioCoordinator.unlockAudioOnGesture();
    ensureAudioGraph();
    setUpNextVisible(false);

    audioCoordinator.claim({
      kind: "video",
      id: playerId,
      label: `${activeEpisode.number} · ${activeEpisode.title}`,
      stop: () => pausePlaybackInternal(false),
      pause: () => pausePlaybackInternal(false),
      resume: () => {
        void startPlaybackInternal();
      },
      meta: {
        episodeId: activeEpisode.id,
        episodeTitle: `${activeEpisode.number} · ${activeEpisode.title}`,
        getCurrentTime: () => currentTimeRef.current,
        durationSec: effectiveDuration,
      },
    });

    const audio = audioRef.current;
    if (!audioFailed && audio) {
      if (audio.ended || currentTimeRef.current >= effectiveDuration - 0.15) {
        audio.currentTime = 0;
        currentTimeRef.current = 0;
        setCurrentTime(0);
      }
      try {
        await audio.play();
        if (request !== playbackRequestRef.current) return;
        setIsPlaying(true);
        return;
      } catch (error) {
        if (request !== playbackRequestRef.current) return;
        if (error instanceof Error && error.name === "AbortError") {
          audioCoordinator.release("video", playerId);
          setIsPlaying(false);
          return;
        }
        if (enableTtsFallback) {
          setAudioFailed(true);
        } else {
          setIsPlaying(false);
          audioCoordinator.release("video", playerId);
          return;
        }
      }
    }

    if (enableTtsFallback) {
      if (currentTimeRef.current >= effectiveDuration - 0.15) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
      }
      spokenFallbackRef.current = null;
      setIsPlaying(true);
    }
  }, [
    activeEpisode.id,
    activeEpisode.number,
    activeEpisode.title,
    audioFailed,
    effectiveDuration,
    enableTtsFallback,
    ensureAudioGraph,
    pausePlaybackInternal,
    playerId,
  ]);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      pausePlaybackInternal(true);
    } else {
      await startPlaybackInternal();
    }
  }, [isPlaying, pausePlaybackInternal, startPlaybackInternal]);

  const seekToSeconds = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration, sec));
      setUpNextVisible(false);
      prevAudioStepRef.current = null;
      spokenFallbackRef.current = null;
      const audio = audioRef.current;
      if (audio && !audioFailed) {
        try {
          audio.currentTime = clamped;
        } catch {
          // ignore
        }
      }
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      onNotifySeekRef.current?.(clamped);
      onProgressSaveRef.current?.(
        playerId,
        activeEpisode.id,
        `${activeEpisode.number} · ${activeEpisode.title}`,
        clamped,
        effectiveDuration,
        false
      );
    },
    [activeEpisode.id, activeEpisode.number, activeEpisode.title, audioFailed, effectiveDuration, playerId]
  );

  const seekRelative = useCallback(
    (deltaSec: number) => {
      seekToSeconds(currentTimeRef.current + deltaSec);
    },
    [seekToSeconds]
  );

  const selectEpisode = useCallback(
    (idx: number, autoStart = false, timeSec?: number) => {
      const safe = ((idx % episodes.length) + episodes.length) % episodes.length;
      const nextEp = episodes[safe];
      pausePlaybackInternal(true);
      setMetadata(undefined);
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      prevAudioStepRef.current = null;
      spokenFallbackRef.current = null;
      setAudioFailed(false);
      setUpNextVisible(false);
      setUpNextProgress(0);
      setIsPlaying(false);
      setCurrentTime(0);
      currentTimeRef.current = 0;
      setMouth("closed");
      currentMouthRef.current = "closed";
      setEnergy(0);
      restoredEpRef.current = nextEp?.id ?? null;
      setEpIndex(safe);
      sfx.click();

      setPendingPlayback(autoStart || timeSec !== undefined
        ? { episodeId: nextEp.id, autoPlay: autoStart, timeSec }
        : undefined);
    },
    [episodes, pausePlaybackInternal]
  );

  const prevInitEpRef = useRef(initialEpisodeId);
  useEffect(() => {
    if (initialEpisodeId === prevInitEpRef.current) return;
    prevInitEpRef.current = initialEpisodeId;
    const target = episodes.findIndex((episode) => episode.id === initialEpisodeId);
    if (target >= 0 && target !== epIndex && seekCommand?.episodeId !== initialEpisodeId) {
      selectEpisode(target);
      restoredEpRef.current = null;
    }
  }, [epIndex, episodes, initialEpisodeId, seekCommand, selectEpisode]);

  useEffect(() => {
    if (!seekCommand || seekCommand.playerId !== playerId ||
        seekCommand.seq <= consumedSeekSeqRef.current) return;
    consumedSeekSeqRef.current = seekCommand.seq;
    const target = episodes.findIndex((episode) => episode.id === seekCommand.episodeId);
    if (target >= 0) {
      selectEpisode(target, seekCommand.autoPlay, seekCommand.timeSec);
    }
    onSeekCommandConsumed?.(seekCommand.seq);
  }, [episodes, onSeekCommandConsumed, playerId, seekCommand, selectEpisode]);

  // Wait for the target episode and its audio source to commit before seeking or playing.
  useEffect(() => {
    if (!pendingPlayback || pendingPlayback.episodeId !== activeEpisode.id) return;
    setPendingPlayback(undefined);
    if (pendingPlayback.timeSec !== undefined) seekToSeconds(pendingPlayback.timeSec);
    if (pendingPlayback.autoPlay) void startPlaybackInternal();
  }, [activeEpisode.id, pendingPlayback, seekToSeconds, startPlaybackInternal]);

  // Zero-idle-CPU rAF loop — runs ONLY while isPlaying === true!
  useEffect(() => {
    if (!isPlaying) {
      setEnergy(0);
      if (currentMouthRef.current !== "closed") {
        currentMouthRef.current = "closed";
        setMouth("closed");
      }
      return;
    }

    const bins = new Uint8Array(128);
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const audio = audioRef.current;

      if (!audioFailed && audio && !audio.paused) {
        const time = audio.currentTime;
        currentTimeRef.current = time;
        setCurrentTime(time);
        watchedBucketsRef.current.add(Math.floor(time / 5));


        // Beat-accurate sound cues (used by MotionVideoPlayer)
        const prev = prevAudioStepRef.current;
        prevAudioStepRef.current = audio.seeking ? null : time;
        if (prev !== null && time > prev && time - prev < 0.24 && beatCuesRef.current.length > 0) {
          for (const cue of beatCuesRef.current) {
            if (cue.at > prev && cue.at <= time) playCueSound(cue.sound);
          }
        }

        // Smooth EMA lip-sync with 85ms syllable hold
        let rms = 0;
        if (analyserRef.current) {
          analyserRef.current.getByteTimeDomainData(bins);
          let sumSq = 0;
          for (let i = 0; i < bins.length; i++) {
            const norm = (bins[i] - 128) / 128;
            sumSq += norm * norm;
          }
          rms = Math.sqrt(sumSq / bins.length);
        } else {
          rms =
            0.06 +
            Math.abs(Math.sin(now * 0.011)) * 0.12 +
            Math.abs(Math.sin(now * 0.019)) * 0.06;
        }

        const rawScaled = Math.min(1, rms * 3.4);
        smoothEnergyRef.current =
          smoothEnergyRef.current * 0.72 + rawScaled * 0.28;
        const smoothed = smoothEnergyRef.current;
        setEnergy(smoothed);

        let nextMouth: MouthFrame = "closed";
        if (smoothed < 0.075) nextMouth = "closed";
        else if (smoothed < 0.22) nextMouth = "small";
        else if (smoothed < 0.44) nextMouth = "mid";
        else nextMouth = "open";

        if (
          nextMouth !== currentMouthRef.current &&
          now - lastMouthSwitchRef.current >= 85
        ) {
          currentMouthRef.current = nextMouth;
          lastMouthSwitchRef.current = now;
          setMouth(nextMouth);
        }

        // Throttled progress persistence every 3s
        if (now - lastSavedAtRef.current >= 3000) {
          lastSavedAtRef.current = now;
          onProgressSaveRef.current?.(
            playerId,
            activeEpisode.id,
            `${activeEpisode.number} · ${activeEpisode.title}`,
            time,
            effectiveDuration,
            false
          );
        }
      } else if (enableTtsFallback && audioFailed) {
        const nextT = currentTimeRef.current + dt * playbackRate;
        watchedBucketsRef.current.add(Math.floor(nextT / 5));
        if (nextT >= effectiveDuration) {
          currentTimeRef.current = effectiveDuration;
          setCurrentTime(effectiveDuration);
          setIsPlaying(false);
          setEnergy(0);
          currentMouthRef.current = "closed";
          setMouth("closed");
          audioCoordinator.release("video", playerId);
          const totalBuckets = Math.max(1, Math.ceil(effectiveDuration / 5));
          const trulyWatched =
            effectiveDuration <= 15 ||
            watchedBucketsRef.current.size / totalBuckets >= 0.55;
          if (trulyWatched) {
            onEpisodeWatchedRef.current?.(activeEpisode.id);
          }
          onProgressSaveRef.current?.(
            playerId,
            activeEpisode.id,
            `${activeEpisode.number} · ${activeEpisode.title}`,
            effectiveDuration,
            effectiveDuration,
            trulyWatched
          );
          playCueSound("resolve");
          if (autoAdvanceNext && epIndex < episodes.length - 1) {
            setUpNextVisible(true);
          }
          return;
        }
        currentTimeRef.current = nextT;
        setCurrentTime(nextT);

        const talking = Boolean(
          voiceRef.current?.speakingId?.startsWith(`${playerId}-fb-`)
        );
        if (talking) {
          const sim = 0.14 + 0.24 * Math.abs(Math.sin(now / 95));
          setEnergy(sim);
          const nextM: MouthFrame =
            sim > 0.34 ? "open" : sim > 0.24 ? "mid" : "small";
          if (nextM !== currentMouthRef.current && now - lastMouthSwitchRef.current >= 85) {
            currentMouthRef.current = nextM;
            lastMouthSwitchRef.current = now;
            setMouth(nextM);
          }
        } else {
          setEnergy(0);
          if (currentMouthRef.current !== "closed") {
            currentMouthRef.current = "closed";
            setMouth("closed");
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    activeEpisode.id,
    activeEpisode.number,
    activeEpisode.title,
    audioFailed,
    autoAdvanceNext,
    effectiveDuration,
    enableTtsFallback,
    epIndex,
    episodes.length,
    isPlaying,
    playCueSound,
    playbackRate,
    playerId,
  ]);

  // 6-second Up-Next auto-advance timer
  useEffect(() => {
    if (!upNextVisible || !autoAdvanceNext || epIndex >= episodes.length - 1) {
      setUpNextProgress(0);
      return;
    }
    const DURATION_MS = 6000;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION_MS);
      setUpNextProgress(p);
      if (p >= 1) {
        selectEpisode(epIndex + 1, true);
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoAdvanceNext, epIndex, episodes.length, selectEpisode, upNextVisible]);

  // Emit live playback context to EpuraLabApp -> ProfessorCopilot (throttled to ~1s or scene/state change)
  useEffect(() => {
    const now = performance.now();
    const forceEmit = !isPlaying || lastContextEmitAtRef.current === 0;
    if (!forceEmit && now - lastContextEmitAtRef.current < 1000) return;
    lastContextEmitAtRef.current = now;

    onContextChangeRef.current?.({
      playerId,
      episodeId: activeEpisode.id,
      episodeTitle: `${activeEpisode.number} · ${activeEpisode.title}`,
      currentTimeSec: Math.floor(currentTime),
      durationSec: Math.round(effectiveDuration),
      isPlaying,
      activeSceneId: activeScene.id,
      activeSceneLabel: activeScene.label,
      sceneIndex,
      episodeScenes: scenes.map((s) => ({
        id: s.id,
        startSec: s.startSec,
        endSec: s.endSec,
        label: s.label,
      })),
    });
  }, [
    activeEpisode.id,
    activeEpisode.number,
    activeEpisode.title,
    activeScene.id,
    activeScene.label,
    currentTime,
    effectiveDuration,
    isPlaying,
    playerId,
    sceneIndex,
    scenes,
  ]);

  // Preference setters (persist via onUpdateVideoPrefs)
  const setPlaybackRate = useCallback(
    (rate: number) => {
      setPlaybackRateState(rate);
      onUpdateVideoPrefs?.({ videoPlaybackRate: rate });
    },
    [onUpdateVideoPrefs]
  );

  const setShowCaptions = useCallback(
    (val: boolean | ((prev: boolean) => boolean)) => {
      setShowCaptionsState((prev) => {
        const next = typeof val === "function" ? val(prev) : val;
        onUpdateVideoPrefs?.({ showCaptions: next });
        return next;
      });
    },
    [onUpdateVideoPrefs]
  );

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      setVolumeState(clamped);
      if (clamped > 0 && isMuted) {
        setIsMutedState(false);
        onUpdateVideoPrefs?.({ videoVolume: clamped, videoMuted: false });
      } else {
        onUpdateVideoPrefs?.({ videoVolume: clamped });
      }
    },
    [isMuted, onUpdateVideoPrefs]
  );

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev;
      onUpdateVideoPrefs?.({ videoMuted: next });
      return next;
    });
  }, [onUpdateVideoPrefs]);

  const toggleAutoAdvance = useCallback(() => {
    setAutoAdvanceNextState((prev) => {
      const next = !prev;
      onUpdateVideoPrefs?.({ autoAdvanceNext: next });
      return next;
    });
  }, [onUpdateVideoPrefs]);

  // Unified keyboard shortcuts across ALL 5 players
  const bindKeyboardShortcuts = useCallback(
    (opts: {
      isFullscreen: boolean;
      onToggleFullscreen: () => void;
      onExitCssFullscreen: () => void;
      onRevealControls: () => void;
    }) => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && opts.isFullscreen) {
          e.preventDefault();
          opts.onExitCssFullscreen();
          return;
        }
        if (checkpointActiveRef?.current) return;

        const target = e.target instanceof Element ? e.target : null;
        if (
          e.defaultPrevented ||
          e.isComposing ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          target?.closest(
            "input, textarea, select, [contenteditable], [role=dialog]"
          )
        ) {
          return;
        }

        if (e.code === "Space" || e.key === "k" || e.key === "K") {
          if (e.code === "Space" && target?.closest("button, a")) return;
          e.preventDefault();
          opts.onRevealControls();
          if (!e.repeat) void togglePlay();
        } else if (e.key === "ArrowLeft" || e.key === "j" || e.key === "J") {
          e.preventDefault();
          opts.onRevealControls();
          seekRelative(-10);
        } else if (e.key === "ArrowRight" || e.key === "l" || e.key === "L") {
          e.preventDefault();
          opts.onRevealControls();
          seekRelative(10);
        } else if (e.key === "m" || e.key === "M") {
          e.preventDefault();
          opts.onRevealControls();
          toggleMute();
        } else if (e.key === "c" || e.key === "C") {
          e.preventDefault();
          opts.onRevealControls();
          setShowCaptions((v) => !v);
        } else if (e.key === "f" || e.key === "F") {
          e.preventDefault();
          if (!e.repeat) opts.onToggleFullscreen();
        } else if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          opts.onRevealControls();
          seekToSeconds((Number(e.key) / 10) * effectiveDuration);
        }
      };

      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    },
    [
      checkpointActiveRef,
      effectiveDuration,
      seekRelative,
      seekToSeconds,
      setShowCaptions,
      toggleMute,
      togglePlay,
    ]
  );

  // Reset watched buckets on episode switch
  useEffect(() => {
    watchedBucketsRef.current.clear();
  }, [activeEpisode.id]);

  // Audio DOM event handlers
  const handleAudioPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audio.ended || audioFailed) return;
    setIsPlaying((prev) => (prev ? false : prev));
    setEnergy(0);
    if (currentMouthRef.current !== "closed") {
      currentMouthRef.current = "closed";
      setMouth("closed");
    }
  }, [audioFailed]);

  const handleAudioEnded = useCallback(() => {
    setIsPlaying(false);
    setEnergy(0);
    currentMouthRef.current = "closed";
    setMouth("closed");
    audioCoordinator.release("video", playerId);
    const totalBuckets = Math.max(1, Math.ceil(effectiveDuration / 5));
    const trulyWatched =
      effectiveDuration <= 15 ||
      watchedBucketsRef.current.size / totalBuckets >= 0.55;
    if (trulyWatched) {
      onEpisodeWatchedRef.current?.(activeEpisode.id);
    }
    onProgressSaveRef.current?.(
      playerId,
      activeEpisode.id,
      `${activeEpisode.number} · ${activeEpisode.title}`,
      effectiveDuration,
      effectiveDuration,
      trulyWatched
    );
    playCueSound("resolve");
    if (autoAdvanceNext && epIndex < episodes.length - 1) {
      setUpNextVisible(true);
    }
  }, [
    activeEpisode.id,
    activeEpisode.number,
    activeEpisode.title,
    autoAdvanceNext,
    effectiveDuration,
    epIndex,
    episodes.length,
    playCueSound,
    playerId,
  ]);

  const handleAudioLoadedMetadata = useCallback(
    (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const d = e.currentTarget.duration;
      if (Number.isFinite(d) && d > 0) {
        setMetadata({ episodeId: activeEpisodeRef.current.id, duration: d });
      }
      if (currentTimeRef.current > 0.5 && Math.abs(e.currentTarget.currentTime - currentTimeRef.current) > 0.5) {
        try {
          e.currentTarget.currentTime = Math.min(currentTimeRef.current, d || currentTimeRef.current);
        } catch {
          // ignore
        }
      }
    },
    []
  );

  const nextEpisode =
    epIndex < episodes.length - 1 ? episodes[epIndex + 1] : null;

  return {
    epIndex,
    setEpIndex,
    activeEpisode,
    nextEpisode,
    audioSrc,
    timings,
    scenes,
    sceneIndex,
    activeScene,
    sceneSpan,
    sceneSeconds,
    sceneT,
    isPlaying,
    audioFailed,
    setAudioFailed,
    currentTime,
    effectiveDuration,
    progress: clamp01(currentTime / effectiveDuration),
    playbackRate,
    setPlaybackRate,
    volume,
    setVolume,
    isMuted,
    toggleMute,
    showCaptions,
    setShowCaptions,
    autoAdvanceNext,
    toggleAutoAdvance,
    mouth,
    energy,
    upNextVisible,
    setUpNextVisible,
    upNextProgress,
    audioRef,
    playCueSound,
    togglePlay,
    startPlayback: startPlaybackInternal,
    pausePlayback: () => pausePlaybackInternal(true),
    seekToSeconds,
    seekRelative,
    selectEpisode,
    bindKeyboardShortcuts,
    handleAudioPause,
    handleAudioEnded,
    handleAudioLoadedMetadata,
  };
}
