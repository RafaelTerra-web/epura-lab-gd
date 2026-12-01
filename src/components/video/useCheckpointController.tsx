"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getEpisodeCheckpoints,
  type LessonCheckpoint,
  resolveCheckpointTimeSec,
} from "@/lib/video-checkpoints";
import type { CompletedCheckpointEntry } from "@/lib/storage";
import { Sparkles } from "lucide-react";

export interface ResolvedLessonCheckpoint extends LessonCheckpoint {
  triggerTimeSec: number;
}

interface UseCheckpointControllerParams {
  episodeId: string;
  scenes: Array<{ id: string; startSec: number; endSec: number }>;
  currentTime: number;
  isPlaying: boolean;
  pausePlayback: () => void;
  resumePlayback: () => void;
  initialEnabled?: boolean;
  onToggleEnabled?: (enabled: boolean) => void;
  completedCheckpoints?: Record<string, CompletedCheckpointEntry>;
  onCheckpointAnswer?: (cp: LessonCheckpoint, isCorrect: boolean, xpEarned: number) => void;
}

export function useCheckpointController({
  episodeId,
  scenes,
  currentTime,
  isPlaying,
  pausePlayback,
  resumePlayback,
  initialEnabled = true,
  onToggleEnabled,
  completedCheckpoints,
  onCheckpointAnswer,
}: UseCheckpointControllerParams) {
  const [checkpointsEnabled, setCheckpointsEnabledState] = useState(initialEnabled);
  const [activeCheckpoint, setActiveCheckpoint] = useState<ResolvedLessonCheckpoint | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);

  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const rewardedIdsRef = useRef<Set<string>>(new Set());
  const prevTimeRef = useRef<number>(currentTime);

  const pauseRef = useRef(pausePlayback);
  const resumeRef = useRef(resumePlayback);
  const onAnswerRef = useRef(onCheckpointAnswer);
  pauseRef.current = pausePlayback;
  resumeRef.current = resumePlayback;
  onAnswerRef.current = onCheckpointAnswer;

  useEffect(() => {
    setCheckpointsEnabledState(initialEnabled);
  }, [initialEnabled]);

  // Seed already-rewarded checkpoint IDs from persisted UserProgress so XP can NEVER duplicate!
  useEffect(() => {
    if (!completedCheckpoints) return;
    for (const [id, entry] of Object.entries(completedCheckpoints)) {
      if (entry?.xpAwarded) {
        rewardedIdsRef.current.add(id);
      }
    }
  }, [completedCheckpoints]);

  const setCheckpointsEnabled = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setCheckpointsEnabledState((prev) => {
        const val = typeof next === "function" ? next(prev) : next;
        onToggleEnabled?.(val);
        return val;
      });
    },
    [onToggleEnabled]
  );

  const resolvedCheckpoints: ResolvedLessonCheckpoint[] = useMemo(() => {
    return getEpisodeCheckpoints(episodeId)
      .map((cp) => ({
        ...cp,
        triggerTimeSec: resolveCheckpointTimeSec(cp, scenes),
      }))
      .sort((a, b) => a.triggerTimeSec - b.triggerTimeSec);
  }, [episodeId, scenes]);

  // Reset per episode
  useEffect(() => {
    triggeredIdsRef.current.clear();
    setActiveCheckpoint(null);
    prevTimeRef.current = 0;
  }, [episodeId]);

  // Trigger checkpoint right when playback crosses triggerTimeSec
  useEffect(() => {
    const prev = prevTimeRef.current;
    prevTimeRef.current = currentTime;

    if (!isPlaying || !checkpointsEnabled || activeCheckpoint) return;

    for (const cp of resolvedCheckpoints) {
      if (cp.triggerTimeSec <= 0.15) continue;
      if (triggeredIdsRef.current.has(cp.id)) continue;
      if (
        prev <= cp.triggerTimeSec &&
        currentTime >= cp.triggerTimeSec &&
        currentTime - cp.triggerTimeSec <= 1.25
      ) {
        triggeredIdsRef.current.add(cp.id);
        pauseRef.current();
        setActiveCheckpoint(cp);
        break;
      }
    }
  }, [activeCheckpoint, checkpointsEnabled, currentTime, isPlaying, resolvedCheckpoints]);

  const notifySeek = useCallback(
    (targetSec: number) => {
      for (const cp of resolvedCheckpoints) {
        if (cp.triggerTimeSec > targetSec + 0.35) {
          triggeredIdsRef.current.delete(cp.id);
        }
      }
      prevTimeRef.current = targetSec;
      setActiveCheckpoint(null);
    },
    [resolvedCheckpoints]
  );

  const handleAnswer = useCallback(
    (cp: LessonCheckpoint, isCorrect: boolean, xpEarned: number) => {
      const alreadyPersisted = Boolean(completedCheckpoints?.[cp.id]?.xpAwarded);
      const firstReward = !alreadyPersisted && !rewardedIdsRef.current.has(cp.id);
      if (isCorrect && firstReward) {
        rewardedIdsRef.current.add(cp.id);
      }
      setAnsweredCount(rewardedIdsRef.current.size);
      const awarded = isCorrect && firstReward ? xpEarned : 0;
      onAnswerRef.current?.(cp, isCorrect, awarded);
    },
    [completedCheckpoints]
  );

  const handleResume = useCallback(() => {
    setActiveCheckpoint(null);
    resumeRef.current();
  }, []);

  return {
    checkpointsEnabled,
    setCheckpointsEnabled,
    activeCheckpoint,
    resolvedCheckpoints,
    answeredCount,
    notifySeek,
    handleAnswer,
    handleResume,
  };
}

export function CheckpointMarkersOverlay({
  checkpoints,
  effectiveDuration,
}: {
  checkpoints: ResolvedLessonCheckpoint[];
  effectiveDuration: number;
}) {
  if (!checkpoints.length || effectiveDuration <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-x-[0.45rem] top-1/2 -translate-y-1/2 z-10 h-3">
      {checkpoints.map((cp) => {
        const pct = Math.max(1.5, Math.min(98.5, (cp.triggerTimeSec / effectiveDuration) * 100));
        return (
          <span
            key={cp.id}
            data-checkpoint-marker={cp.id}
            style={{ left: `${pct}%` }}
            title={`Pausa Inteligente: ${cp.prompt}`}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 rounded-[2px] bg-amber-400 border border-slate-950 shadow-[0_0_8px_rgba(251,191,36,0.85)]"
          />
        );
      })}
    </div>
  );
}

export function CheckpointToggleButton({
  enabled,
  count,
  onToggle,
}: {
  enabled: boolean;
  count: number;
  onToggle: () => void;
}) {
  if (count <= 0) return null;
  return (
    <button
      type="button"
      data-cards-toggle
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-extrabold transition ${
        enabled
          ? "bg-amber-400/20 text-amber-300 border border-amber-400/35"
          : "bg-white/5 text-slate-400 hover:bg-white/10"
      }`}
      title={
        enabled
          ? `Desativar Cards Inteligentes (${count} nesta aula)`
          : `Ativar Cards Inteligentes (${count} nesta aula)`
      }
    >
      <Sparkles className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Cards:</span>
      <span>{enabled ? "ON" : "OFF"}</span>
    </button>
  );
}
