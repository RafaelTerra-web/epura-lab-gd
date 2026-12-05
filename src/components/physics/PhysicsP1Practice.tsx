"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Lightbulb, RotateCcw, Timer } from "lucide-react";
import { gradeP1Field, type P1Feedback } from "@/lib/physics-p1-grading";
import { formatP1Value, p1VariantKey, type P1Problem } from "@/lib/physics-p1-practice";
import { P1_FAMILIES } from "@/lib/physics-p1-sources";
import { P1_ITEM_REVIEW, type P1Attempt, type PhysicsRoadmapNode } from "@/lib/physics-roadmap";
import type { ActiveExerciseContext } from "@/lib/tutor-types";
import { PhysicsP1Diagram } from "./PhysicsP1Diagram";
import s from "./PhysicsRoadmap.module.css";

export type PracticeMode = "learn" | "guided" | "independent" | "variants" | "exam";

const FEEDBACK: Record<P1Feedback, string> = {
  correct: "Correto", empty: "Em branco", syntax: "Confira o formato da expressão",
  unit: "Confira a unidade", sign: "Confira o sentido positivo",
  derivative: "Confira os coeficientes e expoentes", value: "Confira a equação e a substituição",
};
type Marks = Record<string, P1Feedback>;
const fieldKey = (q: number, item: number, field: number) => `${q}.${item}.${field}`;
const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

export function PhysicsFoundationCheck({ node, onAttempt }: { node: PhysicsRoadmapNode; onAttempt: (attempts: P1Attempt[]) => void }) {
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<P1Feedback | null>(null);
  if (!node.practice) return null;
  const { prompt, field, method } = node.practice;
  return <form className={s.foundation} onSubmit={(event) => {
    event.preventDefault();
    const result = gradeP1Field(field, answer);
    if (result === "empty") return;
    setStatus(result);
    onAttempt([{ node: node.id, variant: 0, correct: result === "correct" ? 1 : 0, total: 1, usedHints: false, at: Date.now() }]);
  }}>
    <h3>Verifique o que aprendeu</h3>
    <p>{prompt}</p>
    <label className={s.answerLabel}>{field.label} {field.unit && `(${field.unit})`}
      <input required value={answer} onChange={(event) => { setAnswer(event.target.value); setStatus(null); }} maxLength={120} autoComplete="off" />
    </label>
    <button className={s.button} type="submit">Conferir</button>
    {status && <p role="status" className={status === "correct" ? s.correct : s.incorrect}>{FEEDBACK[status]}. {method}</p>}
  </form>;
}

export function PhysicsP1Practice({
  active, problems, mode, onAttempt, onNewVersion, onContext, onReview,
}: {
  active: boolean;
  problems: P1Problem[];
  mode: PracticeMode;
  onAttempt: (attempts: P1Attempt[]) => void;
  onNewVersion: () => void;
  onContext: (context: ActiveExerciseContext | null) => void;
  onReview: (node: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [work, setWork] = useState<Record<number, string>>({});
  const [usedHints, setUsedHints] = useState<Record<number, boolean>>({});
  const [marks, setMarks] = useState<Marks | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [clockStarted, setClockStarted] = useState<number | null>(null);
  const problem = problems[index];
  const title = P1_FAMILIES[problem.family].title;
  const showSolution = mode === "learn";
  const exam = mode === "exam";
  const submissionExists = Object.values(answers).some((answer) => answer.trim());
  const activeCorrect = marks
    ? Object.entries(marks).filter(([key, value]) => key.startsWith(`${index}.`) && value === "correct").length : null;
  const activeTotal = problem.items.reduce((sum, item) => sum + item.fields.length, 0);
  const itemPoints = (q: number, i: number) => {
    const fields = problems[q].items[i].fields;
    return fields.filter((_, f) => marks?.[fieldKey(q, i, f)] === "correct").length / fields.length;
  };
  const totalPoints = marks
    ? problems.reduce((sum, question, q) => sum + question.items.reduce((subtotal, _, i) => subtotal + itemPoints(q, i), 0), 0)
    : null;
  const number = (value: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value);

  useEffect(() => {
    if (clockStarted === null || marks) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - clockStarted) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [clockStarted, marks]);

  useEffect(() => {
    if (!active) return;
    onContext({
      source: "fis_p1", itemId: `${problem.family}/${problem.seed}`, topicKey: problem.family,
      exam: exam && !marks,
      prompt: problem.statement, status: showSolution ? "viewing_solution"
        : activeCorrect === null ? "unanswered" : activeCorrect === activeTotal ? "correct" : "incorrect",
      diagnosticFeedback: activeCorrect === null ? undefined : `${activeCorrect} de ${activeTotal} campos corretos.`,
    });
    return () => onContext(null);
  }, [active, problem, onContext, showSolution, activeCorrect, activeTotal, exam, marks]);

  function finish() {
    if (marks || !submissionExists) return;
    const results: Marks = {};
    const at = Date.now();
    const attempts = problems.map((question, q) => {
      let correct = 0;
      let total = 0;
      const review = new Set<string>();
      question.items.forEach((item, i) => item.fields.forEach((field, f) => {
        const key = fieldKey(q, i, f);
        const result = gradeP1Field(field, answers[key] ?? "");
        results[key] = result;
        total++;
        if (result === "correct") correct++;
        else if (result !== "empty") review.add(P1_ITEM_REVIEW[question.family][i]);
      }));
      return { node: question.family, variant: p1VariantKey(question), correct, total, usedHints: Boolean(usedHints[q]), at, review: [...review] };
    });
    setMarks(results);
    onAttempt(attempts);
  }

  return <section className={s.practice} aria-labelledby="fis-p1-practice-title">
    <div className={s.toolbar}>
      <h3 id="fis-p1-practice-title">{exam ? problems.length > 1 ? "Simulado discursivo da P1" : `Simulado · ${title}` : title}</h3>
      <div className={s.actions}>
        {exam && <button className={s.button} onClick={() => {
          if (clockStarted !== null) setClockStarted(null);
          else setClockStarted(Date.now() - elapsed * 1000);
        }} disabled={Boolean(marks)}><Timer size={16} /> {clockStarted !== null || elapsed > 0 ? clock(elapsed) : "Iniciar cronômetro"}</button>}
        <button className={s.button} onClick={onNewVersion}><RotateCcw size={16} /> Nova versão</button>
      </div>
    </div>
    {exam && problems.length > 1 && <div className={s.nav} aria-label="Questões do simulado">
      {problems.map((question, q) => <button type="button" className={s.button} aria-pressed={q === index} key={question.family} onClick={() => setIndex(q)}>Q{q + 1} · {P1_FAMILIES[question.family].title}</button>)}
    </div>}
    {marks && <div role="status" className={s.result}>
      <strong>{Object.values(marks).filter((value) => value === "correct").length}/{Object.keys(marks).length} campos corretos</strong>
      <span>{number(totalPoints ?? 0)} de {problems.reduce((sum, question) => sum + question.items.length, 0)} pontos. Cada subitem vale um ponto, dividido entre os campos.</span>
      {problems.filter((_, q) => Object.entries(marks).some(([key, status]) => key.startsWith(`${q}.`) && status !== "correct"))
        .map((question) => <button key={question.family} className={s.link} onClick={() => onReview(question.family)}>Revisar {P1_FAMILIES[question.family].title}</button>)}
    </div>}
    <div className={s.questionLead}>
      <p>{problem.statement}</p>
      <div className={s.problemDiagram}><PhysicsP1Diagram family={problem.family} parameters={problem.parameters} atReference /></div>
    </div>
    <p className={s.muted}>Preencha as componentes separadamente. Você pode escrever números, frações ou polinômios em t na unidade indicada.</p>
    {problem.items.map((item, i) => <fieldset key={i} className={s.exerciseItem}>
      <legend>{String.fromCharCode(97 + i)}) {item.prompt} {marks && <span className={s.muted}>({number(itemPoints(index, i))}/1)</span>}</legend>
      <div className={s.answerGrid}>
        {item.fields.map((field, f) => {
          const key = fieldKey(index, i, f);
          const mark = marks?.[key];
          return <div key={key}>
            <label className={s.answerLabel}>{field.label} {field.unit && `(${field.unit})`}
              {!showSolution && <input value={answers[key] ?? ""} maxLength={120} autoComplete="off" readOnly={Boolean(marks)}
                onChange={(event) => setAnswers((previous) => ({ ...previous, [key]: event.target.value }))} />}
            </label>
            {mark && <span className={mark === "correct" ? s.correct : s.incorrect}>{FEEDBACK[mark]}</span>}
            {(showSolution || marks) && <div className={s.solutionValue}>{formatP1Value(field.expected)} {field.unit}</div>}
          </div>;
        })}
      </div>
      {mode === "guided" && !marks && <details onToggle={(event) => {
        if (event.currentTarget.open) setUsedHints((previous) => ({ ...previous, [index]: true }));
      }}><summary><Lightbulb size={15} /> Dica</summary><p>{item.hint}</p></details>}
      {(showSolution || marks) && <p>{item.method}</p>}
    </fieldset>)}
    {!showSolution && <label className={s.answerLabel}>Rascunho e justificativa (autocorreção)
      <textarea value={work[index] ?? ""} maxLength={3000} rows={3} readOnly={Boolean(marks)}
        onChange={(event) => setWork((previous) => ({ ...previous, [index]: event.target.value }))} />
    </label>}
    <div className={s.actions}>
      {exam && index > 0 && <button className={s.button} onClick={() => setIndex(index - 1)}><ChevronLeft size={16} /> Anterior</button>}
      {exam && index + 1 < problems.length && <button className={s.button} onClick={() => setIndex(index + 1)}>Próxima questão <ChevronRight size={16} /></button>}
      {!showSolution && !marks && <button className={s.primary} disabled={!submissionExists} onClick={finish}>{exam ? "Entregar simulado" : "Corrigir respostas"}</button>}
    </div>
  </section>;
}
