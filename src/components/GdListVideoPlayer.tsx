"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GD_EPURA_BLOCKS,
  GdEpuraBlock,
  GdEpuraBlockScene,
  GdListTimingsMap,
  blockPointsToGDPoints,
} from "@/lib/gd-epura-list";
import { GDPoint, GDSegment, formatSigned } from "@/lib/gd-math";
import { LipSyncMascot, MouthFrame } from "@/components/LipSyncMascot";
import { InteractivePauseCard } from "@/components/video/InteractivePauseCard";
import {
  CheckpointMarkersOverlay,
  CheckpointToggleButton,
  useCheckpointController,
} from "@/components/video/useCheckpointController";
import { playVideoSound, type VideoSound } from "@/lib/video-effects";
import { TtsModelTier, VoiceState } from "@/lib/voice";
import { sfx } from "@/lib/sfx";
import styles from "@/components/MotionVideoPlayer.module.css";
import {
  Captions,
  CheckCircle2,
  Compass,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

interface GdListVideoPlayerProps {
  watchedEpisodes?: string[];
  onEpisodeWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean) => void;
  onOpenInLab: (payload: {
    points: GDPoint[];
    segments: GDSegment[];
    foldAngle: number;
    showBisectors?: boolean;
  }) => void;
  voice: VoiceState;
  voiceRate: number;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / Math.max(1e-4, e1 - e0));
  return t * t * (3 - 2 * t);
}

function GdBlockCanvas({
  block,
  sceneIndex,
  t,
}: {
  block: GdEpuraBlock;
  sceneIndex: number;
  t: number;
}) {
  // Left sheet: A4 Drafting Epura (-5..+5 cm around origin O with clean top/bottom margins)
  const ox = 290;
  const oy = 258;
  const step = 31; // 1 cm = 31 px in SVG space

  const toX = (x: number) => ox + x * step;
  const toPvY = (z: number) => oy - z * step; // +cota up
  const toPhY = (y: number) => oy + y * step; // +afast down

  return (
    <g>
      {/* Left: Millimeter Sheet */}
      <rect x="44" y="74" width="492" height="366" rx="14" fill="#0B1528" stroke="rgba(148,163,184,0.24)" strokeWidth="1.5" />
      {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((tick) => {
        const px = toX(tick);
        const py = oy - tick * step;
        return (
          <g key={tick}>
            <line x1={px} y1="84" x2={px} y2="430" stroke={tick === 0 ? "rgba(56,189,248,0.22)" : "rgba(148,163,184,0.08)"} />
            {Math.abs(tick) <= 4 && (
              <line x1="56" y1={py} x2="524" y2={py} stroke="rgba(148,163,184,0.08)" />
            )}
            <text x={px} y={oy + 15} textAnchor="middle" fontSize="9.5" fill={tick === 0 ? "#2DD4BF" : "#64748B"} fontFamily="var(--font-mono), monospace">
              {tick === 0 ? "O" : tick > 0 ? `+${tick}` : tick}
            </text>
          </g>
        );
      })}

      {/* Linha de Terra (LT) */}
      <line x1="60" y1={oy} x2="516" y2={oy} stroke="#2DD4BF" strokeWidth="2.8" />
      <line x1="62" y1={oy + 5} x2="80" y2={oy + 5} stroke="#2DD4BF" strokeWidth="1.8" />
      <line x1="496" y1={oy + 5} x2="514" y2={oy + 5} stroke="#2DD4BF" strokeWidth="1.8" />
      <text x="518" y={oy - 6} textAnchor="end" fontSize="11" fontWeight="800" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">
        LT (1u = 1cm)
      </text>

      {/* Origin circle */}
      <circle cx={ox} cy={oy} r="4.5" fill="#2DD4BF" />

      {/* Draw all points up to active sceneIndex */}
      {block.points.slice(0, sceneIndex + 1).map((pt, idx) => {
        const isCurrent = idx === sceneIndex;
        // Show full resolved projection on poster frame (t ≈ 0), then animate from LT once playback starts
        const pProg = isCurrent ? (t < 0.01 ? 1 : smooth(0.05, 0.65, t)) : 1;
        const sx = toX(pt.x);
        const pvY = toPvY(pt.z);
        const phY = toPhY(pt.y);
        const curPvY = oy + (pvY - oy) * pProg;
        const curPhY = oy + (phY - oy) * pProg;
        const topY = Math.min(oy, curPvY, curPhY);
        const botY = Math.max(oy, curPvY, curPhY);
        const coincident = Math.abs(pt.y + pt.z) < 0.05;

        return (
          <g key={pt.id} opacity={isCurrent ? 1 : 0.65}>
            <line
              x1={sx}
              y1={topY}
              x2={sx}
              y2={botY}
              stroke={isCurrent ? "#FDE68A" : "#64748B"}
              strokeWidth={isCurrent ? 2 : 1.2}
              strokeDasharray="4 3"
            />
            {isCurrent && (
              <circle cx={sx} cy={oy} r={10 + 4 * Math.sin(t * 10)} fill="none" stroke="#F59E0B" strokeOpacity="0.5" strokeWidth="1.5" />
            )}

            {coincident ? (
              <g>
                <circle cx={sx} cy={curPvY} r={isCurrent ? 7.5 : 5.5} fill="#A855F7" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx + 10} y={Math.abs(pt.z) < 0.05 ? curPvY - 12 : curPvY + 4} fontSize="12" fontWeight="800" fill="#E9D5FF" fontFamily="var(--font-mono), monospace">
                  {pt.label}≡{pt.label}&apos;
                </text>
              </g>
            ) : (
              <g>
                <circle cx={sx} cy={curPvY} r={isCurrent ? 7 : 5} fill="#EF4444" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx + 9} y={Math.abs(pt.z) < 0.05 ? curPvY - 10 : curPvY + 4} fontSize="12" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
                  {pt.label}&apos;
                </text>
                <circle cx={sx} cy={curPhY} r={isCurrent ? 7 : 5} fill="#38BDF8" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx - 9} y={Math.abs(pt.y) < 0.05 ? curPhY - 10 : curPhY + 4} textAnchor="end" fontSize="12" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
                  {pt.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Right side: Live Table + Active Point Guide */}
      <rect x="556" y="74" width="368" height="366" rx="16" fill="rgba(13,22,40,0.92)" stroke={`${block.themeAccent}55`} strokeWidth="1.5" />
      <text x="576" y="102" fontSize="11.5" fontWeight="800" fill={block.themeAccent} fontFamily="var(--font-mono), monospace">
        GABARITO DO {block.number} ({block.columnTitle.toUpperCase()})
      </text>

      {block.points.map((pt, idx) => {
        const y = 122 + idx * 54;
        const active = idx === sceneIndex;
        const done = idx <= sceneIndex;
        return (
          <g key={pt.id}>
            <rect
              x="572"
              y={y}
              width="336"
              height="44"
              rx="10"
              fill={active ? "rgba(56,189,248,0.16)" : "rgba(15,23,42,0.72)"}
              stroke={active ? block.themeAccent : "rgba(148,163,184,0.18)"}
              strokeWidth={active ? 1.8 : 1}
            />
            <text x="586" y={y + 27} fontSize="13.5" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">
              ({pt.label})({formatSigned(pt.x)}; {formatSigned(pt.y)}; {formatSigned(pt.z)})
            </text>
            <text x="894" y={y + 27} textAnchor="end" fontSize="12.5" fontWeight="800" fill={done ? "#6EE7B7" : "#475569"} fontFamily="var(--font-mono), monospace">
              {done ? pt.shortAnswer : "..."}
            </text>
          </g>
        );
      })}

      {/* Active step detail box */}
      {(() => {
        const curPt = block.points[sceneIndex];
        return (
          <g>
            <rect x="572" y="344" width="336" height="82" rx="12" fill="rgba(245,158,11,0.12)" stroke="rgba(245,158,11,0.45)" />
            <text x="586" y="368" fontSize="12" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
              • {curPt.pvRule}
            </text>
            <text x="586" y="392" fontSize="12" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
              • {curPt.phRule}
            </text>
            <text x="586" y="414" fontSize="11" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
              Escala A4: x = {formatSigned(curPt.x)} cm de O
            </text>
          </g>
        );
      })()}
    </g>
  );
}

export function GdListVideoPlayer({
  watchedEpisodes = [],
  onEpisodeWatched,
  onCheckpointXp,
  onOpenInLab,
  voice,
  voiceRate,
  customApiKey,
  ttsModelTier,
}: GdListVideoPlayerProps) {
  const [epIndex, setEpIndex] = useState(0);
  const [timings, setTimings] = useState<GdListTimingsMap>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(145);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [mouth, setMouth] = useState<MouthFrame>("closed");
  const [energy, setEnergy] = useState(0);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [cssFullscreen, setCssFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const isFullscreen = nativeFullscreen || cssFullscreen;
  const playerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sfxGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSceneIdRef = useRef<string | null>(null);
  const spokenFallbackRef = useRef<string | null>(null);

  useEffect(() => {
    fetch("/audio/gd-list/timings.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: GdListTimingsMap) => setTimings(d || {}))
      .catch(() => {});
  }, []);

  const block = GD_EPURA_BLOCKS[epIndex] ?? GD_EPURA_BLOCKS[0];
  const epTiming = timings[block.episodeId];

  const scenes: GdEpuraBlockScene[] = useMemo(() => {
    if (!epTiming?.scenes?.length) return block.scenes;
    return block.scenes.map((sc, idx) => {
      const timed = epTiming.scenes.find((ts) => ts.id === sc.id) ?? epTiming.scenes[idx];
      if (!timed) return sc;
      return { ...sc, startSec: timed.startSec, endSec: timed.endSec };
    });
  }, [block.scenes, epTiming]);

  const effectiveDuration = Math.max(
    1,
    audioFailed
      ? scenes[scenes.length - 1]?.endSec || 145
      : duration || epTiming?.duration || scenes[scenes.length - 1]?.endSec || 145
  );

  const sceneIndex = useMemo(() => {
    const idx = scenes.findIndex(
      (sc, i) =>
        currentTime >= sc.startSec &&
        (currentTime < sc.endSec || i === scenes.length - 1)
    );
    return idx >= 0 ? idx : 0;
  }, [scenes, currentTime]);

  const activeScene = scenes[sceneIndex] ?? scenes[0];
  const sceneSpan = Math.max(0.25, activeScene.endSec - activeScene.startSec);
  const sceneT = clamp01((currentTime - activeScene.startSec) / sceneSpan);

  const ensureAudioGraph = useCallback(() => {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      const ctx = new AudioCtor();
      const sfxGain = ctx.createGain();
      sfxGain.gain.value = isMuted ? 0 : volume;
      sfxGain.connect(ctx.destination);
      audioCtxRef.current = ctx;
      sfxGainRef.current = sfxGain;
    }
    const audio = audioRef.current;
    if (audio && !analyserRef.current && audioCtxRef.current) {
      try {
        const source = audioCtxRef.current.createMediaElementSource(audio);
        const analyser = audioCtxRef.current.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyser.connect(audioCtxRef.current.destination);
        analyserRef.current = analyser;
      } catch {
        // ignore
      }
    }
    if (audioCtxRef.current?.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
  }, [isMuted, volume]);

  const playCueSound = useCallback(
    (sound: VideoSound) => {
      if (!sfx.isEnabled() || isMuted || volume <= 0.01) return;
      const ctx = audioCtxRef.current;
      const out = sfxGainRef.current;
      if (ctx && out && ctx.state === "running") {
        playVideoSound(ctx, out, sound);
      }
    },
    [isMuted, volume]
  );

  useEffect(() => {
    if (!isPlaying) {
      lastSceneIdRef.current = activeScene.id;
      return;
    }
    if (lastSceneIdRef.current !== activeScene.id) {
      lastSceneIdRef.current = activeScene.id;
      playCueSound(activeScene.soundCue ?? "whoosh");
    }
    const key = `${block.episodeId}:${activeScene.id}`;
    if (audioFailed && !isMuted && spokenFallbackRef.current !== key) {
      spokenFallbackRef.current = key;
      void voice.speak(
        `gd-list-fb-${key}`,
        activeScene.script,
        "monge",
        Math.max(0.85, Math.min(1.35, voiceRate * playbackRate)),
        customApiKey,
        ttsModelTier
      );
    }
  }, [
    activeScene.id,
    activeScene.script,
    activeScene.soundCue,
    audioFailed,
    block.episodeId,
    customApiKey,
    isMuted,
    isPlaying,
    playCueSound,
    playbackRate,
    ttsModelTier,
    voice,
    voiceRate,
  ]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = isMuted ? 0 : volume;
      audio.muted = isMuted;
      audio.playbackRate = playbackRate;
    }
    if (sfxGainRef.current) {
      sfxGainRef.current.gain.value = isMuted ? 0 : volume;
    }
  }, [volume, isMuted, playbackRate]);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setNativeFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  const revealControls = useCallback(
    (pin = false) => {
      setControlsVisible(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (!pin && isFullscreen && isPlaying) {
        hideTimerRef.current = setTimeout(() => setControlsVisible(false), 2600);
      }
    },
    [isFullscreen, isPlaying]
  );

  const toggleFullscreen = useCallback(async () => {
    const el = playerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (!el) return;
    if (isFullscreen) {
      setCssFullscreen(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      return;
    }
    try {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      else setCssFullscreen(true);
    } catch {
      setCssFullscreen(true);
    }
  }, [isFullscreen]);

  useEffect(() => {
    const bins = new Uint8Array(128);
    let smoothE = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastNow) / 1000);
      lastNow = now;
      const audio = audioRef.current;

      if (!audioFailed && audio && !audio.paused) {
        setCurrentTime(audio.currentTime);
        if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
        if (analyserRef.current) {
          analyserRef.current.getByteTimeDomainData(bins);
          let sum = 0;
          for (let i = 0; i < bins.length; i++) {
            const n = (bins[i] - 128) / 128;
            sum += n * n;
          }
          const rms = Math.sqrt(sum / bins.length);
          smoothE = smoothE * 0.65 + rms * 0.35;
          setEnergy(smoothE);
          setMouth(smoothE > 0.14 ? "open" : smoothE > 0.08 ? "mid" : smoothE > 0.032 ? "small" : "closed");
        }
      } else if (isPlaying && audioFailed) {
        setCurrentTime((prev) => {
          const next = prev + dt * playbackRate;
          if (next >= effectiveDuration) {
            setIsPlaying(false);
            setMouth("closed");
            setEnergy(0);
            onEpisodeWatched?.(block.episodeId);
            playCueSound("resolve");
            return effectiveDuration;
          }
          return next;
        });
        const talking = Boolean(voice.speakingId?.startsWith("gd-list-fb-"));
        if (talking) {
          const sim = 0.08 + 0.09 * Math.abs(Math.sin(now / 95));
          setEnergy(sim);
          setMouth(sim > 0.14 ? "open" : sim > 0.09 ? "mid" : "small");
        } else {
          setEnergy(0);
          setMouth("closed");
        }
      } else {
        setEnergy(0);
        setMouth("closed");
      }

      if (isPlaying) rafRef.current = requestAnimationFrame(tick);
    };

    if (isPlaying) {
      lastNow = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [audioFailed, block.episodeId, effectiveDuration, isPlaying, onEpisodeWatched, playCueSound, playbackRate, voice.speakingId]);

  const togglePlay = useCallback(async () => {
    ensureAudioGraph();
    const audio = audioRef.current;
    if (isPlaying) {
      audio?.pause();
      voice.stop();
      setIsPlaying(false);
      return;
    }
    if (!audioFailed && audio) {
      try {
        await audio.play();
        setIsPlaying(true);
        return;
      } catch {
        setAudioFailed(true);
      }
    }
    if (currentTime >= effectiveDuration - 0.1) setCurrentTime(0);
    spokenFallbackRef.current = null;
    setIsPlaying(true);
  }, [audioFailed, currentTime, effectiveDuration, ensureAudioGraph, isPlaying, voice]);

  const seekToSeconds = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration, sec));
      if (audioRef.current && !audioFailed) audioRef.current.currentTime = clamped;
      spokenFallbackRef.current = null;
      setCurrentTime(clamped);
    },
    [audioFailed, effectiveDuration]
  );

  const pauseForCheckpoint = useCallback(() => {
    audioRef.current?.pause();
    voice.stop();
    setIsPlaying(false);
  }, [voice]);

  const resumeFromCheckpoint = useCallback(() => {
    ensureAudioGraph();
    const audio = audioRef.current;
    if (!audioFailed && audio) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {
        setAudioFailed(true);
        setIsPlaying(true);
      });
    } else {
      setIsPlaying(true);
    }
  }, [audioFailed, ensureAudioGraph]);

  const cpCtrl = useCheckpointController({
    episodeId: block.episodeId,
    scenes,
    currentTime,
    isPlaying,
    pausePlayback: pauseForCheckpoint,
    resumePlayback: resumeFromCheckpoint,
    onCheckpointAnswer: (cp, isCorrect, xp) => {
      onCheckpointXp?.(xp, `video:${cp.episodeId}`, isCorrect);
    },
  });

  const handleSeek = useCallback(
    (sec: number) => {
      const clamped = Math.max(0, Math.min(effectiveDuration, sec));
      cpCtrl.notifySeek(clamped);
      seekToSeconds(clamped);
    },
    [cpCtrl, effectiveDuration, seekToSeconds]
  );

  const selectBlock = (idx: number) => {
    const safe = ((idx % GD_EPURA_BLOCKS.length) + GD_EPURA_BLOCKS.length) % GD_EPURA_BLOCKS.length;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    voice.stop();
    setAudioFailed(false);
    setIsPlaying(false);
    setCurrentTime(0);
    spokenFallbackRef.current = null;
    setEpIndex(safe);
    sfx.click();
  };

  const progress = clamp01(currentTime / effectiveDuration);
  const hideChrome = isFullscreen && !controlsVisible;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
      <div className="space-y-3">
        <div
          ref={playerRef}
          data-video-player
          data-fullscreen={isFullscreen ? "true" : undefined}
          data-expanded={cssFullscreen ? "true" : undefined}
          data-idle-cursor={hideChrome ? "true" : undefined}
          onPointerMove={() => revealControls(false)}
          onPointerDown={() => revealControls(false)}
          className={`${styles.player} text-white`}
        >
          <audio
            ref={audioRef}
            src={epTiming?.audioSrc || block.audioSrc}
            preload="metadata"
            onCanPlay={() => setAudioFailed(false)}
            onError={() => setAudioFailed(true)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onEnded={() => {
              setIsPlaying(false);
              setMouth("closed");
              setEnergy(0);
              onEpisodeWatched?.(block.episodeId);
              playCueSound("resolve");
            }}
          />

          <div data-video-frame className={styles.frame} onClick={() => void togglePlay()}>
            <svg viewBox="0 0 960 540" className="w-full h-full block select-none">
              <defs>
                <clipPath id="gdListBgClip">
                  <rect width="960" height="540" />
                </clipPath>
              </defs>
              <rect width="960" height="540" fill="#070E1C" />
              <g clipPath="url(#gdListBgClip)" opacity={0.14}>
                <image
                  href="/illustrations/gd/epura-a4-sheet.webp"
                  x="-10"
                  y="0"
                  width="980"
                  height="540"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              <g>
                <rect x="28" y="18" width="904" height="44" rx="14" fill="rgba(15,23,42,0.82)" stroke="rgba(56,189,248,0.25)" />
                <circle cx="52" cy="40" r="5.5" fill={block.themeAccent} />
                <text x="68" y="45" fontSize="13.5" fontWeight="800" fill={block.themeAccent} fontFamily="var(--font-mono), monospace">
                  LISTA ÉPURA · {block.number}
                </text>
                <text x="275" y="45" fontSize="13.5" fontWeight="700" fill="#F1F5F9">
                  {activeScene.label}
                </text>
                <text x="912" y="45" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
                  Ponto {sceneIndex + 1}/{scenes.length}
                </text>
              </g>
              <GdBlockCanvas block={block} sceneIndex={sceneIndex} t={sceneT} />
            </svg>

            <div data-video-presenter className={styles.presenter}>
              <LipSyncMascot mouth={mouth} energy={energy} isPlaying={isPlaying} label="Prof. Monge" />
            </div>

            {showCaptions && (
              <div className={styles.captionBand} aria-live="polite">
                <p className={styles.caption}>{activeScene.subtitle}</p>
              </div>
            )}

            {!isPlaying && !cpCtrl.activeCheckpoint && currentTime < 0.25 && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                <div className="w-16 h-16 rounded-full bg-sky-500/95 text-slate-950 flex items-center justify-center shadow-2xl">
                  <Play className="w-7 h-7 fill-current ml-0.5" />
                </div>
              </div>
            )}

            {cpCtrl.activeCheckpoint && (
              <InteractivePauseCard
                checkpoint={cpCtrl.activeCheckpoint}
                accentColor={block.themeAccent}
                onAnswer={cpCtrl.handleAnswer}
                onResume={cpCtrl.handleResume}
              />
            )}
          </div>

          <div
            data-video-controls
            data-visible={controlsVisible ? "true" : undefined}
            className={`${styles.transport} px-3.5 py-2.5 border-t border-white/10 space-y-2`}
          >
            <div className="space-y-1">
              <div className={styles.timeline}>
                <div className={styles.track}>
                  {scenes.map((sc) => {
                    const segStart = sc.startSec / effectiveDuration;
                    const segEnd = sc.endSec / effectiveDuration;
                    const widthPct = Math.max(2, (segEnd - segStart) * 100);
                    const playedInSeg = clamp01((progress - segStart) / Math.max(0.001, segEnd - segStart)) * 100;
                    return (
                      <span key={sc.id} className={styles.segment} style={{ width: `${widthPct}%` }}>
                        <span className={styles.segmentPlayed} style={{ width: `${playedInSeg}%` }} />
                      </span>
                    );
                  })}
                </div>
                <CheckpointMarkersOverlay
                  checkpoints={cpCtrl.resolvedCheckpoints}
                  effectiveDuration={effectiveDuration}
                />
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={Math.round(progress * 1000)}
                  onChange={(e) => handleSeek((Number(e.target.value) / 1000) * effectiveDuration)}
                  aria-label="Linha do tempo do bloco"
                  className={styles.scrubber}
                />
              </div>

              <div className={`${styles.chapters} flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1`}>
                {scenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSeek(sc.startSec + 0.05)}
                    className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition ${
                      idx === sceneIndex
                        ? "bg-sky-500/25 text-sky-300 border border-sky-400/50"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {idx + 1}. {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void togglePlay()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? "Pausar" : "Assistir"}
                </button>
                <button type="button" onClick={() => handleSeek(currentTime - 10)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300" aria-label="Voltar 10s">
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => selectBlock(epIndex - 1)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300" aria-label="Bloco anterior">
                  <SkipBack className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => selectBlock(epIndex + 1)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300" aria-label="Próximo bloco">
                  <SkipForward className="w-4 h-4" />
                </button>
                <span className="font-mono text-[11px] text-slate-400 pl-1">
                  {formatTime(currentTime)} / {formatTime(effectiveDuration)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setIsMuted((m) => !m)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300" aria-label="Som">
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const speeds = [0.85, 1, 1.25, 1.5];
                    setPlaybackRate(speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length]);
                  }}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-mono text-[11px] font-bold"
                >
                  {playbackRate}x
                </button>
                <CheckpointToggleButton
                  enabled={cpCtrl.checkpointsEnabled}
                  count={cpCtrl.resolvedCheckpoints.length}
                  onToggle={() => cpCtrl.setCheckpointsEnabled((v) => !v)}
                />
                <button
                  type="button"
                  onClick={() => setShowCaptions((v) => !v)}
                  className={`p-1.5 rounded-lg ${showCaptions ? "bg-amber-400/20 text-amber-300" : "text-slate-400"}`}
                  aria-label="Legendas"
                >
                  <Captions className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => void toggleFullscreen()} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300" aria-label="Tela cheia">
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-draft">
          <div>
            <div className="text-[11px] font-mono font-extrabold text-ph dark:text-sky-400">
              LISTA DE ÉPURA · PROF. ANDRÉ CASTRO · {block.number}
            </div>
            <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">{block.title}</h3>
            <p className="text-xs text-ink-500 dark:text-slate-400">{block.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onOpenInLab({
                points: blockPointsToGDPoints(block),
                segments: [],
                foldAngle: 90,
                showBisectors: Boolean(block.showBisectors),
              });
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ph hover:bg-ph-dark text-white text-xs font-extrabold transition"
          >
            <Compass className="w-4 h-4" /> Abrir {block.number} no Lab 3D ⇄ 2D
          </button>
        </div>
      </div>

      {/* Playlist of 3 Blocks */}
      <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400 px-1">
          3 Videoaulas · Blocos da Lista
        </div>
        <div className="space-y-2">
          {GD_EPURA_BLOCKS.map((b, idx) => {
            const active = idx === epIndex;
            const watched = watchedEpisodes.includes(b.episodeId);
            const dur = timings[b.episodeId]?.duration;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => selectBlock(idx)}
                className={`w-full text-left p-3 rounded-2xl border transition flex items-start gap-2.5 ${
                  active
                    ? "bg-ink-900 text-paper-50 border-ink-900 dark:bg-sky-500 dark:text-blueprint-950"
                    : "bg-paper-100/70 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800"
                }`}
              >
                <span className="mt-0.5 w-7 h-7 rounded-xl bg-paper-200 dark:bg-blueprint-800 text-ink-800 dark:text-slate-200 flex items-center justify-center shrink-0 font-mono text-xs font-extrabold">
                  {watched ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[10px] font-mono font-extrabold">
                    <span className={active ? "text-amber-300 dark:text-blueprint-950" : "text-ph dark:text-sky-400"}>{b.number}</span>
                    <span>{dur ? formatTime(dur) : b.durationHint}</span>
                  </div>
                  <div className="text-xs font-bold leading-snug mt-0.5">
                    {b.points.map((p) => `(${p.label})`).join(", ")}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
