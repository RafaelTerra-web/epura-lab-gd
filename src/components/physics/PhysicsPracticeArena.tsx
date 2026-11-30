"use client";

import React, { useMemo, useState } from "react";
import { DEFAULT_PHYSICS_LAB_STATE, PhysicsLabState } from "@/lib/physics-math";
import { sfx } from "@/lib/sfx";
import {
  Award,
  CheckCircle2,
  Flame,
  FlaskConical,
  Lightbulb,
  XCircle,
} from "lucide-react";

export type PhysicsExerciseTrack =
  | "fis_cinematica"
  | "fis_derivadas"
  | "fis_aceleracao"
  | "fis_vetores2d"
  | "fis_p1_simulado";

interface PhysicsExercise {
  id: string;
  track: PhysicsExerciseTrack;
  badge: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  xp: number;
  labState?: PhysicsLabState;
}

const PHYSICS_EXERCISES: PhysicsExercise[] = [
  /* Track 1: Bolt & Velocidade */
  {
    id: "fc-1",
    track: "fis_cinematica",
    badge: "Usain Bolt · 100m",
    prompt: "Por que descrever os 100m de Usain Bolt (9,58 s) usando apenas v_méd = 10,44 m/s não representa fielmente a corrida?",
    options: [
      "Porque nos primeiros 20m ele ainda acelera atrás de rivais, e entre 60–80m atinge pico > 12 m/s passando todos!",
      "Porque a velocidade média só funciona para movimento circular uniforme.",
      "Porque a distância de 100 metros muda dependendo do observador.",
      "Porque Usain Bolt correu em velocidade constante de 10,44 m/s do início ao fim.",
    ],
    correctIndex: 0,
    hint: "Lembre da comparação entre o Bolt real e o 'Bolt Fantasma' que vimos na Aula 1.",
    explanation:
      "A velocidade média mistura a largada do repouso (0 m/s → atrás nos primeiros 20m) com o pico de ~44,2 km/h (entre 60–80m) dentro de um único número constante fictício.",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 2.88, boltDt: 1.5 },
  },
  {
    id: "fc-2",
    track: "fis_cinematica",
    badge: "Secante → Tangente",
    prompt: "No limite v(t) = lim(Δt→0) [x(t+Δt) − x(t)] / Δt, por que NÃO podemos simplesmente substituir Δt = 0 antes de simplificar?",
    options: [
      "Porque resultaria em 0/0 (indeterminação matemática) — precisamos primeiro fatorar e cortar o Δt!",
      "Porque Δt é sempre maior que 1 segundo na Física.",
      "Porque a velocidade instantânea é igual à posição dividida por zero.",
      "Porque a reta secante se transforma em parábola quando Δt = 0.",
    ],
    correctIndex: 0,
    hint: "O que acontece com o numerador x(t + 0) − x(t) e com o denominador Δt = 0?",
    explanation:
      "Primeiro mantemos Δt ≠ 0, expandimos e colocamos Δt em evidência para cancelar o Δt do denominador. Só depois deixamos os termos restantes com Δt irem a zero!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 1, exp: 3 }] },
  },
  {
    id: "fc-3",
    track: "fis_cinematica",
    badge: "Exemplo da Lousa x = t³",
    prompt: "Para x(t) = t³, na lousa chegamos a v_méd = 3t² | + 3tΔt + Δt². Fazendo Δt → 0, qual é a velocidade instantânea v(t)?",
    options: ["3t²", "3t² + 3t", "t³", "6t"],
    correctIndex: 0,
    hint: "Tudo que fica à direita da barra vertical tem Δt multiplicando!",
    explanation:
      "Quando Δt → 0, tanto 3t·Δt quanto Δt² zeram, restando exatamente v(t) = 3t²!",
    xp: 25,
  },
  /* Track 2: Derivação Mastigada */
  {
    id: "fd-1",
    track: "fis_derivadas",
    badge: "Regra do Tombo",
    prompt: "Qual é a derivada v(t) = dx/dt da função x(t) = 3t⁴ (exemplo exato da Foto 2)?",
    options: ["12t³", "7t³", "3t³", "12t⁴"],
    correctIndex: 0,
    hint: "O expoente 4 tomba MULTIPLICANDO o 3, e depois diminui 1 unidade!",
    explanation:
      "x = 3t⁴ ⇒ v = 3 · 4 · t^(4−1) = 12t³!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 3, exp: 4 }] },
  },
  {
    id: "fd-2",
    track: "fis_derivadas",
    badge: "Regra da Soma & Constante",
    prompt: "Calcule a derivada de x(t) = t² + t³ − 4t + 9:",
    options: ["2t + 3t² − 4", "2t + 3t² − 4 + 9", "t + t² − 4", "2t + 3t²"],
    correctIndex: 0,
    hint: "Derive cada termo separado: constante isolada (9) zera, linear (−4t) vira −4!",
    explanation:
      "(t²)' = 2t; (t³)' = 3t²; (−4t)' = −4; e (9)' = 0. Juntando: v(t) = 2t + 3t² − 4.",
    xp: 25,
  },
  {
    id: "fd-3",
    track: "fis_derivadas",
    badge: "Expoente Negativo",
    prompt: "Reescrevendo x(t) = 1/t² = t⁻², quanto vale sua derivada dx/dt?",
    options: ["−2t⁻³", "−2t⁻¹", "2t⁻³", "1 / (2t)"],
    correctIndex: 0,
    hint: "Cuidado ao subtrair 1 de −2: −2 − 1 = −3!",
    explanation:
      "O −2 tomba na frente e o novo expoente é −2 − 1 = −3, dando −2t⁻³ = −2/t³!",
    xp: 30,
  },
  {
    id: "fd-4",
    track: "fis_derivadas",
    badge: "Raiz como Potência",
    prompt: "Qual é a derivada de x(t) = √t = t¹⁄²?",
    options: ["½ t⁻¹⁄² (ou 1 / (2√t))", "2√t", "½ t¹⁄²", "−½ t⁻³⁄²"],
    correctIndex: 0,
    hint: "½ tomba na frente e ½ − 1 = −½.",
    explanation:
      "(t¹⁄²)' = ½ · t^(½ − 1) = ½ · t⁻¹⁄² = 1 / (2√t)!",
    xp: 30,
  },
  /* Track 3: Aceleração x → v → a */
  {
    id: "fa-1",
    track: "fis_aceleracao",
    badge: "Lousa Foto 4 · x = t¹⁰",
    prompt: "Se a posição é x(t) = t¹⁰, quanto valem respectivamente a velocidade v(t) e a aceleração a(t)?",
    options: ["v = 10t⁹ e a = 90t⁸", "v = 10t⁹ e a = 10t⁸", "v = 9t⁹ e a = 72t⁸", "v = 10t¹⁰ e a = 90t⁹"],
    correctIndex: 0,
    hint: "Derive uma vez (10 tomba); derive a resposta mais uma vez (9 tomba multiplicando o 10!).",
    explanation:
      "v = 10t⁹; derivando de novo: a = 10 · 9 · t^(9−1) = 90t⁸!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 1, exp: 10 }] },
  },
  {
    id: "fa-2",
    track: "fis_aceleracao",
    badge: "Acelerar vs Frear",
    prompt: "Em qual situação um móvel está FREANDO (reduzindo o módulo da velocidade)?",
    options: [
      "Quando v(t) e a(t) possuem sinais OPOSTOS (ex.: v = −10 m/s e a = +3 m/s²).",
      "Sempre que a aceleração a(t) é negativa.",
      "Quando v(t) = −10 m/s e a(t) = −2 m/s².",
      "Sempre que a velocidade média é menor que a instantânea.",
    ],
    correctIndex: 0,
    hint: "Se v e a têm o mesmo sinal (− e −, ou + e +), empurram no mesmo sentido!",
    explanation:
      "Só ocorre frenagem quando v e a apontam para lados opostos (produto v·a < 0)!",
    xp: 25,
  },
  /* Track 4: Vetores 2D & Top 10 */
  {
    id: "fv-1",
    track: "fis_vetores2d",
    badge: "Lousa Fotos 3 & 5",
    prompt: "Na lousa, uma partícula foi de rᵢ=(1, 3) em tᵢ=1 s até r_f=(5, 2) em t_f=3 s. Quanto vale v⃗_méd?",
    options: ["(2, −0,5)", "(4, −1)", "(3, 2,5)", "(−2, +0,5)"],
    correctIndex: 0,
    hint: "v⃗_méd = (Δx/Δt, Δy/Δt) com Δt = 3 − 1 = 2 s.",
    explanation:
      "Δr⃗ = (5−1, 2−3) = (4, −1). Dividindo por Δt = 2 s obtemos (4/2, −1/2) = (2, −0,5)!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "board-curve" },
  },
  {
    id: "fv-2",
    track: "fis_vetores2d",
    badge: "Top 10 · Lousa & P1 Q11",
    prompt: "No exercício Top 10, r⃗(t) = (40t, −5t² + 30t). Quanto vale o vetor velocidade v⃗(t) e o vetor aceleração a⃗(t)?",
    options: [
      "v⃗ = (40, −10t + 30) e a⃗ = (0, −10)",
      "v⃗ = (40, −5t + 30) e a⃗ = (0, −5)",
      "v⃗ = (40t, −10t + 30) e a⃗ = (40, −10)",
      "v⃗ = (0, −10t + 30) e a⃗ = (0, −10)",
    ],
    correctIndex: 0,
    hint: "Lembre que derivada de 40t é 40 (constante!), e derivada de 40 é 0!",
    explanation:
      "Derivando X: 40t → 40 → 0. Derivando Y: −5t²+30t → −10t+30 → −10.",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11" },
  },
  /* Track 5: Simulado Lista P1 UERJ */
  {
    id: "fp-1",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q11 (Top 10)",
    prompt: "Para r⃗(t) = (40t, −5t² + 30t), qual é o instante da altura máxima (t > 0), y_máx e o instante em que bate no solo?",
    options: [
      "t = 3 s, y_máx = 45 m, solo em t = 6 s",
      "t = 6 s, y_máx = 90 m, solo em t = 12 s",
      "t = 1,5 s, y_máx = 33,75 m, solo em t = 3 s",
      "t = 3 s, y_máx = 30 m, solo em t = 6 s",
    ],
    correctIndex: 0,
    hint: "Iguale v_y = −10t + 30 = 0 para achar t_máx, depois jogue em y(t).",
    explanation:
      "v_y = 0 ⇒ t = 3 s. y(3) = −5(9) + 30(3) = 45 m. Solo y = 0 ⇒ t(−5t+30)=0 ⇒ t = 6 s!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11", planarT: 3 },
  },
  {
    id: "fp-2",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q09",
    prompt: "Na P1 Q09, r⃗(t) = (t³, −5t² + 20t). Qual é a aceleração instantânea a⃗(t) e a média a⃗_méd entre t = 0 e t = 2 s?",
    options: [
      "a⃗(t) = (6t, −10) e a⃗_méd(0→2) = (6, −10)",
      "a⃗(t) = (3t², −10) e a⃗_méd(0→2) = (6, −10)",
      "a⃗(t) = (0, −10) e a⃗_méd(0→2) = (0, −10)",
      "a⃗(t) = (6t, −10) e a⃗_méd(0→2) = (12, −10)",
    ],
    correctIndex: 0,
    hint: "v_x = 3t² ⇒ a_x = 6t. Calcule [v(2) − v(0)] / 2 para a média!",
    explanation:
      "a(t) = (6t, −10). Em t=0, v=(0,20); em t=2, v=(12,0). Logo a_méd = (12/2, −20/2) = (6, −10)!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q09", planarT: 2 },
  },
  {
    id: "fp-3",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q15 (Pegadinha)",
    prompt: "Na P1 Q15, r⃗(t) = (t, t³ − 2t²), igualando v_y = 0 encontramos t = 4/3 s. O que ocorre nesse instante?",
    options: [
      "Um MÍNIMO local com y = −32/27 m (a partícula desce abaixo da origem antes de cruzar y = 0 em t = 2 s!).",
      "Uma altura máxima de y = +32/27 m antes de cair no solo.",
      "A partícula para completamente nos dois eixos (v_x = 0 e v_y = 0).",
      "A partícula bate no solo imediatamente em t = 4/3 s.",
    ],
    correctIndex: 0,
    hint: "Teste o sinal de y(4/3) = (4/3)³ − 2(4/3)²!",
    explanation:
      "y(4/3) = 64/27 − 96/27 = −32/27 m < 0, e para t > 2 s y cresce sem limite: t = 4/3 s é um vale mínimo!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q15", planarT: 1.33 },
  },
];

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
}: {
  xp: number;
  streak: number;
  onRecordAnswer: (topicKey: string, correct: boolean, xpEarned: number) => void;
  onOpenInPhysicsLab: (state: PhysicsLabState) => void;
}) {
  const [track, setTrack] = useState<PhysicsExerciseTrack>("fis_cinematica");
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  const list = useMemo(
    () => PHYSICS_EXERCISES.filter((e) => e.track === track),
    [track]
  );
  const exercise = list[qIndex % Math.max(1, list.length)] ?? PHYSICS_EXERCISES[0];
  const answered = selected !== null;
  const isCorrect = selected === exercise.correctIndex;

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
