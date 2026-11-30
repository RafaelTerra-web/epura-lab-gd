"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LessonCheckpoint } from "@/lib/video-checkpoints";
import { sfx } from "@/lib/sfx";
import {
  CheckCircle2,
  Clock,
  FastForward,
  Play,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";

interface InteractivePauseCardProps {
  checkpoint: LessonCheckpoint;
  accentColor?: string;
  onAnswer: (checkpoint: LessonCheckpoint, isCorrect: boolean, xpEarned: number) => void;
  onResume: () => void;
  onSkip?: () => void;
}

/**
 * Floating mid-lesson interactive challenge card inspired by Stitch Screen 3:
 * - Pauses the lesson automatically at key professor questions
 * - Depleting countdown bar (default 6.0s) using smooth requestAnimationFrame
 * - Immediate feedback + explanation + auto-resume or instant manual continue
 */
export function InteractivePauseCard({
  checkpoint,
  accentColor = "#38BDF8",
  onAnswer,
  onResume,
  onSkip,
}: InteractivePauseCardProps) {
  const totalSec = checkpoint.countdownSec ?? 6;
  const totalMs = totalSec * 1000;
  const [remainingMs, setRemainingMs] = useState(totalMs);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  const onAnswerRef = useRef(onAnswer);
  const onResumeRef = useRef(onResume);
  onAnswerRef.current = onAnswer;
  onResumeRef.current = onResume;

  const resolved = selectedId !== null || timedOut;
  const selectedOpt = checkpoint.options.find((o) => o.id === selectedId);
  const isCorrect = Boolean(selectedOpt?.correct);

  // Countdown loop while awaiting student response
  useEffect(() => {
    setRemainingMs(totalMs);
    setSelectedId(null);
    setTimedOut(false);
  }, [checkpoint.id, totalMs]);

  useEffect(() => {
    if (resolved) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const left = Math.max(0, totalMs - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        setTimedOut(true);
        sfx.click();
        onAnswerRef.current(checkpoint, false, 0);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [checkpoint, resolved, totalMs]);

  // Smooth auto-resume shortly after answering or timing out
  const [resumePct, setResumePct] = useState(0);
  useEffect(() => {
    if (!resolved) {
      setResumePct(0);
      return;
    }
    const resumeDelayMs = timedOut ? 2200 : 1850;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / resumeDelayMs);
      setResumePct(p * 100);
      if (p >= 1) {
        onResumeRef.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [resolved, timedOut]);

  const handleChoose = (optionId: string) => {
    if (resolved) return;
    setSelectedId(optionId);
    const chosen = checkpoint.options.find((o) => o.id === optionId);
    const ok = Boolean(chosen?.correct);
    const xp = ok ? checkpoint.xpReward ?? 15 : 0;
    if (ok) {
      sfx.success();
    } else {
      sfx.tick();
    }
    onAnswerRef.current(checkpoint, ok, xp);
  };

  const handleSkip = () => {
    sfx.click();
    if (onSkip) onSkip();
    else onResumeRef.current();
  };

  const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const urgent = ratio < 0.34;
  const barGradient = urgent
    ? "linear-gradient(90deg, #FB7185, #F59E0B)"
    : `linear-gradient(90deg, ${accentColor}, #F59E0B)`;

  return (
    <div
      data-interactive-pause-card
      data-checkpoint-id={checkpoint.id}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute inset-0 z-20 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/70 backdrop-blur-md animate-fade-up"
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-sky-400/25 bg-[#081224]/95 text-slate-100 shadow-[0_24px_64px_rgba(2,6,23,0.85),0_0_0_1px_rgba(56,189,248,0.12)] overflow-hidden">
        {/* Corner drafting ticks (+) */}
        <span className="pointer-events-none absolute top-1.5 left-2 font-mono text-[10px] text-sky-400/40 select-none">
          +
        </span>
        <span className="pointer-events-none absolute bottom-1.5 right-2 font-mono text-[10px] text-sky-400/40 select-none">
          +
        </span>

        {/* 6-second Depleting Progress Bar ("barrinha caindo") */}
        <div className="h-2 w-full bg-slate-800/90 overflow-hidden">
          <div
            data-countdown-bar
            className="h-full origin-left transition-[background] duration-200"
            style={{
              width: resolved ? `${100 - resumePct}%` : `${ratio * 100}%`,
              background: resolved
                ? isCorrect
                  ? "linear-gradient(90deg, #10B981, #2DD4BF)"
                  : "linear-gradient(90deg, #F59E0B, #38BDF8)"
                : barGradient,
            }}
          />
        </div>

        <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-3.5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] sm:text-[11px] font-mono font-extrabold tracking-wide uppercase">
              <Sparkles className="w-3 h-3" />
              {checkpoint.professorCue || "Pausa Inteligente · Pergunta do Professor"}
            </div>

            <div className="flex items-center gap-2">
              {!resolved ? (
                <span
                  data-countdown-seconds
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border ${
                    urgent
                      ? "bg-rose-500/20 border-rose-400/50 text-rose-200 animate-pulse"
                      : "bg-sky-500/15 border-sky-400/35 text-sky-200"
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {secondsLeft}s
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold border ${
                    isCorrect
                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                      : "bg-amber-500/20 border-amber-400/40 text-amber-300"
                  }`}
                >
                  {isCorrect ? `+${checkpoint.xpReward ?? 15} XP` : "Revisão rápida"}
                </span>
              )}

              <button
                type="button"
                data-pause-card-skip
                onClick={handleSkip}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-700/80 bg-slate-900/70 hover:bg-slate-800 text-slate-300 hover:text-white text-[10px] sm:text-[11px] font-bold transition"
                title="Pular pergunta e continuar aula"
              >
                <FastForward className="w-3 h-3" />
                Pular
              </button>
            </div>
          </div>

          {/* Prompt */}
          <div className="font-display text-sm sm:text-lg font-bold text-white leading-snug">
            {checkpoint.prompt}
          </div>

          {/* Choice Buttons */}
          <div className="grid grid-cols-1 gap-1.5 sm:gap-2">
            {checkpoint.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const chosen = selectedId === opt.id;
              const right = Boolean(opt.correct);

              let btnClass =
                "border-slate-700/80 bg-slate-900/80 hover:bg-slate-800/90 hover:border-sky-400/50 text-slate-100";
              if (resolved) {
                if (right) {
                  btnClass =
                    "border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.2)]";
                } else if (chosen && !right) {
                  btnClass = "border-rose-400 bg-rose-500/20 text-rose-100";
                } else {
                  btnClass = "border-slate-800 bg-slate-950/50 text-slate-400 opacity-75";
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={resolved}
                  data-pause-option={opt.id}
                  data-pause-option-correct={opt.correct ? "true" : "false"}
                  onClick={() => handleChoose(opt.id)}
                  className={`w-full text-left px-3 py-2 sm:py-2.5 rounded-xl border transition flex items-center justify-between gap-2.5 text-xs sm:text-sm font-semibold ${btnClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-[11px] font-extrabold text-sky-300 shrink-0">
                      {letter}
                    </span>
                    <span className="leading-snug">{opt.label}</span>
                  </div>
                  {resolved && right && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {resolved && chosen && !right && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback + Resume footer */}
          {resolved ? (
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-[11px] sm:text-xs text-slate-200 leading-relaxed min-w-0">
                <span className="font-extrabold text-sky-300 mr-1">
                  {timedOut
                    ? "Tempo esgotado — resposta:"
                    : isCorrect
                      ? "Na mosca!"
                      : "Atenção ao conceito:"}
                </span>
                {checkpoint.explanation}
              </div>
              <button
                type="button"
                data-pause-card-continue
                onClick={onResume}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Continuar aula
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400 pt-0.5">
              <span>Escolha antes que a barrinha zere · +{checkpoint.xpReward ?? 15} XP</span>
              <button
                type="button"
                onClick={handleSkip}
                className="text-slate-400 hover:text-white inline-flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Fechar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
