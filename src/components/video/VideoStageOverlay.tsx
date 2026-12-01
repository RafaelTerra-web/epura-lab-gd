"use client";

import { useRef } from "react";
import React from "react";
import {
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Smartphone,
  X,
} from "lucide-react";
import type { SeekFeedbackState } from "./useVideoControlsFSM";

interface VideoStageOverlayProps {
  isPlaying: boolean;
  controlsVisible: boolean;
  isFullscreen: boolean;
  idleCursor: boolean;
  checkpointActive: boolean;
  upNextVisible: boolean;
  upNextProgress: number;
  nextEpisodeTitle?: string;
  nextEpisodeNumber?: string;
  accentColor?: string;
  seekFeedback: SeekFeedbackState | null;
  showRotateHint: boolean;
  onDismissRotateHint: () => void;
  onTogglePlay: () => void;
  onStagePointerMove: (e: React.PointerEvent) => void;
  onStagePointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  onPlayNextEpisode?: () => void;
  onCancelUpNext?: () => void;
  onAskProfessor?: () => void;
}

export function VideoStageOverlay({
  isPlaying,
  controlsVisible,
  isFullscreen,
  idleCursor,
  checkpointActive,
  upNextVisible,
  upNextProgress,
  nextEpisodeTitle,
  nextEpisodeNumber,
  accentColor = "#38BDF8",
  seekFeedback,
  showRotateHint,
  onDismissRotateHint,
  onTogglePlay,
  onStagePointerMove,
  onStagePointerUp,
  onPlayNextEpisode,
  onCancelUpNext,
  onAskProfessor,
}: VideoStageOverlayProps) {
  const pressedCenter = useRef(false);
  if (checkpointActive) return null;

  const showCenterButton = controlsVisible || !isPlaying;

  return (
    <>
      {/* Main Gesture Hit Surface */}
      {!upNextVisible && (
        <div
          data-stage-gesture-layer
          onPointerDownCapture={() => { pressedCenter.current = false; }}
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (event.pointerType !== "mouse" && !target.closest("button, input, a")) {
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          }}
          onPointerMove={onStagePointerMove}
          onPointerUp={onStagePointerUp}
          className={`absolute inset-0 z-10 ${
            idleCursor ? "cursor-none" : "cursor-pointer"
          }`}
        >
          {/* Subtle top-right "Perguntar ao Professor" quick copilot button when controls visible */}
          {controlsVisible && onAskProfessor && (
            <button
              type="button"
              data-stage-ask-professor
              data-no-stage-tap
              onClick={(e) => {
                e.stopPropagation();
                onAskProfessor();
              }}
              className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-sky-400/40 text-sky-200 text-[11px] font-bold backdrop-blur-sm shadow-lg transition"
              title="Perguntar ao Professor IA sobre esta parte da aula"
            >
              <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Perguntar ao Professor</span>
            </button>
          )}

          {/* Center Play / Pause Button (2nd tap target on mobile!) */}
          <div
            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-150 ${
              showCenterButton
                ? "opacity-100 pointer-events-none"
                : "opacity-0 pointer-events-none"
            }`}
          >
            <button
              type="button"
              data-center-play-btn
              data-no-stage-tap
              disabled={!showCenterButton}
              aria-label={isPlaying ? "Pausar videoaula" : "Reproduzir videoaula"}
              onPointerDown={() => { pressedCenter.current = true; }}
              onPointerCancel={() => { pressedCenter.current = false; }}
              onClick={(e) => {
                e.stopPropagation();
                const startedOnButton = pressedCenter.current;
                pressedCenter.current = false;
                // A surface tap can reveal this button before mobile dispatches its click.
                if (e.detail > 0 && !startedOnButton) return;
                onTogglePlay();
              }}
              style={{
                backgroundColor: isPlaying
                  ? "rgba(8, 15, 30, 0.72)"
                  : accentColor,
              }}
              className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-2xl border border-white/25 backdrop-blur-sm transition-transform active:scale-95 ${
                showCenterButton ? "pointer-events-auto" : "pointer-events-none"
              } ${isPlaying ? "text-white" : "text-slate-950"}`}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
              ) : (
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
              )}
            </button>
          </div>

          {/* Double-Tap Seek Feedback Left (-10s) / Right (+10s) */}
          {seekFeedback && (
            <div
              key={seekFeedback.seq}
              data-seek-feedback={seekFeedback.side}
              className={`pointer-events-none absolute inset-y-0 ${
                seekFeedback.side === "left"
                  ? "left-0 w-[40%] rounded-r-full"
                  : "right-0 w-[40%] rounded-l-full"
              } bg-white/10 backdrop-blur-[2px] flex items-center justify-center animate-fade-up`}
            >
              <div className="flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-white/20 text-white shadow-xl">
                {seekFeedback.side === "left" ? (
                  <RotateCcw className="w-5 h-5 text-sky-300" />
                ) : (
                  <RotateCw className="w-5 h-5 text-sky-300" />
                )}
                <span className="font-mono text-xs sm:text-sm font-extrabold">
                  {seekFeedback.deltaSec > 0
                    ? `+${seekFeedback.deltaSec}s`
                    : `${seekFeedback.deltaSec}s`}
                </span>
              </div>
            </div>
          )}

          {/* iOS Safari Portrait Rotate-to-Landscape Hint */}
          {isFullscreen && showRotateHint && (
            <div
              data-rotate-hint
              data-no-stage-tap
              className="absolute top-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/90 border border-sky-400/40 text-xs font-bold text-sky-100 shadow-lg"
            >
              <Smartphone className="w-3.5 h-3.5 rotate-90 text-sky-300" />
              <span>Gire o aparelho para paisagem</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDismissRotateHint();
                }}
                aria-label="Dispensar aviso"
                className="p-0.5 rounded-full hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Up-Next 6s Auto-Advance Overlay */}
      {upNextVisible && nextEpisodeTitle && onPlayNextEpisode && onCancelUpNext && (
        <div
          data-up-next-overlay
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-up"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/20 bg-slate-900/95 p-4 sm:p-5 shadow-2xl space-y-3 text-white">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <SkipForward className="w-3.5 h-3.5" />
                PRÓXIMA AULA EM {Math.max(1, Math.ceil((1 - upNextProgress) * 6))}S
              </span>
              {nextEpisodeNumber && (
                <span className="text-sky-300">{nextEpisodeNumber}</span>
              )}
            </div>
            <h4 className="font-display text-base sm:text-lg font-bold leading-snug">
              {nextEpisodeTitle}
            </h4>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onPlayNextEpisode}
                className="relative flex-1 overflow-hidden rounded-xl bg-slate-700 hover:bg-slate-600 text-white py-2.5 px-4 text-xs font-extrabold transition"
              >
                <span
                  className="absolute inset-y-0 left-0 bg-sky-500/80 transition-none"
                  style={{ width: `${Math.round(upNextProgress * 100)}%` }}
                />
                <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Assistir agora
                </span>
              </button>
              <button
                type="button"
                onClick={onCancelUpNext}
                className="px-3.5 py-2.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/15 text-xs font-bold text-slate-200 transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
