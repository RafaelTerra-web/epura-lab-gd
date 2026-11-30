"use client";

import React from "react";
import { binomialExpansionRows } from "@/lib/physics-math";
import { sfx } from "@/lib/sfx";
import { BookOpen, CheckCircle2, ClipboardList, Sparkles } from "lucide-react";

const DERIVATION_CHEATSHEET = [
  { fn: "x(t) = c (constante)", deriv: "v(t) = 0", why: "Posição não muda ⇒ corpo parado!" },
  { fn: "x(t) = c · t", deriv: "v(t) = c", why: "Expoente 1 tomba e t⁰ = 1." },
  { fn: "x(t) = tⁿ", deriv: "v(t) = n · tⁿ⁻¹", why: "Regra geral provada com Triângulo de Pascal." },
  { fn: "x(t) = c · tⁿ", deriv: "v(t) = (c · n) · tⁿ⁻¹", why: "Constante multiplicando espera na frente (ex.: 3t⁴ → 12t³)." },
  { fn: "x(t) = f(t) + g(t)", deriv: "v = df/dt + dg/dt", why: "Derive cada termo somado/subtraído separadamente." },
  { fn: "x(t) = 1/tⁿ = t⁻ⁿ", deriv: "v = −n · t⁻ⁿ⁻¹", why: "Reescreva no numerador com expoente negativo antes." },
  { fn: "x(t) = √t = t¹⁄²", deriv: "v = ½ · t⁻¹⁄² = 1/(2√t)", why: "Raiz quadrada é potência meio." },
  { fn: "a(t) = dv/dt = d²x/dt²", deriv: "ex: t¹⁰ → 10t⁹ → 90t⁸", why: "Aceleração instantânea é a derivada da velocidade." },
];

const PHYSICS_TOPICS = [
  { id: "fis-t1", label: "Aula 1 · Referencial, Posição x(t), Deslocamento Δx e v_méd" },
  { id: "fis-t2", label: "Aula 1 · Paradoxo de Usain Bolt (0–20m vs 60–80m) e limites da média" },
  { id: "fis-t3", label: "Aula 2 · Encolhendo Δt → 0, Reta Secante → Tangente e exemplo x = t³" },
  { id: "fis-t4", label: "Aula 3 · Triângulo de Pascal, (t+Δt)⁴ e regra universal x = tⁿ ⇒ v = n·tⁿ⁻¹" },
  { id: "fis-t5", label: "Aula 3 · Derivação de soma, constantes (3t⁴), frações (t⁻²) e raízes (t¹⁄²)" },
  { id: "fis-t6", label: "Aula 3 · Aceleração a = dv/dt e cascata t¹⁰ → 10t⁹ → 90t⁸" },
  { id: "fis-t7", label: "Aula 3 · Movimento Plano 2D (Sombras, r⃗=(x,y) e v⃗=(dx/dt, dy/dt))" },
  { id: "fis-t8", label: "Aula 3 + P1 · Exercício Top 10 r⃗=(40t, −5t²+30t) e Q01/Q05/Q09/Q14/Q15" },
];

export function PhysicsGuideView({
  checklist,
  onToggleTopic,
}: {
  checklist: Record<string, boolean>;
  onToggleTopic: (id: string) => void;
}) {
  const pascalRows = binomialExpansionRows(6);
  const doneCount = PHYSICS_TOPICS.filter((t) => checklist[t.id]).length;

  return (
    <div className="space-y-5">
      {/* Formula Sheet */}
      <section className="relative overflow-hidden rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-5 shadow-draft space-y-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/illustrations/physics/pascal-studio.webp"
          alt=""
          draggable={false}
          className="hidden sm:block absolute right-0 top-0 h-44 w-2/5 object-cover opacity-20 dark:opacity-30 pointer-events-none [mask-image:linear-gradient(to_left,black,transparent)]"
        />
        <div className="relative z-10 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-orange-500" />
          <h2 className="font-display text-xl font-bold text-ink-900 dark:text-white">
            Guia de Bolso: Derivação Bem Mastigada (Aulas 1–3)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {DERIVATION_CHEATSHEET.map((row) => (
            <div
              key={row.fn}
              className="p-3 rounded-2xl bg-paper-100/90 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 space-y-1"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-xs font-extrabold">
                <span className="text-ph dark:text-sky-300">{row.fn}</span>
                <span className="text-orange-600 dark:text-orange-300">{row.deriv}</span>
              </div>
              <p className="text-xs text-ink-600 dark:text-slate-300">{row.why}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pascal Ladder from Photo 1 */}
      <section className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-5 shadow-draft space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
            Lousa Aula 3 (Foto 1): Expansão Binomial de (t + Δt)ⁿ
          </h3>
        </div>
        <div className="space-y-1.5 font-mono text-xs overflow-x-auto">
          {pascalRows.map((r) => (
            <div
              key={r.n}
              className="p-2.5 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-200 dark:border-blueprint-800 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <span className="font-extrabold text-orange-600 dark:text-orange-400">{r.lhs}</span>
                <span className="text-ink-600 dark:text-slate-300"> = {r.rhs}</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold">
                derivada → {r.derivativeTerm}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Study Checklist */}
      <section className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-5 shadow-draft space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-orange-500" />
            <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
              Checklist de Domínio · Física Teórica 1
            </h3>
          </div>
          <span className="font-mono text-xs font-extrabold text-orange-600 dark:text-orange-300">
            {doneCount}/{PHYSICS_TOPICS.length} concluídos
          </span>
        </div>

        <div className="space-y-2">
          {PHYSICS_TOPICS.map((item) => {
            const checked = Boolean(checklist[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sfx.click();
                  onToggleTopic(item.id);
                }}
                className={`w-full text-left p-3 rounded-2xl border flex items-center gap-3 transition ${
                  checked
                    ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-500/50"
                    : "bg-paper-100/70 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                    checked ? "bg-emerald-600 border-emerald-600 text-white" : "border-ink-400"
                  }`}
                >
                  {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-ink-800 dark:text-slate-100">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
