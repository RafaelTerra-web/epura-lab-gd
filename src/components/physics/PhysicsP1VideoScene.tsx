import { useId } from "react";
import type { PhysicsVideoSceneCue } from "@/lib/physics-video-episodes";
import { P1_FAMILIES, type P1Family } from "@/lib/physics-p1-sources";
import { PhysicsP1Diagram } from "./PhysicsP1Diagram";

const horizontal = "#60a5fa";
const vertical = "#fdba74";
const position = "#c4b5fd";
const speed = "#86efac";
const cubicSignals = [
  { label: "y (m)", color: position, min: 0, max: 10, value: (t: number) => 4 * t ** 2 - t ** 3 },
  { label: "vᵧ (m/s)", color: speed, min: -16, max: 6, value: (t: number) => 8 * t - 3 * t ** 2 },
  { label: "aᵧ (m/s²)", color: "#fb7185", min: -16, max: 8, value: (t: number) => 8 - 6 * t },
];

const SCENE_STEPS: Record<string, string[]> = {
  position: ["Escolha a origem O e os eixos", "A = (2; 1) m", "B = (8; 5) m", "r⃗ = rₓ î + rᵧ ĵ"],
  displacement: ["Δr⃗ aponta de A para B", "Δx = 8 − 2 = 6 m", "Δy = 5 − 1 = 4 m", "|Δr⃗| = √52 m"],
  average: ["Δt = 2 − 0 = 2 s", "vₘₓ = 6/2 = 3 m/s", "vₘᵧ = 4/2 = 2 m/s", "|v⃗ₘ| = √13 ≈ 3,61 m/s"],
  instant: ["Meça Δx num intervalo Δt", "Encurte os intervalos", "A secante tende à tangente", "vₓ = dx/dt, vᵧ = dy/dt"],
  derivatives: ["x(t) = 2 + 3t", "y(t) = 1 + t²", "v⃗(t) = (3; 2t) m/s", "a⃗(t) = (0; 2) m/s²"],
  signs: ["Δv⃗/Δt é a aceleração média", "dv⃗/dt é a instantânea", "v < 0 e a < 0 podem aumentar |v|", "Na queda livre: aᵧ = −g se +y ↑"],
  vectors: ["A seta indica o sentido", "|R⃗| é o módulo", "Rₓ = |R⃗| cos θ", "Rᵧ = |R⃗| sen θ"],
  forces: ["P⃗ = m g⃗ · N⃗ ⟂ superfície", "T⃗ aponta ao longo do fio", "ΣF⃗ = ma⃗ · a꜀ = v²/R", "Eₘ = K + U · W = F⃗ · Δr⃗"],
  "p1-kinematics": ["r⃗(t) = (2t; 4t² − t³)", "v⃗(t) = (2; 8t − 3t²)", "a⃗(t) = (0; 8 − 6t)", "tₘáx = 8/3 s · tᵢₘₚ = 4 s"],
  "p1-pendulum": ["R = L = 1 m · m = 2 kg", "h = L(1 − cos θ)", "v² = 2gL cos θ", "T em A = 30 N · T no fundo = 60 N"],
  "p1-dome": ["R = 2 m · m = 1 kg", "v² = 2gR(1 − cos θ)", "N = mg cos θ − mv²/R", "N = 0 quando cos θ = 2/3"],
  "p1-loop": ["R = 2 m · H = 6 m", "h = R + R cos θ", "N em A = 25 N", "H mínima = 5R/2"],
  "p1-bowl": ["R = 2 m · m = 1 kg", "v² = 2gR cos θ", "N em A ≈ 25,98 N", "N no fundo = 30 N"],
  "p1-painter": ["Pintor: T + N − 800 = 40", "Plataforma: T − N − 400 = 20", "2T − 1200 = 60", "T = 630 N · N = 210 N"],
  "p1-chain": ["F = 52 N · Peso = 40 N", "a = 12/4 = 3 m/s²", "F₂ sobre ₃ = 13 N", "F₁ sobre ₂ = 39 N"],
  "p1-ramp": ["α = 90° − 60° = 30°", "P∥ = 10 N · N = 10√3 N", "a = 5 m/s² · W peso = mgH", "H = 4/√3 m · v ≈ 6,8 m/s"],
  "method-reading": ["Dados: massa de 2 kg e repouso", "Base de 4 m · ângulo de 60°", "α = 30° · H = 4 tan 30°", "Procure a rapidez na base"],
  "method-projections": ["|F⃗| = 10 N · θ = 60° desde +y", "Fᵧ = 10 cos 60° = 5 N", "Fₓ = 10 sen 60° = 5√3 N", "Ao espelhar: Fₓ < 0, Fᵧ > 0"],
  "method-rates": ["y(t) = 1 + 4t² − t³/2", "d(4t²)/dt = 8t", "vᵧ(t) = 8t − 3t²/2", "aᵧ(t) = 8 − 3t"],
  "method-principles": ["Posição dada? Derive.", "Forças e aceleração? Use Newton.", "Altura e rapidez? Use energia.", "Contato? Examine a força normal."],
};
// Cue offsets in seconds from the measured audio of each published scene.
const SHOW_AT: Record<string, number[]> = {
  position: [0, 15.3, 23.4, 28.3],
  displacement: [0, 12.1, 15.9, 23.6],
  average: [0, 17.4, 21.3, 25.8],
  instant: [0, 3.7, 14.1, 31.8],
  derivatives: [0, 8.9, 23, 37.6],
  signs: [0, 5.5, 13.1, 35.3],
  vectors: [0, 3.4, 25.6, 27.2],
  forces: [0, 12.5, 16.8, 37.4],
  "p1-kinematics": [0, 11.9, 20.1, 48.3],
  "p1-pendulum": [0, 35.9, 46.1, 49.6],
  "p1-dome": [0, 39, 56.4, 64.5],
  "p1-loop": [0, 14.6, 44.4, 72.1],
  "p1-bowl": [0, 35.6, 54.9, 58],
  "p1-painter": [0, 33, 41.3, 46.1],
  "p1-chain": [0, 21.4, 33.7, 49.9],
  "p1-ramp": [0, 21.4, 41.9, 66.2],
  "method-reading": [0, 8, 26.6, 45.1],
  "method-projections": [0, 11.1, 20.3, 28.8],
  "method-rates": [0, 17.7, 28.3, 36.3],
  "method-principles": [0, 14.4, 29.9, 47.7],
};

export function PhysicsP1VideoScene({ scene, progress }: { scene: PhysicsVideoSceneCue; progress: number }) {
  const uid = useId();
  const methodDiagram: Record<string, P1Family> = { "method-reading": "ramp", "method-principles": "loop" };
  const family = scene.id.startsWith("p1-") ? scene.id.slice(3) as P1Family : methodDiagram[scene.id];
  const steps = SCENE_STEPS[scene.id] ?? [scene.keyFormula ?? scene.label];
  const elapsed = progress * (scene.endSec - scene.startSec);
  const step = Math.max(0, (SHOW_AT[scene.id] ?? [0]).findLastIndex((offset) => elapsed >= offset));
  const graph = scene.id === "instant" || scene.id === "method-rates";
  const t = 2 * progress;
  const sx = (x: number) => 96 + x * 43;
  const sy = (y: number) => 375 - y * 43;
  const arrow = (a: number[], b: number[], color: string, dash?: boolean) => (
    <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} stroke={color} strokeWidth="3"
      strokeDasharray={dash ? "7 6" : undefined} markerEnd={`url(#${uid})`} />
  );
  const d = 1.4 * (1 - progress) + 0.08;
  return <g fontFamily="var(--font-sans), sans-serif">
    <rect x="43" y="83" width="468" height="337" rx="14" fill="#091a2e" fillOpacity=".77" stroke="#365270" />
    <rect x="531" y="83" width="385" height="337" rx="14" fill="#091a2e" fillOpacity=".88" stroke="#365270" />
    <defs><marker id={uid} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="context-stroke" /></marker></defs>
    {family === "kinematics" ? (
      <g>
        <svg x="63" y="88" width="422" height="134">
          <PhysicsP1Diagram family={family} phase={progress} />
        </svg>
        {cubicSignals.map(({ label, color, min, max, value }, i) => {
          const top = 228 + i * 58;
          const yy = (v: number) => top + 47 - (v - min) / (max - min) * 42;
          const xx = (t: number) => 159 + 309 * t / 4;
          return <g key={label}>
            <text x="62" y={top + 22} fill={color} fontSize="16">{label}</text>
            <line x1={xx(0)} x2={xx(4)} y1={yy(0)} y2={yy(0)} stroke="#4d6682" />
            <polyline points={Array.from({ length: 41 }, (_, k) => `${xx(k/10)},${yy(value(k/10))}`).join(" ")}
              fill="none" stroke={color} strokeWidth="2.5" />
            <circle cx={xx(4*progress)} cy={yy(value(4*progress))} r="4" fill={color} />
          </g>;
        })}
        <text x="474" y="411" fill="#a6bed6" textAnchor="end" fontSize="13">t (s)</text>
      </g>
    ) : family && Object.hasOwn(P1_FAMILIES, family) ? (
      <svg x="53" y="113" width="447" height="280">
        <PhysicsP1Diagram family={family} phase={progress} parameters={family === "loop" ? { radius: 2, startHeight: step > 2 ? 4 : 6 } : undefined} />
      </svg>
    ) : (
      <g>
        {[1,2,3,4,5,6,7,8].map((x) => <line key={x} x1={sx(x)} x2={sx(x)} y1="138" y2={sy(0)} stroke="#233f5c" />)}
        {[1,2,3,4,5].map((y) => <line key={y} x1={sx(0)} x2={sx(9)} y1={sy(y)} y2={sy(y)} stroke="#233f5c" />)}
        {arrow([0,0], [9,0], horizontal)}
        {arrow([0,0], [0,5.7], vertical)}
        <text x={sx(9)} y={sy(0)+23} textAnchor="end" fill={horizontal} fontSize="16">{graph ? "t (s)" : "x (m)"}</text>
        <text x={sx(0)+10} y={sy(5.7)} fill={vertical} fontSize="16">y (m)</text>
        <text x={sx(0)-10} y={sy(0)+22} fill="#cbd5e1" fontSize="15">O</text>
        {scene.id === "method-rates" ? <>
          <polyline points={Array.from({ length: 61 }, (_, i) => {
            const seconds = 2 * i / 60;
            return `${sx(seconds * 3)},${sy((1 + 4 * seconds ** 2 - seconds ** 3 / 2) / 3)}`;
          }).join(" ")} stroke={position} strokeWidth="3" fill="none" />
          <text x={sx(0) + 13} y={sy(4.85)} fill={position} fontSize="16">y(t) = 1 + 4t² − t³/2</text>
          {step > 1 && <circle cx={sx(6)} cy={sy(13 / 3)} r="6" fill={speed} />}
        </> : graph ? <>
          <path d={`M${sx(0)} ${sy(1)} Q${sx(3)} ${sy(1)} ${sx(6)} ${sy(5)}`} stroke={position} strokeWidth="3" fill="none" />
          {arrow([3,2], [3 + 2*d, 1 + ((3 + 2*d)/3)**2], speed)}
          <circle cx={sx(3)} cy={sy(2)} r="6" fill={speed} />
        </> : <>
          <circle cx={sx(2)} cy={sy(1)} r="6" fill={position} />
          <text x={sx(2)} y={sy(1)-13} fill={position} fontSize="16">A</text>
          {step > 0 && <circle cx={sx(8)} cy={sy(5)} r="6" fill={position} />}
          {step > 0 && <text x={sx(8)+10} y={sy(5)} fill={position} fontSize="16">B</text>}
          {scene.id === "position" && arrow([0,0], [2,1], position)}
          {scene.id === "position" && step > 1 && arrow([0,0], [8,5], position)}
          {["displacement","average","vectors"].includes(scene.id) && arrow([2,1], [8,5], "#f8fafc")}
          {["displacement","average","vectors"].includes(scene.id) && step > 0 && arrow([2,1], [8,1], horizontal, true)}
          {["displacement","average","vectors"].includes(scene.id) && step > 1 && arrow([8,1], [8,5], vertical, true)}
          {scene.id === "displacement" && elapsed > 35 && <path
            d={`M${sx(2)} ${sy(1)} C${sx(1)} ${sy(4)}, ${sx(6)} ${sy(5.5)}, ${sx(8)} ${sy(5)}`}
            stroke={position} strokeWidth="3" fill="none" strokeDasharray="6 5" />}
          {scene.id === "method-projections" && <>
            {arrow([4,1], [step < 3 ? 8 : 0, 1 + 4 / Math.sqrt(3)], position)}
            {step > 0 && arrow([4,1], [4, 1 + 4 / Math.sqrt(3)], vertical, true)}
            {step > 1 && arrow([4,1], [step < 3 ? 8 : 0, 1], horizontal, true)}
          </>}
          {scene.id === "derivatives" && <>
            <path d={`M${sx(2)} ${sy(1)} Q${sx(5)} ${sy(1)} ${sx(8)} ${sy(5)}`} stroke={position} strokeWidth="3" fill="none" />
            <circle cx={sx(2+3*t)} cy={sy(1+t*t)} r="7" fill={speed} />
          </>}
          {scene.id === "signs" && <>
            {arrow([5,3], [2,3], speed)}
            {arrow([5,4], [3,4], "#fb7185")}
            <text x={sx(5.4)} y={sy(3)+4} fill={speed}>v &lt; 0</text>
            <text x={sx(5.4)} y={sy(4)+4} fill="#fb7185">a &lt; 0</text>
          </>}
          {scene.id === "forces" && <>
            <rect x={sx(4)-16} y={sy(2.7)-14} width="32" height="28" rx="3" fill={position} />
            {arrow([4,2.7], [4,1.3], "#fb7185")}
            {arrow([4,2.7], [4,4.2], speed)}
            <text x={sx(4)+13} y={sy(1.4)} fill="#fb7185">P</text>
            <text x={sx(4)+13} y={sy(4.1)} fill={speed}>N</text>
          </>}
        </>}
      </g>
    )}
    {steps.map((line, i) => (
      <text key={line} x={551} y={150+i*65} fontSize="19" fontWeight={i === step ? 750 : 500}
        opacity={i > step ? 0 : i === step ? 1 : 0.67} fill={i === step ? "#e0f2fe" : "#a6bed6"}>{line}</text>
    ))}
  </g>;
}
