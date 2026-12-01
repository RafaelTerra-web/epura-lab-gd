"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PHYSICS_EXAM_QUESTIONS,
  PHYSICS_P1_BLOCKS,
  PHYSICS_P2_BLOCKS,
  PhysicsExamListId,
} from "@/lib/physics-exam-lists";
import { PhysicsLabState } from "@/lib/physics-math";
import type { ActiveExerciseContext } from "@/lib/tutor-types";
import { PhysicsExamDiagram } from "./PhysicsExamDiagrams";
import { sfx } from "@/lib/sfx";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Filter,
  FlaskConical,
  Sparkles,
} from "lucide-react";

interface PhysicsExamListsViewProps {
  checklist: Record<string, boolean>;
  onToggleQuestion: (qId: string) => void;
  onOpenInPhysicsLab: (state: PhysicsLabState) => void;
  onExerciseContextChange?: (ctx: ActiveExerciseContext | null) => void;
}

export function PhysicsExamListsView({
  checklist,
  onToggleQuestion,
  onOpenInPhysicsLab,
  onExerciseContextChange,
}: PhysicsExamListsViewProps) {
  const [listId, setListId] = useState<PhysicsExamListId>("p1");
  const [blockFilter, setBlockFilter] = useState<string>("all");
  const [onlyClassContent, setOnlyClassContent] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({
    "p1-q11": true,
  });
  const onExCtxRef = useRef(onExerciseContextChange);
  onExCtxRef.current = onExerciseContextChange;

  useEffect(() => {
    return () => {
      onExCtxRef.current?.(null);
    };
  }, []);

  const blocks = listId === "p1" ? PHYSICS_P1_BLOCKS : PHYSICS_P2_BLOCKS;

  const listQuestions = useMemo(
    () => PHYSICS_EXAM_QUESTIONS.filter((q) => q.listId === listId),
    [listId]
  );

  const filteredQuestions = useMemo(() => {
    return listQuestions.filter((q) => {
      if (blockFilter !== "all" && q.blockId !== blockFilter) return false;
      if (onlyClassContent && !q.coveredInClass) return false;
      if (onlyPending && checklist[q.id]) return false;
      return true;
    });
  }, [blockFilter, checklist, listQuestions, onlyClassContent, onlyPending]);

  const totalDone = PHYSICS_EXAM_QUESTIONS.filter((q) => checklist[q.id]).length;
  const listDone = listQuestions.filter((q) => checklist[q.id]).length;

  return (
    <div className="space-y-4">
      {/* Header Banner + P1/P2 Switcher */}
      <div className="relative overflow-hidden rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/illustrations/physics/projectile-parabola.webp"
          alt=""
          draggable={false}
          className="hidden sm:block absolute right-0 top-0 h-full w-1/2 object-cover opacity-15 dark:opacity-25 pointer-events-none [mask-image:linear-gradient(to_left,black,transparent)]"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 font-mono text-[10.5px] font-extrabold">
              <Sparkles className="w-3 h-3" /> PROVAS ANTIGAS / LISTAS DE OUTRA TURMA (UERJ)
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white mt-1">
              Listas P1 &amp; P2 Resolvidas Passo a Passo (33 Questões)
            </h2>
            <p className="text-xs text-ink-600 dark:text-slate-300 mt-0.5">
              Todas as 18 questões da Lista P1 e 15 da Lista P2 com diagramas, gabarito completo e filtro para focar no conteúdo já visto até a Aula 3!
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-2 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 text-right">
              <div className="font-mono text-xs font-extrabold text-orange-600 dark:text-orange-300">
                {totalDone}/{PHYSICS_EXAM_QUESTIONS.length} dominadas
              </div>
              <div className="text-[10px] text-ink-500 dark:text-slate-400">
                Nesta lista: {listDone}/{listQuestions.length}
              </div>
            </div>
          </div>
        </div>

        {/* P1 vs P2 Selector + Quick Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="inline-flex p-1 rounded-2xl bg-paper-200/80 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 gap-1">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setListId("p1");
                setBlockFilter("all");
              }}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                listId === "p1"
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-ink-700 dark:text-slate-300 hover:text-ink-900 dark:hover:text-white"
              }`}
            >
              Lista da P1 (18 Q)
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setListId("p2");
                setBlockFilter("all");
              }}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                listId === "p2"
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-ink-700 dark:text-slate-300 hover:text-ink-900 dark:hover:text-white"
              }`}
            >
              Lista da P2 (15 Q)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setOnlyClassContent((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                onlyClassContent
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-200"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Só conteúdo já visto (Aula 3)
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setOnlyPending((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                onlyPending
                  ? "bg-ink-900 text-paper-50 dark:bg-sky-500 dark:text-blueprint-950 border-transparent"
                  : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-200"
              }`}
            >
              Só pendentes
            </button>
          </div>
        </div>

        {/* Block Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          {blocks.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                sfx.click();
                setBlockFilter(b.id);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                blockFilter === b.id
                  ? "bg-ink-900 text-paper-50 dark:bg-orange-500 dark:text-blueprint-950 border-transparent"
                  : "bg-paper-100/80 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-800 text-ink-600 dark:text-slate-300 hover:border-orange-400"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Question Cards */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-8 text-center space-y-3">
          <p className="text-sm text-ink-500 dark:text-slate-400">
            Nenhuma questão encontrada com os filtros atuais.
          </p>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setOnlyClassContent(false);
              setOnlyPending(false);
              setBlockFilter("all");
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold transition"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredQuestions.map((q) => {
            const done = Boolean(checklist[q.id]);
            const expanded = Boolean(openSolutions[q.id]);
            return (
              <article
                key={q.id}
                data-physics-exam-card={q.id}
                className={`rounded-3xl border p-4 sm:p-5 shadow-draft transition ${
                  q.coveredInClass
                    ? "border-orange-400/60 dark:border-orange-500/45 bg-paper-50 dark:bg-blueprint-900"
                    : "border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900"
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4 items-start">
                  {/* Left: Statement + Actions */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-700 dark:text-orange-300 font-mono text-[11px] font-extrabold">
                          {q.number}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-paper-200/80 dark:bg-blueprint-800 text-ink-700 dark:text-slate-300 text-[10.5px] font-bold">
                          {q.blockLabel}
                        </span>
                        {q.coveredInClass && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-extrabold">
                            ★ {q.priorityTag}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onToggleQuestion(q.id);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                          done
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-200 hover:border-emerald-500"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {done ? "Dominada ✓" : "Marcar dominada"}
                      </button>
                    </div>

                    <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white leading-snug">
                      {q.title}
                    </h3>

                    <div className="space-y-1 text-xs sm:text-sm text-ink-700 dark:text-slate-200 leading-relaxed bg-paper-100/80 dark:bg-blueprint-950/70 p-3 rounded-2xl border border-paper-200 dark:border-blueprint-800">
                      {q.statement.map((line, idx) => (
                        <p key={idx} className={idx === 0 ? "font-semibold" : "pl-2"}>
                          {line}
                        </p>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          const nextOpen = !expanded;
                          setOpenSolutions((prev) => ({
                            ...prev,
                            [q.id]: nextOpen,
                          }));
                          if (nextOpen) {
                            onExCtxRef.current?.({
                              source: "fis_exam_list",
                              itemId: q.id,
                              topicKey: q.blockId,
                              prompt: `${q.number} — ${q.title}: ${q.statement.join(" ")}`,
                              status: "viewing_solution",
                              expectedSolution: q.finalAnswers.join(" · "),
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-blueprint-950 text-xs font-extrabold transition"
                      >
                        {expanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" /> Ocultar Resolução
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" /> Ver Resolução Passo a Passo ({q.steps.length})
                          </>
                        )}
                      </button>

                      {q.labState && (
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onOpenInPhysicsLab(q.labState!);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold transition"
                        >
                          <FlaskConical className="w-3.5 h-3.5" /> Testar no Lab 2D
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right: Diagram Preview */}
                  <div className="space-y-2">
                    <PhysicsExamDiagram kind={q.diagram} />
                    <div className="p-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                      <strong>Dica de Prova:</strong> {q.studyTip}
                    </div>
                  </div>
                </div>

                {/* Expandable Full Solution + Gabarito */}
                {expanded && (
                  <div className="mt-4 pt-4 border-t border-paper-200 dark:border-blueprint-800 space-y-3 animate-fade-up">
                    <div className="space-y-2">
                      {q.steps.map((st, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-2xl bg-paper-100/90 dark:bg-blueprint-950 border border-paper-300/70 dark:border-blueprint-800 space-y-1"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-700 dark:text-orange-300 font-mono text-[11px] font-extrabold">
                              {st.item}
                            </span>
                            <span className="font-mono text-xs sm:text-sm font-extrabold text-ink-900 dark:text-sky-300">
                              {st.formula}
                            </span>
                          </div>
                          <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
                            {st.explanation}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-500/40 space-y-1">
                      <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                        <ClipboardCheck className="w-3.5 h-3.5" /> Gabarito Final · {q.number}
                      </div>
                      <ul className="space-y-1 font-mono text-xs text-emerald-950 dark:text-emerald-100">
                        {q.finalAnswers.map((ans, idx) => (
                          <li key={idx}>• {ans}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
