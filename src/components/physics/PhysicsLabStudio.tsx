"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BOLT_AVG_SPEED,
  BOLT_TOTAL_TIME,
  PLANAR_MIN_INTERVAL_SEC,
  PLANAR_PRESETS,
  PhysicsLabState,
  PowerTerm,
  boltAverageVelocity,
  boltPosition,
  boltVelocity,
  differentiatePoly,
  evalPlanarAvg,
  evalPlanarPreset,
  evalPoly,
  fastStarterPosition,
  fmtCoef,
  ghostBoltPosition,
  normalizePlanarInterval,
} from "@/lib/physics-math";
import { ProfessorAvatar } from "@/components/ProfessorAvatar";
import { HtmlSprinterSprite } from "./AnimatedSprinter";
import { TtsModelTier, VoiceState } from "@/lib/voice";
import { sfx } from "@/lib/sfx";
import {
  Activity,
  Calculator,
  Compass,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";

interface PhysicsLabStudioProps {
  state: PhysicsLabState;
  setState: React.Dispatch<React.SetStateAction<PhysicsLabState>>;
  voice: VoiceState;
  voiceRate: number;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
}

const DERIV_PRESETS: Array<{ label: string; terms: PowerTerm[]; tag: string }> = [
  { label: "x = t³", terms: [{ coef: 1, exp: 3 }], tag: "Lousa Foto 2" },
  { label: "x = 3t⁴", terms: [{ coef: 3, exp: 4 }], tag: "Lousa Foto 2" },
  { label: "x = t² + t³", terms: [{ coef: 1, exp: 2 }, { coef: 1, exp: 3 }], tag: "Regra da Soma" },
  { label: "x = t¹⁰", terms: [{ coef: 1, exp: 10 }], tag: "Lousa Foto 4 (x→v→a)" },
  { label: "y = −5t² + 30t", terms: [{ coef: -5, exp: 2 }, { coef: 30, exp: 1 }], tag: "Top 10 (Eixo Y)" },
  { label: "x = t⁻² + 2t¹⁄² + 7", terms: [{ coef: 1, exp: -2 }, { coef: 2, exp: 0.5 }, { coef: 7, exp: 0 }], tag: "Fração, Raiz & Const." },
];

export function PhysicsLabStudio({
  state,
  setState,
  voice,
  voiceRate,
  customApiKey,
  ttsModelTier,
}: PhysicsLabStudioProps) {
  const [racePlaying, setRacePlaying] = useState(false);
  const [planarPlaying, setPlanarPlaying] = useState(false);

  // Bolt live race animation
  useEffect(() => {
    if (!racePlaying || state.subMode !== "bolt") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setState((prev) => {
        const next = prev.boltTime + dt;
        if (next >= BOLT_TOTAL_TIME) {
          setRacePlaying(false);
          return { ...prev, boltTime: BOLT_TOTAL_TIME };
        }
        return { ...prev, boltTime: Number(next.toFixed(2)) };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [racePlaying, state.subMode, setState]);

  const activePlanarPreset = useMemo(
    () => PLANAR_PRESETS.find((p) => p.id === state.planarPresetId) ?? PLANAR_PRESETS[0],
    [state.planarPresetId]
  );

  // Planar 2D live playback
  useEffect(() => {
    if (!planarPlaying || state.subMode !== "planar2d") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setState((prev) => {
        const span = activePlanarPreset.tMax - activePlanarPreset.tMin;
        const speed = Math.max(0.5, span / 5);
        const next = prev.planarT + dt * speed;
        if (next >= activePlanarPreset.tMax) {
          setPlanarPlaying(false);
          return { ...prev, planarT: activePlanarPreset.tMax };
        }
        return { ...prev, planarT: Number(next.toFixed(2)) };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [planarPlaying, state.subMode, activePlanarPreset, setState]);

  const boltX = boltPosition(state.boltTime);
  const boltV = boltVelocity(state.boltTime);
  const boltAvgWin = boltAverageVelocity(state.boltTime, state.boltDt);
  const fastX = fastStarterPosition(state.boltTime);
  const ghostX = ghostBoltPosition(state.boltTime);

  const deriv = useMemo(() => differentiatePoly(state.polyTerms, "t"), [state.polyTerms]);
  const derivAtT = useMemo(() => {
    const xVal = evalPoly(state.polyTerms, state.derivT);
    const vVal = evalPoly(deriv.vTerms, state.derivT);
    const aVal = evalPoly(deriv.aTerms, state.derivT);
    const xNext = evalPoly(state.polyTerms, state.derivT + state.derivDt);
    const secSlope =
      xVal !== null && xNext !== null && state.derivDt > 1e-4
        ? (xNext - xVal) / state.derivDt
        : null;
    return { xVal, vVal, aVal, secSlope };
  }, [state.polyTerms, deriv, state.derivT, state.derivDt]);

  const planarSample = useMemo(
    () => evalPlanarPreset(activePlanarPreset, state.planarT),
    [activePlanarPreset, state.planarT]
  );
  const { t1: planarT1, t2: planarT2 } = normalizePlanarInterval(
    activePlanarPreset, state.planarT1, state.planarT2,
  );
  const planarAvg = useMemo(
    () => evalPlanarAvg(activePlanarPreset, planarT1, planarT2),
    [activePlanarPreset, planarT1, planarT2]
  );
  const setPlanarInterval = (edge: "start" | "end", nextTime: number) => {
    setState((prev) => {
      const interval = normalizePlanarInterval(
        activePlanarPreset,
        edge === "start" ? nextTime : prev.planarT1,
        edge === "end" ? nextTime : prev.planarT2,
      );
      return { ...prev, planarT1: interval.t1, planarT2: interval.t2 };
    });
  };

  // Planar 2D bounds
  const planarBounds = useMemo(() => {
    let xMin = 0;
    let xMax = 10;
    let yMin = 0;
    let yMax = 10;
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const tau =
        activePlanarPreset.tMin +
        (i / steps) * (activePlanarPreset.tMax - activePlanarPreset.tMin);
      const s = evalPlanarPreset(activePlanarPreset, tau);
      if (s.x < xMin) xMin = s.x;
      if (s.x > xMax) xMax = s.x;
      if (s.y < yMin) yMin = s.y;
      if (s.y > yMax) yMax = s.y;
    }
    const padX = Math.max(1, (xMax - xMin) * 0.12);
    const padY = Math.max(1, (yMax - yMin) * 0.15);
    return {
      xMin: xMin - padX * 0.35,
      xMax: xMax + padX,
      yMin: yMin - padY * 0.4,
      yMax: yMax + padY,
    };
  }, [activePlanarPreset]);

  const speakId = `fis-lab-${state.subMode}`;
  const isSpeaking = voice.speakingId === speakId;
  const narrationText =
    state.subMode === "bolt"
      ? `No instante ${state.boltTime.toFixed(2)} segundos dos 100 metros de Berlim, Usain Bolt está na marca de ${boltX.toFixed(1)} metros com velocidade instantânea de ${boltV.toFixed(2)} metros por segundo, equivalente a ${(boltV * 3.6).toFixed(1)} quilômetros por hora! Enquanto isso, a média constante da corrida inteira seria ${BOLT_AVG_SPEED.toFixed(2)} metros por segundo.`
      : state.subMode === "derivative"
        ? `A função posição atual é x de t igual a ${deriv.xStr}. Aplicando a regra do tombo em cada termo, a velocidade instantânea é v de t igual a ${deriv.vStr}, e derivando de novo temos a aceleração a de t igual a ${deriv.aStr}.`
        : `Estamos simulando ${activePlanarPreset.title}. No instante t igual a ${state.planarT.toFixed(2)} segundos, a posição é (${planarSample.x.toFixed(1)}; ${planarSample.y.toFixed(1)}), a velocidade é (${planarSample.vx.toFixed(1)}; ${planarSample.vy.toFixed(1)}) e a aceleração é (${planarSample.ax.toFixed(1)}; ${planarSample.ay.toFixed(1)}).`;

  return (
    <div className="space-y-4">
      {/* Sub-Mode Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-2xl bg-paper-200/80 dark:bg-blueprint-900 border border-paper-300 dark:border-blueprint-700 gap-1">
          {[
            { id: "bolt" as const, icon: Activity, label: "1. Pista Usain Bolt & Δt → 0" },
            { id: "derivative" as const, icon: Calculator, label: "2. Derive Passo a Passo (x→v→a)" },
            { id: "planar2d" as const, icon: Compass, label: "3. Movimento Plano 2D & Top 10" },
          ].map((m) => {
            const Icon = m.icon;
            const active = state.subMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                data-physics-lab-mode={m.id}
                onClick={() => {
                  sfx.click();
                  setRacePlaying(false);
                  setPlanarPlaying(false);
                  setState((prev) => ({ ...prev, subMode: m.id }));
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  active
                    ? "bg-orange-600 text-white shadow-sm"
                    : "text-ink-700 dark:text-slate-300 hover:text-ink-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Live Voice Narrator */}
        <div className="flex items-center gap-2">
          <ProfessorAvatar professor="monge" size="sm" speaking={isSpeaking} />
          <button
            type="button"
            onClick={() =>
              voice.speak(
                speakId,
                narrationText,
                "monge",
                voiceRate,
                customApiKey,
                ttsModelTier
              )
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition ${
              isSpeaking
                ? "bg-pv text-white"
                : "bg-ink-900 text-paper-50 dark:bg-orange-500 dark:text-blueprint-950"
            }`}
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {isSpeaking ? "Parar" : "Explicar Cena"}
          </button>
        </div>
      </div>

      {/* ==================== MODE 1: USAIN BOLT 100m & Δt → 0 ==================== */}
      {state.subMode === "bolt" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-4 items-start">
          {/* Track + Secant-to-Tangent x(t) Plot */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-extrabold text-orange-600 dark:text-orange-400">
                  BERLIM 2009 · 100m EM 9,58s · PARCIAIS REAIS
                </div>
                <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                  Bolt Real vs. Largador Explosivo vs. Velocidade Média Constante
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    if (state.boltTime >= BOLT_TOTAL_TIME - 0.05) {
                      setState((prev) => ({ ...prev, boltTime: 0 }));
                    }
                    setRacePlaying((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold"
                >
                  {racePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {racePlaying ? "Pausar" : "Correr 100m"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setRacePlaying(false);
                    setState((prev) => ({ ...prev, boltTime: 2.88 }));
                  }}
                  className="px-2.5 py-2 rounded-xl border border-paper-300 dark:border-blueprint-700 text-xs font-bold hover:border-orange-400"
                  title="Pausar exatamente nos 20 metros (Bolt atrás!)"
                >
                  20m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setRacePlaying(false);
                    setState((prev) => ({ ...prev, boltTime: 7.92 }));
                  }}
                  className="px-2.5 py-2 rounded-xl border border-paper-300 dark:border-blueprint-700 text-xs font-bold hover:border-orange-400"
                  title="Pausar nos 80 metros (Bolt passando todos!)"
                >
                  80m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRacePlaying(false);
                    setState((prev) => ({ ...prev, boltTime: 0 }));
                  }}
                  className="p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 text-ink-600 dark:text-slate-300"
                  aria-label="Reiniciar corrida"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Animated Stadium Track with 4-Frame Sprites */}
            <div className="relative rounded-2xl overflow-hidden border border-blueprint-800 bg-blueprint-950 p-3 sm:p-4 select-none">
              {/* Background Stadium Art */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/physics/bolt-stadium.webp"
                alt=""
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
              />
              <div className="relative z-10 space-y-2">
                <div className="relative rounded-xl bg-amber-950/75 border border-amber-400/30 overflow-hidden backdrop-blur-[1px]">
                  {/* Vertical Meter Guides */}
                  {[20, 40, 60, 80].map((m) => (
                    <div
                      key={m}
                      className="absolute inset-y-0 border-l border-dashed border-amber-200/30 pointer-events-none"
                      style={{ left: `${m}%` }}
                    />
                  ))}

                  {/* Lane 1: Bolt */}
                  <div className="relative h-12 border-b border-white/15 flex items-center px-2">
                    <span className="text-[10px] font-extrabold text-amber-200 bg-slate-950/65 px-2 py-0.5 rounded-md z-10">
                      1 · Usain Bolt ({boltX.toFixed(1)}m)
                    </span>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 transition-none"
                      style={{ left: `${5 + (boltX / 100) * 90}%` }}
                    >
                      <HtmlSprinterSprite frameIdx={Math.floor(boltX * 0.9)} variant="bolt" size={44} />
                    </div>
                  </div>

                  {/* Lane 2: Fast Starter */}
                  <div className="relative h-12 border-b border-white/15 flex items-center px-2">
                    <span className="text-[10px] font-extrabold text-sky-200 bg-slate-950/65 px-2 py-0.5 rounded-md z-10">
                      2 · Largador Explosivo ({fastX.toFixed(1)}m)
                    </span>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
                      style={{ left: `${5 + (fastX / 100) * 90}%` }}
                    >
                      <HtmlSprinterSprite frameIdx={Math.floor(fastX * 0.9)} variant="rival" size={42} />
                    </div>
                  </div>

                  {/* Lane 3: Ghost */}
                  <div className="relative h-12 flex items-center px-2">
                    <span className="text-[10px] font-extrabold text-teal-200 bg-slate-950/65 px-2 py-0.5 rounded-md z-10">
                      3 · Fantasma 10,44 m/s fixos ({ghostX.toFixed(1)}m)
                    </span>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20"
                      style={{ left: `${5 + (ghostX / 100) * 90}%` }}
                    >
                      <HtmlSprinterSprite frameIdx={Math.floor(ghostX * 0.9)} variant="ghost" size={42} />
                    </div>
                  </div>
                </div>

                {/* Meter Scale */}
                <div className="relative h-4 text-[10px] font-mono font-extrabold text-slate-300">
                  {[0, 20, 40, 60, 80, 100].map((m) => (
                    <span
                      key={m}
                      className={`absolute -translate-x-1/2 ${m === 20 || m === 80 ? "text-amber-300" : "text-slate-400"}`}
                      style={{ left: `${5 + (m / 100) * 90}%` }}
                    >
                      {m}m
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Position x Time Graph showing Bolt curved vs Ghost straight line + Secant Δt */}
            <svg viewBox="0 0 680 230" className="w-full rounded-2xl bg-blueprint-950 border border-blueprint-800 select-none">
              <line x1="56" y1="196" x2="646" y2="196" stroke="#64748B" strokeWidth="1.4" />
              <line x1="56" y1="22" x2="56" y2="196" stroke="#64748B" strokeWidth="1.4" />
              {/* Ghost straight line */}
              <line x1="56" y1="196" x2="646" y2="26" stroke="#2DD4BF" strokeWidth="2" strokeDasharray="5 4" />
              {/* Bolt real curve */}
              <path
                d={Array.from({ length: 80 }, (_, i) => {
                  const tt = (i / 79) * BOLT_TOTAL_TIME;
                  const px = 56 + (tt / BOLT_TOTAL_TIME) * 590;
                  const py = 196 - (boltPosition(tt) / 100) * 170;
                  return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
                }).join(" ")}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="3"
              />
              {/* Active t and t + Δt window */}
              {(() => {
                const t2 = Math.min(BOLT_TOTAL_TIME, state.boltTime + state.boltDt);
                const x1 = 56 + (state.boltTime / BOLT_TOTAL_TIME) * 590;
                const y1 = 196 - (boltX / 100) * 170;
                const x2 = 56 + (t2 / BOLT_TOTAL_TIME) * 590;
                const y2 = 196 - (boltPosition(t2) / 100) * 170;
                return (
                  <g>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#EF4444" strokeWidth="2.8" />
                    <circle cx={x1} cy={y1} r="5.5" fill="#FDE68A" stroke="#F97316" strokeWidth="2" />
                    <circle cx={x2} cy={y2} r="4.5" fill="#EF4444" />
                    <text x="70" y="38" fontSize="11" fontWeight="800" fill="#FDE68A" fontFamily="monospace">
                      Curva Laranja: x_Bolt(t) · Reta Tracejada: 10,44·t · Reta Vermelha: Secante na janela Δt = {state.boltDt.toFixed(2)}s
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>

          {/* Telemetry & Δt → 0 Inspector */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
            <h4 className="font-display text-base font-bold text-ink-900 dark:text-white">
              Painel de Telemetria &amp; Zoom Δt → 0
            </h4>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Instante da corrida (t)</span>
                  <span className="font-mono text-orange-600 dark:text-orange-400">{state.boltTime.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={BOLT_TOTAL_TIME}
                  step={0.05}
                  value={state.boltTime}
                  onChange={(e) => {
                    setRacePlaying(false);
                    setState((prev) => ({ ...prev, boltTime: Number(e.target.value) }));
                  }}
                  className="w-full accent-orange-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Tamanho da janela Δt (encolha rumo a 0!)</span>
                  <span className="font-mono text-pv">{state.boltDt.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={5.0}
                  step={0.05}
                  value={state.boltDt}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, boltDt: Number(e.target.value) }))
                  }
                  className="w-full accent-red-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800">
                <div className="text-[10px] font-mono font-extrabold text-amber-800 dark:text-amber-300">VEL. INSTANTÂNEA v(t)</div>
                <div className="font-mono text-xl font-extrabold text-ink-900 dark:text-white mt-0.5">
                  {boltV.toFixed(2)} m/s
                </div>
                <div className="font-mono text-xs text-amber-700 dark:text-amber-300">
                  {(boltV * 3.6).toFixed(1)} km/h
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-red-50/80 dark:bg-red-950/30 border border-red-300/60 dark:border-red-800">
                <div className="text-[10px] font-mono font-extrabold text-red-700 dark:text-red-300">SECANTE v_méd(Δt)</div>
                <div className="font-mono text-xl font-extrabold text-ink-900 dark:text-white mt-0.5">
                  {boltAvgWin.toFixed(2)} m/s
                </div>
                <div className="font-mono text-xs text-red-600 dark:text-red-300">
                  Δ = {Math.abs(boltAvgWin - boltV).toFixed(2)} m/s
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 text-xs text-ink-700 dark:text-slate-200 space-y-1.5">
              <div className="font-bold">Comparação na Marca Atual ({boltX.toFixed(1)} m):</div>
              <p>
                • Largador explosivo está em <strong>{fastX.toFixed(1)} m</strong> ({boltX < fastX ? "Bolt ainda atrás!" : "Bolt já ultrapassou!"}).
              </p>
              <p>
                • O &quot;Bolt Fantasma&quot; (10,44 m/s fixos) estaria em <strong>{ghostX.toFixed(1)} m</strong> — provando por que descrever uma corrida inteira só pela média engana!
              </p>
              <p className="text-orange-700 dark:text-orange-300 font-semibold">
                • Arraste Δt para 0,05 s e veja v_méd(Δt) encostar exatamente em v(t)!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODE 2: DERIVE PASSO A PASSO ==================== */}
      {state.subMode === "derivative" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.15fr] gap-4 items-start">
          {/* Left: Function Builder + Term-by-Term Tombamento Breakdown */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
            <div>
              <div className="text-[11px] font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                OFICINA DIDÁTICA · REGRA c·tⁿ → c·n·tⁿ⁻¹
              </div>
              <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                Monte x(t) e Veja o &quot;Tombo do Expoente&quot; Termo a Termo
              </h3>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {DERIV_PRESETS.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setState((prev) => ({ ...prev, polyTerms: pr.terms }));
                  }}
                  className="px-2.5 py-1.5 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-blueprint-950 hover:border-emerald-500 text-xs font-mono font-bold transition"
                >
                  {pr.label} <span className="opacity-60 font-sans">({pr.tag})</span>
                </button>
              ))}
            </div>

            {/* Editable Term Rows */}
            <div className="space-y-2">
              {state.polyTerms.map((term, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800"
                >
                  <span className="font-mono text-xs font-extrabold text-ink-500">Termo {idx + 1}:</span>
                  <label className="text-xs font-bold flex items-center gap-1">
                    c =
                    <input
                      type="number"
                      step={0.5}
                      value={term.coef}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setState((prev) => ({
                          ...prev,
                          polyTerms: prev.polyTerms.map((pt, i) =>
                            i === idx ? { ...pt, coef: Number.isFinite(val) ? val : 0 } : pt
                          ),
                        }));
                      }}
                      className="w-16 px-2 py-1 rounded-lg bg-paper-50 dark:bg-blueprint-900 border border-paper-300 dark:border-blueprint-700 font-mono text-xs"
                    />
                  </label>
                  <span className="font-mono font-bold">· t^</span>
                  <label className="text-xs font-bold flex items-center gap-1">
                    n =
                    <input
                      type="number"
                      step={0.5}
                      min={-5}
                      max={12}
                      value={term.exp}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setState((prev) => ({
                          ...prev,
                          polyTerms: prev.polyTerms.map((pt, i) =>
                            i === idx ? { ...pt, exp: Number.isFinite(val) ? val : 0 } : pt
                          ),
                        }));
                      }}
                      className="w-16 px-2 py-1 rounded-lg bg-paper-50 dark:bg-blueprint-900 border border-paper-300 dark:border-blueprint-700 font-mono text-xs"
                    />
                  </label>
                  {state.polyTerms.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          polyTerms: prev.polyTerms.filter((_, i) => i !== idx),
                        }))
                      }
                      className="ml-auto p-1.5 text-ink-400 hover:text-pv"
                      aria-label="Remover termo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {state.polyTerms.length < 4 && (
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      polyTerms: [...prev.polyTerms, { coef: 1, exp: 1 }],
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-dashed border-paper-300 dark:border-blueprint-700 text-xs font-bold text-ink-600 dark:text-slate-300 hover:border-emerald-500"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Termo
                </button>
              )}
            </div>

            {/* Full Mastigado Cascade Summary */}
            <div className="p-3.5 rounded-2xl bg-blueprint-950 text-white space-y-2 border border-blueprint-800">
              <div className="font-mono text-xs text-sky-300">
                x(t) = <strong className="text-base text-white">{deriv.xStr}</strong>
              </div>
              <div className="font-mono text-xs text-amber-300">
                v(t) = dx/dt = <strong className="text-base text-amber-200">{deriv.vStr}</strong>
              </div>
              <div className="font-mono text-xs text-emerald-300">
                a(t) = dv/dt = <strong className="text-base text-emerald-200">{deriv.aStr}</strong>
              </div>
            </div>

            {/* Mastigado Step-by-Step Cards */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Passo a Passo de Cada Termo (x → v)
              </div>
              {deriv.vSteps.map((st, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-paper-100/90 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-extrabold">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
                      {st.originalStr}
                    </span>
                    <span className="text-ink-400">→</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      {st.dropStepStr}
                    </span>
                    <span className="text-ink-400">=</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {st.resultStr}
                    </span>
                  </div>
                  <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
                    {st.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: 3 Stacked Curves (x, v, a) + Secant Limit Check */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span>Avaliar no instante t = {state.derivT.toFixed(2)} s</span>
                <span className="font-mono text-orange-600 dark:text-orange-400">
                  x={derivAtT.xVal !== null ? fmtCoef(derivAtT.xVal) : "indef."} · v={derivAtT.vVal !== null ? fmtCoef(derivAtT.vVal) : "indef."} · a={derivAtT.aVal !== null ? fmtCoef(derivAtT.aVal) : "indef."}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3.5}
                step={0.05}
                value={state.derivT}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, derivT: Number(e.target.value) }))
                }
                className="w-full accent-orange-500"
              />
              <div className="flex justify-between text-xs font-bold">
                <span>Comparar com quociente (x(t+Δt)−x(t))/Δt · Δt = {state.derivDt.toFixed(2)} s</span>
                <span className="font-mono text-sky-600 dark:text-sky-300">
                  {derivAtT.secSlope !== null ? `v_méd ≈ ${derivAtT.secSlope.toFixed(3)}` : "—"}
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={1.5}
                step={0.02}
                value={state.derivDt}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, derivDt: Number(e.target.value) }))
                }
                className="w-full accent-sky-500"
              />
            </div>

            {[
              { title: `Posição x(t) = ${deriv.xStr}`, terms: state.polyTerms, col: "#38BDF8" },
              { title: `Velocidade v(t) = ${deriv.vStr}`, terms: deriv.vTerms, col: "#F59E0B" },
              { title: `Aceleração a(t) = ${deriv.aStr}`, terms: deriv.aTerms, col: "#10B981" },
            ].map((panel, idx) => {
              const vals: Array<{ t: number; y: number }> = [];
              let minY = 0;
              let maxY = 1;
              for (let i = 0; i <= 60; i++) {
                const tau = 0.2 + (i / 60) * 3.3;
                const y = evalPoly(panel.terms, tau);
                if (y !== null && Number.isFinite(y) && Math.abs(y) < 5000) {
                  vals.push({ t: tau, y });
                  if (y < minY) minY = y;
                  if (y > maxY) maxY = y;
                }
              }
              if (Math.abs(maxY - minY) < 1e-4) {
                minY -= 1;
                maxY += 1;
              }
              const pad = (maxY - minY) * 0.15;
              const lo = minY - pad;
              const hi = maxY + pad;
              const path = vals
                .map((pt, i) => {
                  const px = 40 + ((pt.t - 0.2) / 3.3) * 580;
                  const py = 104 - ((pt.y - lo) / (hi - lo)) * 84;
                  return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
                })
                .join(" ");
              const curY = evalPoly(panel.terms, state.derivT);
              const curPx = 40 + ((state.derivT - 0.2) / 3.3) * 580;
              const curPy =
                curY !== null && Math.abs(curY) < 5000
                  ? 104 - ((curY - lo) / (hi - lo)) * 84
                  : null;
              return (
                <div key={idx} className="space-y-1">
                  <div className="text-[11px] font-mono font-extrabold text-ink-700 dark:text-slate-300">
                    {panel.title}
                  </div>
                  <svg viewBox="0 0 640 120" className="w-full h-24 rounded-xl bg-blueprint-950 border border-blueprint-800">
                    <line x1="40" y1="104" x2="620" y2="104" stroke="#475569" strokeWidth="1" />
                    <path d={path} fill="none" stroke={panel.col} strokeWidth="2.6" />
                    {curPy !== null && (
                      <circle cx={curPx} cy={curPy} r="5.5" fill={panel.col} stroke="#FFF" strokeWidth="1.5" />
                    )}
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== MODE 3: MOVIMENTO PLANO 2D & TOP 10 ==================== */}
      {state.subMode === "planar2d" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.95fr] gap-4 items-start">
          {/* Left: 2D Trajectory + Shadows + Vectors */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-extrabold text-orange-600 dark:text-orange-400">
                  {activePlanarPreset.badge}
                </div>
                <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
                  {activePlanarPreset.title}
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    if (state.planarT >= activePlanarPreset.tMax - 0.05) {
                      setState((prev) => ({ ...prev, planarT: activePlanarPreset.tMin }));
                    }
                    setPlanarPlaying((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold"
                >
                  {planarPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {planarPlaying ? "Pausar" : "Simular"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({ ...prev, showShadows: !prev.showShadows }))
                  }
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold ${
                    state.showShadows
                      ? "bg-amber-400/20 border-amber-400 text-amber-700 dark:text-amber-300"
                      : "border-paper-300 dark:border-blueprint-700 text-ink-600 dark:text-slate-300"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Sombras 2D
                </button>
              </div>
            </div>

            {/* Preset Pills */}
            <div className="flex flex-wrap gap-1.5">
              {PLANAR_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setPlanarPlaying(false);
                    setState((prev) => ({
                      ...prev,
                      planarPresetId: pr.id,
                      planarT: pr.defaultT,
                      planarT1: pr.defaultT1,
                      planarT2: pr.defaultT2,
                    }));
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                    state.planarPresetId === pr.id
                      ? "bg-ink-900 text-paper-50 dark:bg-orange-500 dark:text-blueprint-950 border-transparent"
                      : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-300"
                  }`}
                >
                  {pr.badge}
                </button>
              ))}
            </div>

            {/* 2D Plot SVG */}
            <svg viewBox="0 0 640 380" className="w-full rounded-2xl bg-blueprint-950 border border-blueprint-800 select-none">
              {(() => {
                const { xMin, xMax, yMin, yMax } = planarBounds;
                const map2D = (x: number, y: number) => ({
                  px: 58 + ((x - xMin) / (xMax - xMin)) * 544,
                  py: 336 - ((y - yMin) / (yMax - yMin)) * 294,
                });
                const o = map2D(0, 0);
                const axisY = Math.max(42, Math.min(336, o.py));
                const axisX = Math.max(58, Math.min(602, o.px));
                const pts = Array.from({ length: 80 }, (_, i) => {
                  const tau =
                    activePlanarPreset.tMin +
                    (i / 79) * (activePlanarPreset.tMax - activePlanarPreset.tMin);
                  const s = evalPlanarPreset(activePlanarPreset, tau);
                  const m = map2D(s.x, s.y);
                  return `${i === 0 ? "M" : "L"} ${m.px.toFixed(1)} ${m.py.toFixed(1)}`;
                }).join(" ");

                const pCur = map2D(planarSample.x, planarSample.y);
                const shX = map2D(planarSample.x, 0);
                const shY = map2D(0, planarSample.y);
                const pA = evalPlanarPreset(activePlanarPreset, planarT1);
                const pB = evalPlanarPreset(activePlanarPreset, planarT2);
                const mA = map2D(pA.x, pA.y);
                const mB = map2D(pB.x, pB.y);

                // Velocity arrow scaled nicely to plot
                const vScale = Math.max(Math.abs(planarSample.vx), Math.abs(planarSample.vy), 1);
                const vDx = (planarSample.vx / vScale) * 58;
                const vDy = -(planarSample.vy / vScale) * 58;

                return (
                  <g>
                    <line x1="58" y1={axisY} x2="608" y2={axisY} stroke="#64748B" strokeWidth="1.5" />
                    <line x1={axisX} y1="36" x2={axisX} y2="342" stroke="#64748B" strokeWidth="1.5" />
                    <path d={pts} fill="none" stroke="#F97316" strokeWidth="3.2" />

                    {/* Secant Δr between t1 and t2 */}
                    <line x1={mA.px} y1={mA.py} x2={mB.px} y2={mB.py} stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="5 4" />
                    <circle cx={mA.px} cy={mA.py} r="4.5" fill="#38BDF8" />
                    <circle cx={mB.px} cy={mB.py} r="4.5" fill="#38BDF8" />

                    {/* Shadows on X floor and Y wall */}
                    {state.showShadows && (
                      <g>
                        <line x1={pCur.px} y1={pCur.py} x2={shX.px} y2={axisY} stroke="#2DD4BF" strokeDasharray="4 4" strokeWidth="1.5" />
                        <line x1={pCur.px} y1={pCur.py} x2={axisX} y2={shY.py} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.5" />
                        <circle cx={shX.px} cy={axisY} r="6.5" fill="#2DD4BF" />
                        <circle cx={axisX} cy={shY.py} r="6.5" fill="#F59E0B" />
                      </g>
                    )}

                    {/* Position vector r from origin */}
                    <line x1={o.px} y1={o.py} x2={pCur.px} y2={pCur.py} stroke="#7DD3FC" strokeWidth="1.8" strokeOpacity="0.65" />

                    {/* Instantaneous velocity vector v */}
                    <line x1={pCur.px} y1={pCur.py} x2={pCur.px + vDx} y2={pCur.py + vDy} stroke="#10B981" strokeWidth="3" />
                    <circle cx={pCur.px + vDx} cy={pCur.py + vDy} r="3.2" fill="#10B981" />

                    <circle cx={pCur.px} cy={pCur.py} r="8" fill="#FDE68A" stroke="#F97316" strokeWidth="2.5" />
                    <text x="68" y="26" fontSize="11.5" fontWeight="800" fill="#FDBA74" fontFamily="monospace">
                      {activePlanarPreset.formulaLabel}
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>

          {/* Right: Vector Inspector & Avg vs Instantaneous */}
          <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-4">
            <h4 className="font-display text-base font-bold text-ink-900 dark:text-white">
              Vetores ao Vivo &amp; Comparador de Médias
            </h4>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Instante t</span>
                <span className="font-mono text-orange-600 dark:text-orange-400">{state.planarT.toFixed(2)} s</span>
              </div>
              <input
                type="range"
                min={activePlanarPreset.tMin}
                max={activePlanarPreset.tMax}
                step={0.05}
                value={state.planarT}
                onChange={(e) => {
                  setPlanarPlaying(false);
                  setState((prev) => ({ ...prev, planarT: Number(e.target.value) }));
                }}
                className="w-full accent-orange-500"
              />
            </div>

            <div className="p-3 rounded-2xl bg-blueprint-950 text-white font-mono text-xs space-y-1.5 border border-blueprint-800">
              <div className="text-sky-300">
                r⃗({state.planarT.toFixed(2)}) = ({planarSample.x.toFixed(2)}, {planarSample.y.toFixed(2)}) m
              </div>
              <div className="text-emerald-300">
                v⃗({state.planarT.toFixed(2)}) = ({planarSample.vx.toFixed(2)}, {planarSample.vy.toFixed(2)}) m/s
              </div>
              <div className="text-red-300">
                a⃗({state.planarT.toFixed(2)}) = ({planarSample.ax.toFixed(2)}, {planarSample.ay.toFixed(2)}) m/s²
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold">
                t₁ = {planarT1.toFixed(1)}s
                <input
                  type="range"
                  min={activePlanarPreset.tMin}
                  max={normalizePlanarInterval(activePlanarPreset, activePlanarPreset.tMax, planarT2).t1}
                  step={0.1}
                  value={planarT1}
                  onChange={(e) => setPlanarInterval("start", e.target.valueAsNumber)}
                  className="w-full accent-sky-500"
                />
              </label>
              <label className="text-xs font-bold">
                t₂ = {planarT2.toFixed(1)}s
                <input
                  type="range"
                  min={Number((planarT1 + PLANAR_MIN_INTERVAL_SEC).toFixed(1))}
                  max={activePlanarPreset.tMax}
                  step={0.1}
                  value={planarT2}
                  onChange={(e) => setPlanarInterval("end", e.target.valueAsNumber)}
                  className="w-full accent-sky-500"
                />
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 font-mono text-xs space-y-1">
              <div className="font-bold text-ink-600 dark:text-slate-300">
                Intervalo [{planarT1.toFixed(1)} → {planarT2.toFixed(1)} s]:
              </div>
              <div className="text-sky-700 dark:text-sky-300">
                v⃗_méd = ({planarAvg.vxMed.toFixed(2)}, {planarAvg.vyMed.toFixed(2)}) m/s
              </div>
              <div className="text-orange-700 dark:text-orange-300">
                a⃗_méd = ({planarAvg.axMed.toFixed(2)}, {planarAvg.ayMed.toFixed(2)}) m/s²
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800 text-xs text-ink-800 dark:text-amber-100 leading-relaxed">
              {activePlanarPreset.notes}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
