"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ControlsState = "hidden" | "visible_auto" | "visible_pinned";

export interface SeekFeedbackState {
  side: "left" | "right";
  deltaSec: number;
  seq: number;
}

interface UseVideoControlsFSMParams {
  isPlaying: boolean;
  isFullscreen: boolean;
  isScrubbing: boolean;
  menuOpen: boolean;
  checkpointActive: boolean;
  upNextVisible: boolean;
  onTogglePlay: () => void;
  onSeekRelative: (deltaSec: number) => void;
  onToggleFullscreen?: () => void;
}

const AUTO_HIDE_MS = 2800;
const DOUBLE_TAP_WINDOW_MS = 250;
const SEEK_FEEDBACK_MS = 750;

export function useVideoControlsFSM({
  isPlaying,
  isFullscreen,
  isScrubbing,
  menuOpen,
  checkpointActive,
  upNextVisible,
  onTogglePlay,
  onSeekRelative,
  onToggleFullscreen,
}: UseVideoControlsFSMParams) {
  const [controlsState, setControlsState] = useState<ControlsState>("visible_pinned");
  const [seekFeedback, setSeekFeedback] = useState<SeekFeedbackState | null>(null);
  const [hoveringControls, setHoveringControls] = useState(false);

  const hideTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; zone: "left" | "center" | "right" } | null>(
    null
  );
  const accumSeekRef = useRef<{ side: "left" | "right"; total: number } | null>(null);
  const seqRef = useRef(0);

  const pinned =
    !checkpointActive &&
    (!isPlaying ||
      isScrubbing ||
      menuOpen ||
      upNextVisible ||
      hoveringControls);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setControlsState("hidden");
    }, AUTO_HIDE_MS);
  }, [clearHideTimer]);

  const revealControls = useCallback(
    (forcePin = false) => {
      if (checkpointActive) {
        clearHideTimer();
        setControlsState("hidden");
        return;
      }
      if (pinned || forcePin) {
        clearHideTimer();
        setControlsState("visible_pinned");
      } else {
        setControlsState("visible_auto");
        scheduleAutoHide();
      }
    },
    [checkpointActive, clearHideTimer, pinned, scheduleAutoHide]
  );

  const hideControls = useCallback(() => {
    if (pinned) return;
    clearHideTimer();
    setControlsState("hidden");
  }, [clearHideTimer, pinned]);

  // Synchronize state when checkpoint / pinned / playing changes
  useEffect(() => {
    if (checkpointActive) {
      clearHideTimer();
      setControlsState("hidden");
      return clearHideTimer;
    }
    if (pinned) {
      clearHideTimer();
      setControlsState("visible_pinned");
    } else {
      setControlsState("visible_auto");
      scheduleAutoHide();
    }
    return clearHideTimer;
  }, [checkpointActive, pinned, clearHideTimer, scheduleAutoHide]);

  // Reset hover lock when fullscreen state changes
  useEffect(() => {
    setHoveringControls(false);
  }, [isFullscreen]);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (singleTapTimerRef.current !== null) window.clearTimeout(singleTapTimerRef.current);
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const triggerSeekFeedback = useCallback(
    (side: "left" | "right", stepSec: number) => {
      const prev = accumSeekRef.current;
      const nextTotal =
        prev && prev.side === side ? prev.total + stepSec : stepSec;
      accumSeekRef.current = { side, total: nextTotal };
      seqRef.current += 1;
      setSeekFeedback({ side, deltaSec: nextTotal, seq: seqRef.current });

      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        accumSeekRef.current = null;
        setSeekFeedback(null);
      }, SEEK_FEEDBACK_MS);
    },
    []
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") {
        revealControls(false);
      }
    },
    [revealControls]
  );

  /**
   * Unified YouTube-grade gesture handler for the 16:9 stage surface:
   * - Touch / coarse pointer:
   *   1) Double-tap left (<35%) -> -10s (accumulates rapid taps)
   *   2) Double-tap right (>65%) -> +10s (accumulates rapid taps)
   *   3) Single tap while controls hidden -> reveals controls ONLY (NEVER pauses!)
   *   4) Single tap while controls visible -> hides controls (user taps center Play/Pause button to pause/resume)
   * - Desktop mouse:
   *   1) Single click -> toggles play/pause (after short dblclick window)
   *   2) Double-click center -> toggles fullscreen; side double-click -> ±10s
   */
  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (checkpointActive || upNextVisible) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;

      // Ignore clicks originating from interactive child buttons/inputs
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, input, a, [data-no-stage-tap]")) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
      const zone: "left" | "center" | "right" =
        relX < 0.35 ? "left" : relX > 0.65 ? "right" : "center";

      const isTouch =
        e.pointerType === "touch" ||
        e.pointerType === "pen" ||
        (typeof window !== "undefined" &&
          window.matchMedia("(pointer: coarse)").matches);

      const now = performance.now();
      const prev = lastTapRef.current;

      // Check for double-tap in the same zone
      if (prev && prev.zone === zone && now - prev.time <= DOUBLE_TAP_WINDOW_MS) {
        if (singleTapTimerRef.current !== null) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = { time: now, zone };

        if (zone === "left") {
          onSeekRelative(-10);
          triggerSeekFeedback("left", -10);
          return;
        }
        if (zone === "right") {
          onSeekRelative(10);
          triggerSeekFeedback("right", 10);
          return;
        }
        // Center double-click on desktop toggles fullscreen
        if (!isTouch && onToggleFullscreen) {
          onToggleFullscreen();
          return;
        }
      }

      lastTapRef.current = { time: now, zone };

      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }

      // On touch when controls are hidden: reveal IMMEDIATELY on center, or after brief
      // double-tap window on sides so double-tap ±10s doesn't flash controls unnecessarily
      if (isTouch) {
        if (controlsState === "hidden") {
          if (zone === "center") {
            revealControls(false);
          } else {
            singleTapTimerRef.current = window.setTimeout(() => {
              singleTapTimerRef.current = null;
              revealControls(false);
            }, DOUBLE_TAP_WINDOW_MS);
          }
          return;
        }

        // Controls are already visible on touch: tapping outside buttons hides them (if playing)
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;
          if (!pinned) {
            hideControls();
          }
        }, DOUBLE_TAP_WINDOW_MS);
        return;
      }

      // Desktop mouse: toggle play/pause cleanly
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        onTogglePlay();
        revealControls(false);
      }, DOUBLE_TAP_WINDOW_MS);
    },
    [
      checkpointActive,
      controlsState,
      hideControls,
      onSeekRelative,
      onToggleFullscreen,
      onTogglePlay,
      pinned,
      revealControls,
      triggerSeekFeedback,
      upNextVisible,
    ]
  );

  const controlsVisible = !checkpointActive && controlsState !== "hidden";
  const idleCursor = isFullscreen && isPlaying && !controlsVisible && !checkpointActive;

  return {
    controlsState,
    controlsVisible,
    idleCursor,
    seekFeedback,
    revealControls,
    hideControls,
    setHoveringControls,
    handleStagePointerMove,
    handleStagePointerUp,
    triggerSeekFeedback,
  };
}
