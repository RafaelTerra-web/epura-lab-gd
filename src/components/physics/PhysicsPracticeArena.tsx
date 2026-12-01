"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PhysicsLabState } from "@/lib/physics-math";
import {
  PHYSICS_EXERCISES,
  type PhysicsExerciseTrack,
} from "@/lib/physics-exercises";
import type { ActiveExerciseContext } from "@/lib/tutor-types";
import { sfx } from "@/lib/sfx";
import {
  Award,
  CheckCircle2,
  Flame,
  FlaskConical,
  Lightbulb,
  XCircle,
} from "lucide-react";

export type { PhysicsExerciseTrack };

const TRACKS: Array<{ id: PhysicsExerciseTrack; label: string; sub: string }> = [
  { id: "fis_cinematica", label: "Bolt & Δt → 0", sub: "Velocidade Média vs Instantânea" },
  { id: "fis_derivadas", label: "Derivação Mastigada", sub: "Tombo, Soma, Frações & Raízes" },
  { id: "fis_aceleracao", label: "Aceleração x→v→a", sub: "dv/dt, t¹⁰ & Sinais" },
  { id: "fis_vetores2d", label: "Vetores 2D & Top 10", sub: "Sombras, r⃗, Δr⃗ e v⃗" },
  { id: "fis_p1_simulado", label: "Simulado P1 (UERJ)", sub: "Q01, Q09, Q11 & Q15" },
];

export function PhysicsPracticeArena({
  xp,
  streak,
  onRecordAnswer,
  onOpenInPhysicsLab,
  onExerciseContextChange,
}: {
  xp: number;
  streak: number;
  onRecordAnswer: (topicKey: string, correct: boolean, xpEarned: number) => void;
  onOpenInPhysicsLab: (state: PhysicsLabState) => void;
  onExerciseContextChange?: (ctx: ActiveExerciseContext | null) => void;
}) {
  const [track, setTrack] = useState<PhysicsExerciseTrack>("fis_cinematica");
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const onExCtxRef = useRef(onExerciseContextChange);
  onExCtxRef.current = onExerciseContextChange;

  const list = useMemo(
    () => PHYSICS_EXERCISES.filter((e) => e.track === track),
    [track]
  );
  const exercise = list[qIndex % Math.max(1, list.length)] ?? PHYSICS_EXERCISES[0];
  const answered = selected !== null;
  const isCorrect = selected === exercise.correctIndex;

  useEffect(() => {
    onExCtxRef.current?.({
      source: "fis_practice",
      itemId: exercise.id,
      topicKey: exercise.track,
      prompt: exercise.prompt,
      hint: exercise.hint,
      status: !answered ? "unanswered" : isCorrect ? "correct" : "incorrect",
      studentAttempt: selected !== null ? exercise.options[selected] : undefined,
      expectedSolution: answered ? exercise.explanation : undefined,
    });
    return () => {
      onExCtxRef.current?.(null);
    };
  }, [answered, exercise, isCorrect, selected]);

  const choose = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    const ok = idx === exercise.correctIndex;
    if (ok) sfx.success();
    else sfx.tick();
    onRecordAnswer(exercise.track, ok, ok ? exercise.xp : 5);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TRACKS.map((t) => {
            const active = track === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sfx.click();
                  setTrack(t.id);
                  setQIndex(0);
                  setSelected(null);
                  setShowHint(false);
                }}
                className={`px-3 py-2 rounded-xl border text-left transition ${
                  active
                    ? "bg-orange-600 text-white border-orange-500 shadow-sm"
                    : "bg-paper-50 dark:bg-blueprint-900 text-ink-700 dark:text-slate-300 border-paper-300 dark:border-blueprint-700"
                }`}
              >
                <div className="text-xs font-extrabold">{t.label}</div>
                <div className="text-[10px] opacity-80">{t.sub}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/60 dark:border-amber-800 text-bisector dark:text-amber-300 font-mono text-xs font-extrabold">
            <Award className="w-3.5 h-3.5" /> {xp} XP
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-100/80 dark:bg-orange-950/40 border border-orange-300/60 dark:border-orange-800 text-orange-700 dark:text-orange-300 font-mono text-xs font-extrabold">
            <Flame className="w-3.5 h-3.5" /> {streak}
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-5 sm:p-6 shadow-draft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-700 dark:text-orange-300 font-mono text-[11px] font-extrabold">
            {exercise.badge} · Questão {(qIndex % list.length) + 1}/{list.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold"
            >
              <Lightbulb className="w-3.5 h-3.5" /> Dica
            </button>
            {exercise.labState && (
              <button
                type="button"
                onClick={() => onOpenInPhysicsLab(exercise.labState!)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-700 dark:text-orange-300 text-xs font-bold"
              >
                <FlaskConical className="w-3.5 h-3.5" /> Testar no Lab
              </button>
            )}
          </div>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-ink-900 dark:text-white leading-snug">
          {exercise.prompt}
        </h3>

        {showHint && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700 text-xs text-ink-700 dark:text-amber-100">
            <Lightbulb className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5 text-amber-500" />
            <strong>Dica:</strong> {exercise.hint}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5">
          {exercise.options.map((opt, idx) => {
            const picked = selected === idx;
            const correct = idx === exercise.correctIndex;
            let cls =
              "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 hover:border-orange-500 text-ink-800 dark:text-slate-100";
            if (answered) {
              if (correct) {
                cls = "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200";
              } else if (picked && !correct) {
                cls = "bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-200";
              }
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => choose(idx)}
                className={`text-left p-3.5 rounded-2xl border text-xs sm:text-sm font-semibold transition flex items-start gap-2.5 ${cls}`}
              >
                <span className="font-mono text-xs font-extrabold opacity-65 mt-0.5">
                  {String.fromCharCode(65 + idx)})
                </span>
                <span className="flex-1">{opt}</span>
                {answered && correct && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                {answered && picked && !correct && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="p-4 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 space-y-2 animate-fade-up">
            <div className={`text-xs font-extrabold ${isCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
              {isCorrect ? `Mandou bem! (+${exercise.xp} XP)` : "Confira a explicação passo a passo:"}
            </div>
            <p className="text-xs sm:text-sm text-ink-700 dark:text-slate-200 leading-relaxed">
              {exercise.explanation}
            </p>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setSelected(null);
                setShowHint(false);
                setQIndex((prev) => (prev + 1) % list.length);
              }}
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold"
            >
              Próxima Questão →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
