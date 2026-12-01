"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Captions,
  FastForward,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import styles from "@/components/MotionVideoPlayer.module.css";
import {
  CheckpointMarkersOverlay,
  CheckpointToggleButton,
  type ResolvedLessonCheckpoint,
} from "./useCheckpointController";
import { formatVideoTime, type UnifiedSceneCue } from "./useUnifiedVideoEngine";

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];

interface VideoPlayerControlsProps {
  scenes: UnifiedSceneCue[];
  sceneIndex: number;
  currentTime: number;
  effectiveDuration: number;
  progress: number;
  isPlaying: boolean;
  isFullscreen: boolean;
  controlsVisible: boolean;
  checkpointActive?: boolean;
  playbackRate: number;
  volume: number;
  isMuted: boolean;
  showCaptions: boolean;
  autoAdvanceNext: boolean;
  accentColor?: string;
  checkpoints: ResolvedLessonCheckpoint[];
  checkpointsEnabled: boolean;
  hasPrevNextEpisodes?: boolean;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onSeekRelative: (deltaSec: number) => void;
  onPrevEpisode?: () => void;
  onNextEpisode?: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleCaptions: () => void;
  onToggleAutoAdvance: () => void;
  onToggleCheckpoints: () => void;
  onToggleFullscreen: () => void;
  onScrubStateChange: (scrubbing: boolean) => void;
  onMenuOpenChange: (open: boolean) => void;
  onControlsHoverChange: (hovering: boolean) => void;
  onUserInteraction: () => void;
}

export function VideoPlayerControls({
  scenes,
  sceneIndex,
  currentTime,
  effectiveDuration,
  progress,
  isPlaying,
  isFullscreen,
  controlsVisible,
  checkpointActive = false,
  playbackRate,
  volume,
  isMuted,
  showCaptions,
  autoAdvanceNext,
  accentColor = "#38BDF8",
  checkpoints,
  checkpointsEnabled,
  hasPrevNextEpisodes = true,
  onTogglePlay,
  onSeek,
  onSeekRelative,
  onPrevEpisode,
  onNextEpisode,
  onPlaybackRateChange,
  onVolumeChange,
  onToggleMute,
  onToggleCaptions,
  onToggleAutoAdvance,
  onToggleCheckpoints,
  onToggleFullscreen,
  onScrubStateChange,
  onMenuOpenChange,
  onControlsHoverChange,
  onUserInteraction,
}: VideoPlayerControlsProps) {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const speedMenuRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [scrubPreview, setScrubPreview] = useState<{
    ratio: number;
    time: number;
    sceneIndex: number;
    label: string;
    subtitle: string;
    isTouch: boolean;
  } | null>(null);

  const updateScrubPreview = useCallback(
    (clientX: number, isTouch: boolean) => {
      const el = timelineRef.current;
      if (!el || effectiveDuration <= 0) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const time = ratio * effectiveDuration;
      let idx = scenes.findIndex((s) => time >= s.startSec && time < s.endSec);
      if (idx === -1) {
        idx =
          time >= (scenes[scenes.length - 1]?.startSec ?? 0)
            ? scenes.length - 1
            : 0;
      }
      const sc = scenes[idx] ?? scenes[0];
      setScrubPreview({
        ratio,
        time,
        sceneIndex: idx,
        label: sc?.label ?? "",
        subtitle: sc?.subtitle ?? "",
        isTouch,
      });
    },
    [effectiveDuration, scenes]
  );

  const toggleSpeedMenu = () => {
    setSpeedMenuOpen((prev) => {
      const next = !prev;
      onMenuOpenChange(next);
      onUserInteraction();
      return next;
    });
  };

  const pickSpeed = (rate: number) => {
    onPlaybackRateChange(rate);
    setSpeedMenuOpen(false);
    onMenuOpenChange(false);
    onUserInteraction();
  };

  const finishScrubbing = () => {
    if (!scrubbingRef.current) return;
    scrubbingRef.current = false;
    onScrubStateChange(false);
    setScrubPreview(null);
  };

  useEffect(() => {
    if (!speedMenuOpen) return;
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (!(event instanceof KeyboardEvent) && event.target instanceof Node &&
          speedMenuRef.current?.contains(event.target)) return;
      if (event instanceof KeyboardEvent) {
        event.preventDefault();
        event.stopPropagation();
        speedMenuRef.current?.querySelector("button")?.focus();
      }
      setSpeedMenuOpen(false);
      onMenuOpenChange(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss, true);
    };
  }, [onMenuOpenChange, speedMenuOpen]);

  // Immediately dismiss open speed menu / scrub preview when an interactive card appears
  useEffect(() => {
    if (!checkpointActive) return;
    setSpeedMenuOpen(false);
    onMenuOpenChange(false);
    if (scrubbingRef.current) {
      scrubbingRef.current = false;
      onScrubStateChange(false);
    }
    setScrubPreview(null);
  }, [checkpointActive, onMenuOpenChange, onScrubStateChange]);

  return (
    <div
      data-video-controls
      data-visible={!checkpointActive && (controlsVisible || !isPlaying) ? "true" : undefined}
      aria-hidden={checkpointActive || undefined}
      onPointerEnter={(e) => {
        if (checkpointActive) return;
        if (e.pointerType === "mouse") onControlsHoverChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onControlsHoverChange(false);
      }}
      onPointerDown={() => {
        if (!checkpointActive) onUserInteraction();
      }}
      className={`${styles.transport} border-t border-white/10 px-3 py-2 sm:px-4 space-y-1.5`}
    >
      {/* Segmented Timeline + Scene Preview Tooltip + Checkpoint Diamonds */}
      <div className="space-y-1">
        <div
          ref={timelineRef}
          className={styles.timeline}
          onPointerMove={(e) => {
            updateScrubPreview(e.clientX, e.pointerType !== "mouse");
            onUserInteraction();
          }}
          onPointerLeave={() => {
            if (!scrubbingRef.current) setScrubPreview(null);
          }}
        >
          {scrubPreview && (
            <div
              data-scrub-tooltip
              data-touch={scrubPreview.isTouch ? "true" : undefined}
              className={styles.scrubTooltip}
              style={{
                left: `${Math.min(86, Math.max(14, scrubPreview.ratio * 100))}%`,
              }}
            >
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-mono text-[11px] font-extrabold shrink-0"
                    style={{ color: accentColor }}
                  >
                    {formatVideoTime(scrubPreview.time)}
                  </span>
                  <span className="truncate text-[11px] font-bold text-white">
                    {scrubPreview.sceneIndex + 1}. {scrubPreview.label}
                  </span>
                </div>
                {scrubPreview.subtitle && (
                  <span className="truncate text-[10px] text-slate-300 max-w-[220px]">
                    {scrubPreview.subtitle}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className={styles.track} aria-hidden="true">
            {scenes.map((scene, idx) => {
              const span = Math.max(0.2, scene.endSec - scene.startSec);
              const widthPct =
                (span / Math.max(0.2, effectiveDuration)) * 100;
              const playedInSeg =
                Math.max(0, Math.min(1, (currentTime - scene.startSec) / span)) *
                100;
              const hoverInSeg = scrubPreview
                ? Math.max(
                    0,
                    Math.min(1, (scrubPreview.time - scene.startSec) / span)
                  ) * 100
                : 0;
              return (
                <span
                  key={scene.id}
                  className={styles.segment}
                  data-hovered={scrubPreview?.sceneIndex === idx ? "true" : undefined}
                  style={{ width: `${widthPct}%` }}
                >
                  {hoverInSeg > 0 && (
                    <span
                      className={styles.segmentHover}
                      style={{ width: `${hoverInSeg}%` }}
                    />
                  )}
                  <span
                    className={styles.segmentPlayed}
                    style={{ width: `${playedInSeg}%` }}
                  />
                </span>
              );
            })}
          </div>

          <CheckpointMarkersOverlay
            checkpoints={checkpoints}
            effectiveDuration={effectiveDuration}
          />

          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(progress * 1000)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              scrubbingRef.current = true;
              onScrubStateChange(true);
              updateScrubPreview(e.clientX, e.pointerType !== "mouse");
              onUserInteraction();
            }}
            onPointerUp={() => {
              finishScrubbing();
              onUserInteraction();
            }}
            onPointerCancel={finishScrubbing}
            onLostPointerCapture={finishScrubbing}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              onSeek((Number(e.target.value) / 1000) * effectiveDuration);
              onUserInteraction();
            }}
            aria-label="Linha do tempo do vídeo"
            aria-valuetext={`${formatVideoTime(currentTime)} de ${formatVideoTime(
              effectiveDuration
            )}`}
            className={styles.scrubber}
          />
        </div>

        {/* Chapter Jump Pills (hidden in fullscreen for clean viewing) */}
        <div
          className={`${styles.chapters} flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5`}
        >
          {scenes.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                onSeek(sc.startSec + 0.05);
                onUserInteraction();
              }}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition ${
                idx === sceneIndex
                  ? "bg-sky-500/25 text-sky-200 border border-sky-400/50"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {idx + 1}. {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left Cluster: Play/Pause, -10s, +10s, Prev/Next, Time */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-control-play
            onClick={() => {
              onTogglePlay();
              onUserInteraction();
            }}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold transition"
            aria-label={isPlaying ? "Pausar" : "Reproduzir"}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span className="hidden sm:inline">Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span className="hidden sm:inline">Assistir</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onSeekRelative(-10);
              onUserInteraction();
            }}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
            title="Retroceder 10 segundos (J ou ←)"
            aria-label="Retroceder 10 segundos"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              onSeekRelative(10);
              onUserInteraction();
            }}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
            title="Avançar 10 segundos (L ou →)"
            aria-label="Avançar 10 segundos"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {hasPrevNextEpisodes && onPrevEpisode && onNextEpisode && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={onPrevEpisode}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 transition"
                title="Aula anterior"
                aria-label="Aula anterior"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onNextEpisode}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 transition"
                title="Próxima aula"
                aria-label="Próxima aula"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <span
            data-video-time
            className="ml-1 font-mono text-xs font-bold text-slate-300 tabular-nums"
          >
            {formatVideoTime(currentTime)} / {formatVideoTime(effectiveDuration)}
          </span>
        </div>

        {/* Right Cluster: Volume, Speed, Captions, Auto-Next, Checkpoints, Fullscreen */}
        <div className="flex items-center gap-1 sm:gap-1.5 relative">
          {/* Volume / Mute */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onToggleMute();
                onUserInteraction();
              }}
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 transition"
              title={isMuted ? "Ativar som (M)" : "Silenciar (M)"}
              aria-label={isMuted ? "Ativar som" : "Silenciar"}
            >
              {isMuted || volume <= 0.01 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                onVolumeChange(Number(e.target.value));
                onUserInteraction();
              }}
              aria-label="Volume do vídeo"
              className="hidden md:block w-16 accent-sky-400 cursor-pointer"
            />
          </div>

          {/* Speed Popover */}
          <div ref={speedMenuRef} className="relative">
            <button
              type="button"
              data-speed-toggle
              onClick={toggleSpeedMenu}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/15 font-mono text-xs font-extrabold text-slate-200 transition"
              title="Velocidade de reprodução"
              aria-expanded={speedMenuOpen}
              aria-label={`Velocidade ${playbackRate}x`}
            >
              {playbackRate}x
            </button>
            {speedMenuOpen && (
              <div
                data-speed-menu
                className="absolute bottom-11 right-0 z-30 w-24 rounded-xl border border-white/20 bg-slate-950/95 p-1 shadow-2xl backdrop-blur-md space-y-0.5"
              >
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => pickSpeed(rate)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold transition ${
                      playbackRate === rate
                        ? "bg-sky-500/25 text-sky-300"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Captions Toggle */}
          <button
            type="button"
            data-captions-toggle
            onClick={() => {
              onToggleCaptions();
              onUserInteraction();
            }}
            aria-pressed={showCaptions}
            className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl transition ${
              showCaptions
                ? "bg-sky-500/25 text-sky-300 border border-sky-400/40"
                : "bg-white/5 text-slate-400 hover:bg-white/15"
            }`}
            title={showCaptions ? "Ocultar legendas (C)" : "Mostrar legendas (C)"}
            aria-label="Alternar legendas"
          >
            <Captions className="w-4 h-4" />
          </button>

          {/* Auto-Advance Toggle */}
          {hasPrevNextEpisodes && (
            <button
              type="button"
              data-autonext-toggle
              onClick={() => {
                onToggleAutoAdvance();
                onUserInteraction();
              }}
              aria-pressed={autoAdvanceNext}
              className={`hidden sm:inline-flex min-h-[38px] items-center gap-1 px-2.5 rounded-xl font-mono text-[11px] font-extrabold transition ${
                autoAdvanceNext
                  ? "bg-teal-500/20 text-teal-300 border border-teal-400/35"
                  : "bg-white/5 text-slate-400 hover:bg-white/15"
              }`}
              title="Reproduzir próxima aula automaticamente"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Auto</span>
            </button>
          )}

          {/* Checkpoints Toggle (hidden automatically if episode has 0 checkpoints) */}
          <CheckpointToggleButton
            enabled={checkpointsEnabled}
            count={checkpoints.length}
            onToggle={onToggleCheckpoints}
          />

          {/* Fullscreen Button */}
          <button
            type="button"
            data-fullscreen-toggle
            onClick={() => {
              onToggleFullscreen();
              onUserInteraction();
            }}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            title={isFullscreen ? "Sair da tela cheia (F)" : "Tela cheia (F)"}
            aria-label={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
