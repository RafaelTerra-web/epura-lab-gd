import { useId } from "react";
import type { P1Family } from "@/lib/physics-p1-sources";

export function PhysicsP1Diagram({
  family, parameters = {}, phase = 0.6, atReference = false,
}: {
  family: P1Family;
  parameters?: Record<string, number>;
  phase?: number;
  atReference?: boolean;
}) {
  const uid = useId();
  const arrow = (x: number, y: number, dx: number, dy: number, label: string, color: string) => (
    <g>
      <line x1={x} y1={y} x2={x + dx} y2={y + dy} stroke={color} strokeWidth="2.5" markerEnd={`url(#${uid})`} />
      <text x={x + dx + 7} y={y + dy + (dy > 0 ? 0 : -7)} fill={color} fontSize="15" fontWeight="700">{label}</text>
    </g>
  );
  const p = Math.min(1, Math.max(0, phase));
  const track = "#738faf";
  const weight = "#fb7185";
  const reaction = "#5eead4";

  function drawing() {
    if (family === "kinematics") {
      const hit = parameters.hit ?? 4;
      const x = (t: number) => (parameters.xCoefficient ?? 2) * t ** (parameters.xPower ?? 1);
      const power = parameters.yPower ?? 3;
      const y = (t: number) => (parameters.yPositive ?? 4) * t ** (power - 1) - (parameters.yNegative ?? 1) * t ** power;
      const ymax = y(parameters.peak ?? 8 / 3);
      const points = (t: number) => [38 + 326 * x(t) / x(hit), 194 - 147 * y(t) / ymax];
      const [px, py] = points(hit * p);
      return <g>
        {arrow(38, 194, 355, 0, "x", "#60a5fa")}
        {arrow(38, 194, 0, -169, "y", "#fdba74")}
        <polyline points={Array.from({ length: 81 }, (_, i) => points(hit * i / 80).join(",")).join(" ")} fill="none" stroke="#a78bfa" strokeWidth="3" />
        <path d={`M38 ${py}H${px}V194`} fill="none" stroke={track} strokeDasharray="5 5" />
        <circle cx={px} cy={py} r="7" fill="#f8fafc" />
      </g>;
    }
    if (family === "ramp") {
      const alpha = parameters.alpha ?? Math.PI / 6;
      const base = Math.min(265, 155 / Math.tan(alpha));
      const h = base * Math.tan(alpha);
      const relatesToVertical = atReference && parameters.vertical === 1;
      const angle = atReference && parameters.angle !== undefined ? parameters.angle : Math.round(alpha * 180 / Math.PI);
      const arc = 23;
      const x = 91 + base * (0.14 + 0.72 * p);
      const y = 195 - h * (1 - (0.14 + 0.72 * p));
      const cx = x + 10 * Math.sin(alpha);
      const cy = y - 10 * Math.cos(alpha);
      return <g>
        <path d={`M91 195 V${195-h} L${91+base} 195 Z`} fill="#152b46" stroke={track} strokeWidth="2" />
        <text x={72} y={195-h/2} fill="#fdba74" textAnchor="end">H</text>
        <text x={91+base/2} y={215} fill="#94a3b8" textAnchor="middle">base</text>
        {relatesToVertical ? (
          <g>
            <path d={`M${91 + arc * Math.cos(alpha)} ${195 - h + arc * Math.sin(alpha)} A${arc} ${arc} 0 0 1 91 ${195 - h + arc}`}
              fill="none" stroke="#fdba74" strokeWidth="1.5" />
            <text x="113" y={195 - h + 42} fill="#fdba74">{angle}°</text>
          </g>
        ) : (
          <g>
            <path d={`M${91 + base - arc} 195 A${arc} ${arc} 0 0 1 ${91 + base - arc * Math.cos(alpha)} ${195 - arc * Math.sin(alpha)}`}
              fill="none" stroke="#fdba74" strokeWidth="1.5" />
            <text x={111+base} y={194} fill="#fdba74">{angle}°</text>
          </g>
        )}
        <rect x={cx-11} y={cy-10} width="22" height="20" rx="3" fill="#a78bfa" transform={`rotate(${alpha * 180 / Math.PI} ${cx} ${cy})`} />
        {arrow(cx, cy, 0, 37, "P", weight)}
        {arrow(cx, cy, 36 * Math.sin(alpha), -36 * Math.cos(alpha), "N", reaction)}
      </g>;
    }
    if (family === "painter" || family === "chain") {
      const painter = family === "painter";
      const isolate = Math.min(3, Math.floor(p * 4));
      return painter ? <g>
        <path d="M145 85V39a24 24 0 0 1 48 0v108M109 147h121M145 85l-36 62M145 85l36 62" fill="none" stroke={track} strokeWidth="3" />
        <circle cx="169" cy="40" r="17" fill="#233854" stroke={track} />
        <rect x="110" y="149" width="120" height="23" rx="4" fill={isolate === 1 ? "#2f837a" : "#294467"} />
        <path d="M162 147v-30l31-11" stroke={isolate === 0 ? "#5eead4" : "#a78bfa"} strokeWidth="8" fill="none" strokeLinecap="round" />
        <circle cx="162" cy="100" r="8" fill="#a78bfa" />
        {arrow(193, 108, 0, -48, "T", reaction)}
        {arrow(128, 145, 0, -34, "T", reaction)}
        {arrow(161, 128, 0, 56, "P pintor", weight)}
        {arrow(224, 164, 0, 33, "P plataforma", weight)}
        {isolate === 0 && arrow(151, 140, -24, -24, "N ↑", "#60a5fa")}
        {isolate === 1 && arrow(198, 153, 0, 51, "N ↓", "#60a5fa")}
        <text x="287" y="65" fill="#cbd5e1">{["Pintor", "Plataforma", "Corda", "Conjunto"][isolate]}</text>
      </g> : <g>
        {[64, 119, 174].map((y, i) => (
          <g key={y}>
            <rect x="191" y={y-23} width="24" height="46" rx="11" fill="none" stroke={i === isolate ? reaction : track} strokeWidth="4" />
            <text x="145" y={y+5} fill="#cbd5e1" textAnchor="end">m{"₁₂₃"[i]} = {parameters[`m${i+1}`] ?? [1,2,1][i]} kg</text>
            {arrow(215, y, 39, 25, "P" + "₁₂₃"[i], weight)}
          </g>
        ))}
        {arrow(203, 42, 0, -28, "F", reaction)}
      </g>;
    }
    const cx = 210;
    const cy = family === "pendulum" ? 40 : 120;
    const r = 75;
    const radius = parameters.radius ?? 2;
    const ratio = (parameters.startHeight ?? (family === "loop" ? 2 * radius : radius)) / radius;
    const detach = family === "dome" ? Math.acos(2 / 3)
      : family === "loop" && ratio < 2.5 ? Math.acos(2 * (ratio - 1) / 3) : 0;
    const angle = atReference && Number.isFinite(parameters.angle) ? parameters.angle * Math.PI / 180
      : family === "dome" ? p * Math.PI / 2
      : family === "loop" ? Math.PI * (1 - 2 * p)
      : Math.PI * (p - 0.5);
    const beyond = family === "dome" ? Math.max(0, angle - detach)
      : family === "loop" && detach > 0 ? Math.max(0, detach - angle) : 0;
    const theta = beyond > 0 ? detach : angle;
    const top = family === "loop" || family === "dome";
    const sx = Math.sin(theta);
    const sy = Math.cos(theta) * (top ? -1 : 1);
    const tangentX = Math.cos(theta) * (family === "loop" ? -1 : 1);
    const tangentY = Math.sin(theta) * (family === "loop" ? -1 : 1);
    // Scale the free-flight interval by √(R/g) so the diagram is independent of pixel scale.
    const flightTime = Math.min(beyond, 1.85);
    const releaseSpeed = Math.sqrt(Math.max(0, Math.cos(detach)));
    const travel = flightTime * releaseSpeed * r;
    const x = cx + r * sx + tangentX * travel;
    const y = cy + r * sy + tangentY * travel + r * flightTime ** 2 / 2;
    const cos = Math.cos(theta);
    const supportScale = family === "dome" ? Math.max(0, 3 * cos - 2)
      : family === "loop" ? Math.max(0, 2 * (ratio - 1) - 3 * cos) / (2 * ratio + 1)
      : Math.max(0, cos);
    const reactionSign = family === "dome" ? 1 : -1;
    return <g>
      <path d={family === "loop" ? `M${cx} ${cy-r}a${r} ${r} 0 1 0 0 ${2*r}a${r} ${r} 0 1 0 0 -${2*r}`
        : `M${cx-r} ${cy}A${r} ${r} 0 0 ${top ? 1 : 0} ${cx+r} ${cy}`}
        fill="none" stroke={family === "pendulum" ? "#37506d" : track} strokeWidth={family === "pendulum" ? 1 : 3} strokeDasharray={family === "pendulum" ? "4 5" : undefined} />
      <line x1={cx} y1={cy} x2={cx} y2={cy + (top ? -r : r)} stroke={track} strokeDasharray="5 5" />
      {beyond === 0 && <line x1={cx} y1={cy} x2={x} y2={y} stroke="#a78bfa" strokeWidth={family === "pendulum" ? 2.5 : 1} />}
      {atReference && beyond === 0 && <text x={x + 14} y={y - 10} fill="#f8fafc" fontSize="14">A</text>}
      <circle cx={cx} cy={cy} r="3" fill="#a78bfa" />
      {y < 230 && <g>
        <circle cx={x} cy={y} r="8" fill="#f8fafc" />
        {arrow(x, y, 0, 31, "P", weight)}
        {beyond === 0 && supportScale > 0.03 && arrow(x, y, reactionSign * sx * 43 * supportScale, reactionSign * sy * 43 * supportScale, family === "pendulum" ? "T" : "N", reaction)}
      </g>}
      {beyond > 0 && <text x="22" y="29" fill="#fdba74">Contato perdido · N = 0</text>}
      {family === "loop" && beyond === 0 && supportScale < 0.001 && <text x="22" y="29" fill="#fdba74">Limite do contato · N = 0</text>}
    </g>;
  }
  return <svg viewBox="0 0 420 230" role="img" aria-label={`Diagrama de ${family === "kinematics" ? "trajetória e coordenadas" : "movimento, geometria e forças"}`} width="100%" height="100%">
    <defs>
      <marker id={uid} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10Z" fill="context-stroke" />
      </marker>
    </defs>
    {drawing()}
  </svg>;
}
