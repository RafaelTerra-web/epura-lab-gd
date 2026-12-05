"use client";

import React from "react";
import type { PhysicsVideoEpisode, PhysicsVideoSceneCue } from "@/lib/physics-video-episodes";
import {
  BOLT_AVG_SPEED,
  BOLT_TOTAL_TIME,
  binomialExpansionRows,
  boltPosition,
  boltVelocity,
  fastStarterPosition,
  ghostBoltPosition,
} from "@/lib/physics-math";
import { SvgSprinterSprite } from "./AnimatedSprinter";
import { PhysicsP1VideoScene } from "./PhysicsP1VideoScene";

function SceneBackdrop({
  href,
  opacity = 0.24,
  t,
  uid,
}: {
  href: string;
  opacity?: number;
  t: number;
  uid: string;
}) {
  const scale = 1.02 + 0.06 * Math.max(0, Math.min(1, t));
  const panX = -14 * Math.max(0, Math.min(1, t));
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`clip-${uid}`}>
          <rect x="0" y="0" width="960" height="540" />
        </clipPath>
        <linearGradient id={`vig-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#060B17" stopOpacity="0.68" />
          <stop offset="50%" stopColor="#060B17" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#060B17" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#clip-${uid})`}>
        <g
          transform={`translate(${480 + panX}, 270) scale(${scale.toFixed(4)}) translate(-480, -270)`}
          opacity={opacity}
        >
          <image
            href={href}
            x="0"
            y="0"
            width="960"
            height="540"
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
        <rect width="960" height="540" fill={`url(#vig-${uid})`} />
      </g>
    </g>
  );
}

const EPISODE_BACKDROP: Record<string, { href: string; opacity: number }> = {
  "fis-ep01": { href: "/illustrations/physics/reference-avenue.webp", opacity: 0.28 },
  "fis-ep02": { href: "/illustrations/physics/bolt-stadium.webp", opacity: 0.34 },
  "fis-ep03": { href: "/illustrations/physics/pascal-studio.webp", opacity: 0.26 },
  "fis-ep04": { href: "/illustrations/physics/pascal-studio.webp", opacity: 0.28 },
  "fis-ep05": { href: "/illustrations/physics/pascal-studio.webp", opacity: 0.24 },
  "fis-ep06": { href: "/illustrations/physics/pascal-studio.webp", opacity: 0.24 },
  "fis-ep07": { href: "/illustrations/physics/two-lamps-lab.webp", opacity: 0.30 },
  "fis-ep08": { href: "/illustrations/physics/projectile-parabola.webp", opacity: 0.28 },
  "fis-ep09": { href: "/illustrations/physics/projectile-parabola.webp", opacity: 0.26 },
};

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function easeOut(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / Math.max(1e-4, e1 - e0));
  return t * t * (3 - 2 * t);
}

interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function mapXY(
  x: number,
  y: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  box: BoxRect
) {
  return {
    px: box.x + ((x - xMin) / (xMax - xMin)) * box.w,
    py: box.y + box.h - ((y - yMin) / (yMax - yMin)) * box.h,
  };
}

function buildCurve(
  fn: (x: number) => number | null,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  progress: number,
  box: BoxRect,
  steps = 120
): string {
  const maxStep = Math.max(1, Math.floor(steps * clamp01(progress)));
  const segs: string[] = [];
  let prevValid = false;
  for (let i = 0; i <= maxStep; i++) {
    const x = xMin + (i / steps) * (xMax - xMin);
    const y = fn(x);
    const ok = y !== null && Number.isFinite(y) && y >= yMin - 2 && y <= yMax + 2;
    if (!ok) {
      prevValid = false;
      continue;
    }
    const { px, py } = mapXY(x, y!, xMin, xMax, yMin, yMax, box);
    segs.push(`${prevValid ? "L" : "M"} ${px.toFixed(1)} ${py.toFixed(1)}`);
    prevValid = true;
  }
  return segs.join(" ");
}

function PlotPanel({
  box,
  xMin,
  xMax,
  yMin,
  yMax,
  xLabel = "t",
  yLabel = "x",
  clipId,
}: {
  box: BoxRect;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLabel?: string;
  yLabel?: string;
  clipId: string;
}) {
  const o = mapXY(0, 0, xMin, xMax, yMin, yMax, box);
  const axisX = Math.max(box.y + 16, Math.min(box.y + box.h - 20, o.py));
  const axisY = Math.max(box.x + 28, Math.min(box.x + box.w - 20, o.px));
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={box.x + 2} y={box.y + 2} width={box.w - 4} height={box.h - 4} rx="14" />
        </clipPath>
      </defs>
      <rect
        x={box.x}
        y={box.y}
        width={box.w}
        height={box.h}
        rx="16"
        fill="#0A1324"
        stroke="rgba(148,163,184,0.22)"
        strokeWidth="1.5"
      />
      {[0.25, 0.5, 0.75].map((f) => (
        <g key={f}>
          <line
            x1={box.x + f * box.w}
            y1={box.y + 8}
            x2={box.x + f * box.w}
            y2={box.y + box.h - 8}
            stroke="rgba(148,163,184,0.08)"
          />
          <line
            x1={box.x + 8}
            y1={box.y + f * box.h}
            x2={box.x + box.w - 8}
            y2={box.y + f * box.h}
            stroke="rgba(148,163,184,0.08)"
          />
        </g>
      ))}
      <line x1={box.x + 14} y1={axisX} x2={box.x + box.w - 14} y2={axisX} stroke="#64748B" strokeWidth="1.4" />
      <line x1={axisY} y1={box.y + 14} x2={axisY} y2={box.y + box.h - 14} stroke="#64748B" strokeWidth="1.4" />
      <text x={box.x + box.w - 18} y={axisX - 7} textAnchor="end" fontSize="12" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
        {xLabel}
      </text>
      <text x={axisY + 8} y={box.y + 22} fontSize="12" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
        {yLabel}
      </text>
    </g>
  );
}

function Card({
  x,
  y,
  w,
  h,
  accent = "#F97316",
  title,
  opacity = 1,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  accent?: string;
  title?: string;
  opacity?: number;
}) {
  return (
    <g opacity={opacity}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="16"
        fill="rgba(13,22,40,0.9)"
        stroke={`${accent}55`}
        strokeWidth="1.5"
      />
      {title && (
        <text
          x={x + 16}
          y={y + 25}
          fontSize="11.5"
          fontWeight="800"
          fill={accent}
          fontFamily="var(--font-mono), monospace"
        >
          {title}
        </text>
      )}
    </g>
  );
}

function VectorArrow({
  x1,
  y1,
  x2,
  y2,
  color,
  width = 3,
  label,
  labelDx = 8,
  labelDy = -6,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width?: number;
  label?: string;
  labelDx?: number;
  labelDy?: number;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return null;
  const ang = Math.atan2(dy, dx);
  const head = Math.min(12, Math.max(7, len * 0.25));
  const lx1 = x2 - head * Math.cos(ang - 0.45);
  const ly1 = y2 - head * Math.sin(ang - 0.45);
  const lx2 = x2 - head * Math.cos(ang + 0.45);
  const ly2 = y2 - head * Math.sin(ang + 0.45);
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${lx1},${ly1} ${lx2},${ly2}`} fill={color} />
      {label && (
        <text
          x={x2 + labelDx}
          y={y2 + labelDy}
          fontSize="12.5"
          fontWeight="800"
          fill={color}
          fontFamily="var(--font-mono), monospace"
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function PhysicsMotionSceneCanvas({
  episode,
  scene,
  t,
}: {
  episode: PhysicsVideoEpisode;
  scene: PhysicsVideoSceneCue;
  t: number;
}) {
  if (episode.id.startsWith("fis-p1-")) return <PhysicsP1VideoScene scene={scene} progress={t} />;
  const backdrop = EPISODE_BACKDROP[episode.id];
  const opacity =
    episode.id === "fis-ep01" && scene.id === "ref-frame"
      ? 0.38
      : episode.id === "fis-ep07" && scene.id !== "two-lamps"
        ? 0.20
        : backdrop?.opacity ?? 0.24;

  return (
    <g>
      {backdrop && (
        <SceneBackdrop
          href={backdrop.href}
          opacity={opacity}
          t={t}
          uid={`${episode.id}-${scene.id}`}
        />
      )}
      {renderPhysicsSceneBody(episode, scene, t)}
    </g>
  );
}

function renderPhysicsSceneBody(
  episode: PhysicsVideoEpisode,
  scene: PhysicsVideoSceneCue,
  t: number
) {
  const ep = episode.id;
  const sc = scene.id;
  const p = easeOut(t);

  /* ==================== EP 01: MOVIMENTO, POSIÇÃO & VELOCIDADE MÉDIA ==================== */
  if (ep === "fis-ep01") {
    if (sc === "ref-frame") {
      const busX = 115 + 470 * smooth(0.08, 0.92, t);
      return (
        <g>
          <Card x={36} y={78} w={888} h={246} accent="#F97316" title="REFERENCIAL: REPOUSO vs MOVIMENTO AO MESMO TEMPO" />
          {/* Transparent Road Lane inside Card over the Rio avenue illustration */}
          <rect x={56} y={266} width={848} height={38} rx="8" fill="rgba(15,23,42,0.82)" stroke="rgba(249,115,22,0.28)" />
          <line x1={68} y1={285} x2={890} y2={285} stroke="#F59E0B" strokeWidth="2" strokeDasharray="16 14" />

          {/* Animated Sprite Bus + Inside Frame Labels */}
          <g transform={`translate(${busX}, 150)`}>
            {/* Speed wind lines behind bus */}
            {[0, 1, 2].map((i) => (
              <line
                key={i}
                x1={-16 - i * 10}
                y1={42 + i * 18}
                x2={6 - i * 6}
                y2={42 + i * 18}
                stroke="#38BDF8"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity={0.35 + 0.35 * Math.sin(t * 14 + i)}
              />
            ))}
            <image
              href="/sprites/bus-motion/bus.png"
              x="0"
              y="12"
              width="210"
              height="118"
              preserveAspectRatio="xMidYMid meet"
            />
            <rect x="26" y="-2" width="158" height="22" rx="11" fill="rgba(15,23,42,0.9)" stroke="#2DD4BF" strokeWidth="1.2" />
            <text x="105" y="13" textAnchor="middle" fontSize="10" fill="#5EEAD4" fontWeight="800" fontFamily="var(--font-mono), monospace">
              Você ↔ Motorista: Δx = 0
            </text>
          </g>

          {/* Sidewalk Observer */}
          <g transform="translate(88, 206)">
            <circle cx="0" cy="0" r="11" fill="#F43F5E" stroke="#FFF" strokeWidth="1.5" />
            <line x1="0" y1="11" x2="0" y2="42" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" />
            <text x="0" y="-16" textAnchor="middle" fontSize="10" fill="#FDA4AF" fontWeight="800">Calçada (O = 0)</text>
          </g>

          {/* Bottom Comparison Cards */}
          <Card x={36} y={336} w={432} h={84} accent="#2DD4BF" title="REFERENCIAL 1 · MOTORISTA" />
          <text x={54} y={385} fontSize="14" fontWeight="700" fill="#E2E8F0">
            Sua posição dentro do ônibus não muda → <tspan fill="#5EEAD4" fontWeight="800">REPOUSO (v = 0)</tspan>
          </text>
          <Card x={492} y={336} w={432} h={84} accent="#F97316" title="REFERENCIAL 2 · CALÇADA" />
          <text x={510} y={385} fontSize="14" fontWeight="700" fill="#E2E8F0">
            Sua coordenada x(t) dispara na avenida → <tspan fill="#FDBA74" fontWeight="800">v = 60 km/h</tspan>
          </text>
        </g>
      );
    }

    if (sc === "axis-dx") {
      const curPx = 364 + 336 * p;
      return (
        <g>
          <Card x={40} y={84} w={880} h={186} accent="#38BDF8" title="EIXO ORIENTADO x(t) & DESLOCAMENTO Δx = x₂ − x₁" />
          <line x1={90} y1={188} x2={860} y2={188} stroke="#64748B" strokeWidth="3" />
          <polygon points="870,188 852,180 852,196" fill="#38BDF8" />
          <text x={872} y={175} textAnchor="end" fontSize="13" fontWeight="800" fill="#38BDF8" fontFamily="var(--font-mono), monospace">+x (m)</text>
          {[-20, 0, 20, 40, 60, 80, 100].map((m, idx) => {
            const px = 140 + idx * 112;
            return (
              <g key={m}>
                <line x1={px} y1={180} x2={px} y2={196} stroke={m === 0 ? "#F59E0B" : "#94A3B8"} strokeWidth={m === 0 ? 3 : 1.6} />
                <text x={px} y={216} textAnchor="middle" fontSize="12" fontWeight="700" fill={m === 0 ? "#FDE68A" : "#94A3B8"} fontFamily="var(--font-mono), monospace">
                  {m === 0 ? "0 (Origem)" : `${m}m`}
                </text>
              </g>
            );
          })}
          {/* x1 at 20m (px=364), x2 moving to 80m (px=700) */}
          <circle cx={364} cy={188} r="9" fill="#2DD4BF" />
          <text x={364} y={162} textAnchor="middle" fontSize="12" fontWeight="800" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">x₁ = 20m</text>

          <circle cx={curPx} cy={188} r="11" fill="#F97316" stroke="#FFF" strokeWidth="2" />
          <text x={curPx} y={142} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#FDBA74" fontFamily="var(--font-mono), monospace">
            x₂ = {Math.round(20 + 60 * p)}m
          </text>
          {curPx > 372 && (
            <VectorArrow
              x1={364}
              y1={242}
              x2={curPx}
              y2={242}
              color="#F59E0B"
              width={3.5}
              label={`Δx = +${Math.round(60 * p)} m`}
              labelDx={-Math.min(180, (curPx - 364) * 0.5) - 44}
              labelDy={-8}
            />
          )}

          <Card x={40} y={288} w={880} h={130} accent="#F59E0B" title="REGRA DE OURO: DELTA SEMPRE = FINAL − INICIAL" />
          <text x={480} y={352} textAnchor="middle" fontSize="24" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">
            Δx = x(t₂) − x(t₁) = 80 − 20 = +60 m
          </text>
          <text x={480} y={388} textAnchor="middle" fontSize="14.5" fill="#CBD5E1">
            Se fosse de 80 m para 20 m, Δx seria NEGATIVO (−60 m): sentido contrário ao eixo!
          </text>
        </g>
      );
    }

    if (sc === "xt-graph") {
      const box = { x: 46, y: 84, w: 540, h: 332 };
      const curT = 4 * p;
      const fn = (x: number) => 0.25 * x * x;
      const path = buildCurve(fn, 0, 4, 0, 4.5, p, box);
      const pt = mapXY(curT, fn(curT), 0, 4, 0, 4.5, box);
      return (
        <g>
          <PlotPanel box={box} xMin={0} xMax={4} yMin={0} yMax={4.5} xLabel="tempo t (s)" yLabel="posição x (m)" clipId="ep1xt" />
          <path d={path} fill="none" stroke="#F97316" strokeWidth="3.8" clipPath="url(#ep1xt)" />
          <line x1={pt.px} y1={box.y + box.h - 20} x2={pt.px} y2={pt.py} stroke="#38BDF8" strokeDasharray="4 4" strokeWidth="1.5" />
          <line x1={box.x + 28} y1={pt.py} x2={pt.px} y2={pt.py} stroke="#2DD4BF" strokeDasharray="4 4" strokeWidth="1.5" />
          <circle cx={pt.px} cy={pt.py} r="8" fill="#FDE68A" stroke="#F97316" strokeWidth="2.5" />

          <Card x={608} y={84} w={314} h={332} accent="#38BDF8" title="NÃO CONFUNDA!" />
          <text x={628} y={140} fontSize="14.5" fontWeight="800" fill="#F8FAFC">Curva x(t) ≠ Estrada curva!</text>
          <text x={628} y={170} fontSize="13" fill="#CBD5E1">Mesmo numa pista 100% RETA,</text>
          <text x={628} y={190} fontSize="13" fill="#CBD5E1">o gráfico fica curvo quando a</text>
          <text x={628} y={210} fontSize="13" fill="#CBD5E1">velocidade muda no tempo.</text>
          <rect x={628} y={238} width={274} height={86} rx="12" fill="rgba(56,189,248,0.12)" stroke="rgba(56,189,248,0.35)" />
          <text x={765} y={272} textAnchor="middle" fontSize="16" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            t = {curT.toFixed(1)} s → x = {fn(curT).toFixed(1)}
          </text>
          <text x={765} y={302} textAnchor="middle" fontSize="12.5" fill="#CBD5E1">Cada ponto = 1 frame do filme</text>
        </g>
      );
    }

    // vmed-secant
    const box = { x: 46, y: 84, w: 540, h: 332 };
    const fn = (x: number) => 0.3 * x * x;
    const path = buildCurve(fn, 0, 4, 0, 5, 1, box);
    const p1 = mapXY(1, fn(1), 0, 4, 0, 5, box);
    const t2 = 1 + 2.5 * smooth(0.15, 0.8, t);
    const p2 = mapXY(t2, fn(t2), 0, 4, 0, 5, box);
    const vmed = (fn(t2) - fn(1)) / Math.max(0.1, t2 - 1);
    return (
      <g>
        <PlotPanel box={box} xMin={0} xMax={4} yMin={0} yMax={5} xLabel="t (s)" yLabel="x (m)" clipId="ep1sec" />
        <path d={path} fill="none" stroke="#38BDF8" strokeWidth="3.2" clipPath="url(#ep1sec)" />
        {/* Triangle Δx and Δt */}
        <line x1={p1.px} y1={p1.py} x2={p2.px} y2={p1.py} stroke="#2DD4BF" strokeWidth="2.4" strokeDasharray="5 4" />
        <line x1={p2.px} y1={p1.py} x2={p2.px} y2={p2.py} stroke="#F59E0B" strokeWidth="2.4" strokeDasharray="5 4" />
        <line x1={p1.px} y1={p1.py} x2={p2.px} y2={p2.py} stroke="#F97316" strokeWidth="3.5" />
        <circle cx={p1.px} cy={p1.py} r="7" fill="#2DD4BF" />
        <circle cx={p2.px} cy={p2.py} r="7" fill="#F97316" />
        <text x={(p1.px + p2.px) / 2} y={p1.py + 18} textAnchor="middle" fontSize="12" fontWeight="800" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">Δt</text>
        <text x={p2.px + 10} y={(p1.py + p2.py) / 2} fontSize="12" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">Δx</text>

        <Card x={608} y={84} w={314} h={332} accent="#F97316" title="INCLINAÇÃO DA SECANTE" />
        <text x={765} y={165} textAnchor="middle" fontSize="22" fontWeight="800" fill="#FDBA74" fontFamily="var(--font-mono), monospace">
          v_méd = Δx / Δt
        </text>
        <text x={765} y={208} textAnchor="middle" fontSize="18" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
          = {vmed.toFixed(2)} m/s
        </text>
        <text x={630} y={265} fontSize="13.5" fill="#CBD5E1">• Liga dois pontos por fora/dentro</text>
        <text x={630} y={292} fontSize="13.5" fill="#CBD5E1">• Mede a média do intervalo</text>
        <text x={630} y={322} fontSize="13.5" fontWeight="800" fill="#FDE68A">• Mas esconde o meio da viagem!</text>
      </g>
    );
  }

  /* ==================== EP 02: USAIN BOLT NOS 100 METROS ==================== */
  if (ep === "fis-ep02") {
    const curT =
      sc === "bolt-start-20m"
        ? 3.1 * smooth(0.05, 0.9, t)
        : sc === "bolt-surge-80m"
          ? 2.88 + 5.5 * smooth(0.05, 0.92, t)
          : BOLT_TOTAL_TIME * smooth(0.05, 0.92, t);

    const xBolt = boltPosition(curT);
    const vBolt = boltVelocity(curT);
    const xFast = fastStarterPosition(curT);
    const xGhost = ghostBoltPosition(curT);
    const kmhBolt = vBolt * 3.6;

    const trackX = 68;
    const trackW = 824;
    const runStart = trackX + 34;
    const runSpan = trackW - 92;
    const mapM = (m: number) => runStart + (m / 100) * runSpan;

    return (
      <g>
        <Card x={36} y={76} w={888} h={216} accent="#F59E0B" title={`PISTA OLÍMPICA BERLIM 2009 · t = ${curT.toFixed(2)} s / 9,58 s`} />
        {/* Track lanes */}
        <rect x={trackX} y={118} width={trackW} height={154} rx="10" fill="rgba(124,45,18,0.86)" stroke="rgba(251,191,36,0.35)" />
        <line x1={trackX} y1={169} x2={trackX + trackW} y2={169} stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />
        <line x1={trackX} y1={220} x2={trackX + trackW} y2={220} stroke="rgba(255,255,255,0.22)" strokeWidth="1.4" />
        {[0, 20, 40, 60, 80, 100].map((m) => (
          <g key={m}>
            <line
              x1={mapM(m)}
              y1={118}
              x2={mapM(m)}
              y2={272}
              stroke={m === 20 || m === 80 ? "#FDE68A" : "rgba(255,255,255,0.25)"}
              strokeWidth={m === 20 || m === 80 || m === 100 ? 2.2 : 1}
              strokeDasharray={m === 20 || m === 80 ? "4 3" : undefined}
            />
            <text x={mapM(m)} y={286} textAnchor="middle" fontSize="11" fontWeight="800" fill={m === 20 || m === 80 ? "#FDE68A" : "#94A3B8"} fontFamily="var(--font-mono), monospace">
              {m}m
            </text>
          </g>
        ))}

        {/* Lane 1: Usain Bolt (Animated 4-Frame Sprinter Sprite) */}
        <text x={trackX + trackW - 10} y={134} textAnchor="end" fontSize="10" fontWeight="800" fill="#FDE68A" opacity={xBolt > 66 ? 0.28 : 0.92}>
          RAIA 1 · USAIN BOLT (REAL)
        </text>
        <line x1={runStart} y1={150} x2={mapM(xBolt)} y2={150} stroke="#F59E0B" strokeWidth="4.5" strokeOpacity="0.45" />
        <SvgSprinterSprite
          x={mapM(xBolt)}
          y={150}
          size={44}
          frameIdx={Math.floor(xBolt * 0.9)}
          variant="bolt"
        />
        <text x={Math.min(trackX + trackW - 10, mapM(xBolt) + 22)} y={154} fontSize="11" fontWeight="800" fill="#FEF08A" fontFamily="var(--font-mono), monospace">
          {xBolt.toFixed(1)}m
        </text>

        {/* Lane 2: Fast Starter */}
        <text x={trackX + trackW - 10} y={185} textAnchor="end" fontSize="10" fontWeight="800" fill="#7DD3FC" opacity={xFast > 66 ? 0.28 : 0.92}>
          RAIA 2 · LARGADOR EXPLOSIVO (9,92s)
        </text>
        <line x1={runStart} y1={201} x2={mapM(xFast)} y2={201} stroke="#38BDF8" strokeWidth="3.5" strokeOpacity="0.35" />
        <SvgSprinterSprite
          x={mapM(xFast)}
          y={201}
          size={42}
          frameIdx={Math.floor(xFast * 0.9)}
          variant="rival"
        />
        <text x={Math.min(trackX + trackW - 10, mapM(xFast) + 21)} y={205} fontSize="11" fontWeight="700" fill="#BAE6FD" fontFamily="var(--font-mono), monospace">
          {xFast.toFixed(1)}m
        </text>

        {/* Lane 3: Ghost Bolt (constant avg speed) */}
        <text x={trackX + trackW - 10} y={236} textAnchor="end" fontSize="10" fontWeight="800" fill="#5EEAD4" opacity={xGhost > 66 ? 0.28 : 0.92}>
          RAIA 3 · &ldquo;BOLT FANTASMA&rdquo; (v_méd = 10,44 m/s FIXO)
        </text>
        <line x1={runStart} y1={252} x2={mapM(xGhost)} y2={252} stroke="#2DD4BF" strokeWidth="3" strokeDasharray="5 4" strokeOpacity="0.45" />
        <SvgSprinterSprite
          x={mapM(xGhost)}
          y={252}
          size={42}
          frameIdx={Math.floor(xGhost * 0.9)}
          variant="ghost"
        />
        <text x={Math.min(trackX + trackW - 10, mapM(xGhost) + 21)} y={256} fontSize="11" fontWeight="700" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">
          {xGhost.toFixed(1)}m
        </text>

        {/* Bottom Telemetry Cards */}
        <Card x={36} y={308} w={286} h={114} accent="#F59E0B" title="VELOCÍMETRO DO BOLT AGORA" />
        <text x={179} y={366} textAnchor="middle" fontSize="27" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          {vBolt.toFixed(2)} m/s
        </text>
        <text x={179} y={396} textAnchor="middle" fontSize="14" fontWeight="700" fill="#FDBA74" fontFamily="var(--font-mono), monospace">
          ({kmhBolt.toFixed(1)} km/h)
        </text>

        <Card x={338} y={308} w={286} h={114} accent="#2DD4BF" title="MÉDIA FIXA (100 / 9,58)" />
        <text x={481} y={366} textAnchor="middle" fontSize="27" fontWeight="800" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">
          {BOLT_AVG_SPEED.toFixed(2)} m/s
        </text>
        <text x={481} y={396} textAnchor="middle" fontSize="13.5" fill="#CBD5E1">
          (37,6 km/h o tempo TODO!)
        </text>

        <Card x={640} y={308} w={284} h={114} accent="#EF4444" title="VEREDITO NA PISTA" />
        <text x={782} y={360} textAnchor="middle" fontSize="15.5" fontWeight="800" fill="#F8FAFC">
          {xBolt < xFast - 0.1
            ? "Bolt ATRÁS no início!"
            : xBolt > xFast + 0.1
              ? "Bolt PASSOU TODOS!"
              : "Lado a lado na pista!"}
        </text>
        <text x={782} y={390} textAnchor="middle" fontSize="12.5" fill="#FDA4AF" fontFamily="var(--font-mono), monospace">
          Diferença p/ Fantasma: {(xBolt - xGhost).toFixed(1)}m
        </text>
      </g>
    );
  }

  /* ==================== EP 03: Δt → 0 E EXEMPLO x = t³ ==================== */
  if (ep === "fis-ep03") {
    if (sc === "slice-time") {
      const slices = [
        { lbl: "Janela Δt = 9,58 s (Prova inteira)", dt: "9,58 s", val: "10,44 m/s", w: 420 },
        { lbl: "Janela Δt = 1,00 s (Entre 60–70m)", dt: "1,00 s", val: "12,18 m/s", w: 230 },
        { lbl: "Janela Δt = 0,10 s (Perto de 70m)", dt: "0,10 s", val: "12,34 m/s", w: 120 },
        { lbl: "Limite Δt → 0 (Velocímetro exato!)", dt: "0,001 s", val: "12,37 m/s", w: 44 },
      ];
      const activeIdx = Math.min(3, Math.floor(t * 4));
      return (
        <g>
          <Card x={42} y={82} w={876} h={338} accent="#38BDF8" title="FATIANDO O TEMPO: QUANTO MENOR Δt, MAIS FIEL A VELOCIDADE" />
          {slices.map((s, i) => {
            const y = 130 + i * 64;
            const active = i <= activeIdx;
            const glow = i === activeIdx;
            return (
              <g key={s.dt} opacity={active ? 1 : 0.25}>
                <rect
                  x={70}
                  y={y}
                  width={820}
                  height={50}
                  rx="12"
                  fill={glow ? "rgba(56,189,248,0.16)" : "rgba(15,23,42,0.75)"}
                  stroke={glow ? "#38BDF8" : "rgba(148,163,184,0.2)"}
                  strokeWidth={glow ? 2 : 1}
                />
                <text x={92} y={y + 30} fontSize="14" fontWeight="700" fill="#E2E8F0">{s.lbl}</text>
                <rect x={440} y={y + 18} width={s.w * 0.55} height={14} rx="7" fill={i === 3 ? "#F59E0B" : "#38BDF8"} />
                <text x={866} y={y + 31} textAnchor="end" fontSize="15" fontWeight="800" fill={i === 3 ? "#FDE68A" : "#7DD3FC"} fontFamily="var(--font-mono), monospace">
                  {s.val}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    if (sc === "secant-to-tangent") {
      const box = { x: 46, y: 84, w: 540, h: 332 };
      const fn = (x: number) => 0.16 * x * x * x;
      const path = buildCurve(fn, 0, 3.2, 0, 5.2, 1, box);
      const t0 = 1.6;
      const dt = 1.35 * (1 - smooth(0.1, 0.9, t)) + 0.04;
      const p1 = mapXY(t0, fn(t0), 0, 3.2, 0, 5.2, box);
      const p2 = mapXY(t0 + dt, fn(t0 + dt), 0, 3.2, 0, 5.2, box);
      const slope = (fn(t0 + dt) - fn(t0)) / dt;
      // Extend line
      const dx = p2.px - p1.px;
      const dy = p2.py - p1.py;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;
      return (
        <g>
          <PlotPanel box={box} xMin={0} xMax={3.2} yMin={0} yMax={5.2} xLabel="t" yLabel="x(t) = t³" clipId="ep3tan" />
          <path d={path} fill="none" stroke="#38BDF8" strokeWidth="3.5" clipPath="url(#ep3tan)" />
          <line
            x1={p1.px - ux * 160}
            y1={p1.py - uy * 160}
            x2={p1.px + ux * 220}
            y2={p1.py + uy * 220}
            stroke={dt < 0.15 ? "#10B981" : "#F59E0B"}
            strokeWidth="3"
            clipPath="url(#ep3tan)"
          />
          <circle cx={p1.px} cy={p1.py} r="7.5" fill="#F97316" stroke="#FFF" strokeWidth="2" />
          <circle cx={p2.px} cy={p2.py} r="6.5" fill="#38BDF8" stroke="#FFF" strokeWidth="1.5" />

          <Card x={608} y={84} w={314} h={332} accent={dt < 0.15 ? "#10B981" : "#F59E0B"} title="SECANTE → TANGENTE" />
          <text x={765} y={162} textAnchor="middle" fontSize="22" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            Δt = {dt.toFixed(2)} s
          </text>
          <text x={765} y={208} textAnchor="middle" fontSize="18" fontWeight="800" fill={dt < 0.15 ? "#6EE7B7" : "#FDE68A"} fontFamily="var(--font-mono), monospace">
            inclinação = {slope.toFixed(2)}
          </text>
          <text x={765} y={264} textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#E2E8F0">
            {dt < 0.15 ? "🎯 VIROU TANGENTE EXATA!" : "O ponto Q desliza para P..."}
          </text>
          <text x={765} y={310} textAnchor="middle" fontSize="13" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
            v(t) = inclinação da tangente
          </text>
        </g>
      );
    }

    if (sc === "zero-over-zero") {
      const step2 = smooth(0.28, 0.55, t);
      const step3 = smooth(0.58, 0.88, t);
      return (
        <g>
          <Card x={44} y={86} w={418} h={330} accent="#EF4444" title="PROIBIDO: SUBSTITUIR Δt = 0 ANTES" />
          <text x={253} y={180} textAnchor="middle" fontSize="22" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
            [ x(t + 0) − x(t) ] / 0
          </text>
          <text x={253} y={252} textAnchor="middle" fontSize="54" fontWeight="800" fill="#EF4444" fontFamily="var(--font-mono), monospace">
            0 / 0
          </text>
          <text x={253} y={318} textAnchor="middle" fontSize="16" fontWeight="800" fill="#FECACA">
            INDETERMINAÇÃO! Trava a conta!
          </text>

          <Card x={498} y={86} w={418} h={330} accent="#10B981" title="JEITO CERTO: FATORA E CORTA Δt!" />
          <text x={707} y={162} textAnchor="middle" fontSize="18" fontWeight="700" fill="#CBD5E1" fontFamily="var(--font-mono), monospace">
            1. Mantém Δt ≠ 0
          </text>
          <text x={707} y={220} textAnchor="middle" fontSize="19" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace" opacity={0.25 + 0.75 * step2}>
            2. Δt·( 3t² + ... ) / Δt
          </text>
          {step2 > 0.5 && (
            <line x1={600} y1={226} x2={630} y2={200} stroke="#F59E0B" strokeWidth="3.5" />
          )}
          <text x={707} y={292} textAnchor="middle" fontSize="22" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={step3}>
            3. Agora sim: Δt → 0 ⇒ 3t²!
          </text>
        </g>
      );
    }

    // cubic-board (Foto 2 da lousa!)
    const fadeTail = 1 - 0.68 * smooth(0.58, 0.9, t);
    return (
      <g>
        <Card x={40} y={82} w={880} h={338} accent="#38BDF8" title="QUADRO DA AULA 3 (FOTO 2): RESOLVENDO x = t³" />
        <text x={90} y={154} fontSize="20" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
          (t + Δt)³ − t³ = 3t²Δt + 3t(Δt)² + (Δt)³
        </text>
        <text x={90} y={224} fontSize="28" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">
          v_méd = <tspan fill="#6EE7B7">3t²</tspan>
        </text>
        {/* Vertical chalk divider bar just like the professor's photo! */}
        <line x1={276} y1={186} x2={276} y2={252} stroke="#F59E0B" strokeWidth="3.5" />
        <text x={294} y={224} fontSize="26" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace" opacity={fadeTail}>
          + 3t·Δt + Δt²
        </text>
        {t > 0.65 && (
          <text x={392} y={266} fontSize="14" fontWeight="800" fill="#F43F5E" fontFamily="var(--font-mono), monospace">
            ↓ zeram quando Δt → 0!
          </text>
        )}

        <rect x={90} y={296} width={780} height={88} rx="14" fill="rgba(16,185,129,0.12)" stroke="#10B981" strokeWidth="2" />
        <text x={480} y={348} textAnchor="middle" fontSize="26" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          v = lim(Δt→0) (3t² + 3tΔt + Δt²) = 3t²
        </text>
      </g>
    );
  }

  /* ==================== EP 04: TRIÂNGULO DE PASCAL & PROVA x = tⁿ → n tⁿ⁻¹ ==================== */
  if (ep === "fis-ep04") {
    if (sc === "pascal-ladder") {
      const rows = binomialExpansionRows(5);
      return (
        <g>
          <Card x={36} y={76} w={888} h={348} accent="#A855F7" title="FOTO 1 DA LOUSA: ESCADA DE NEWTON-PASCAL (t + Δt)ⁿ" />
          {rows.map((r, idx) => {
            const visible = smooth(idx * 0.12, idx * 0.12 + 0.18, t);
            const y = 132 + idx * 50;
            return (
              <g key={r.n} opacity={visible}>
                <text x={60} y={y} fontSize="17" fontWeight="800" fill="#C4B5FD" fontFamily="var(--font-mono), monospace">
                  {r.lhs} =
                </text>
                <text x={182} y={y} fontSize="15.5" fontWeight="600" fill="#CBD5E1" fontFamily="var(--font-mono), monospace">
                  {r.rhs}
                </text>
                {r.n >= 1 && (
                  <rect
                    x={735}
                    y={y - 22}
                    width={164}
                    height={30}
                    rx="8"
                    fill="rgba(168,85,247,0.22)"
                    stroke="#A855F7"
                  />
                )}
                <text x={817} y={y - 2} textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
                  {r.n === 0 ? "const → 0" : `2º termo: ${r.derivativeTerm}·Δt`}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    if (sc === "cancel-t4") {
      const cut = smooth(0.45, 0.72, t);
      return (
        <g>
          <Card x={42} y={82} w={876} h={338} accent="#A855F7" title="FOTO 2 DA LOUSA: PROVA COMPLETA COM x = t⁴" />
          <text x={72} y={150} fontSize="22" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
            v_méd = [ (t + Δt)⁴ − t⁴ ] / Δt
          </text>
          <text x={72} y={222} fontSize="24" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            = Δt · ( <tspan fill="#6EE7B7">4t³</tspan> + 6t²Δt + 4tΔt² + Δt³ ) / Δt
          </text>
          {cut > 0.2 && (
            <>
              <line x1={96} y1={228} x2={132} y2={198} stroke="#F43F5E" strokeWidth="4" opacity={cut} />
              <line x1={594} y1={228} x2={630} y2={198} stroke="#F43F5E" strokeWidth="4" opacity={cut} />
            </>
          )}
          <text x={72} y={290} fontSize="24" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace" opacity={smooth(0.55, 0.85, t)}>
            v_méd = 4t³ + (...)  ⇒  quando Δt → 0:
          </text>
          <rect x={280} y={326} width={400} height={64} rx="14" fill="rgba(16,185,129,0.16)" stroke="#10B981" strokeWidth="2.5" opacity={smooth(0.7, 0.95, t)} />
          <text x={480} y={367} textAnchor="middle" fontSize="30" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={smooth(0.7, 0.95, t)}>
            v = 4t³
          </text>
        </g>
      );
    }

    if (sc === "power-rule-box") {
      return (
        <g>
          <Card x={56} y={86} w={848} h={330} accent="#F59E0B" title="O RETÂNGULO UNIVERSAL DA LOUSA" />
          <text x={240} y={248} textAnchor="middle" fontSize="48" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            x = tⁿ
          </text>
          <VectorArrow x1={350} y1={235} x2={460} y2={235} color="#F59E0B" width={5} />
          <rect x={486} y={168} width={360} height={134} rx="20" fill="rgba(245,158,11,0.14)" stroke="#F59E0B" strokeWidth="3.5" />
          <text x={666} y={248} textAnchor="middle" fontSize="46" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
            v = n·tⁿ⁻¹
          </text>
          <text x={480} y={362} textAnchor="middle" fontSize="17" fontWeight="700" fill="#CBD5E1">
            Regra da Potência: o expoente <tspan fill="#F59E0B" fontWeight="800">n</tspan> tomba multiplicando e perde 1 unidade!
          </text>
        </g>
      );
    }

    // any-variable: z = w³ -> lim Δz/Δw = 3w²
    return (
      <g>
        <Card x={44} y={84} w={872} h={334} accent="#A855F7" title="FOTO 1 (CANTO DIREITO): DERIVAÇÃO VALE PARA QUALQUER LETRA!" />
        <text x={120} y={168} fontSize="28" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
          z = w³
        </text>
        <text x={120} y={224} fontSize="22" fontWeight="700" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
          Δz / Δw = 3w² + 3w·Δw + (Δw)²
        </text>
        <ellipse cx={340} cy={306} rx={210} ry={48} fill="rgba(168,85,247,0.16)" stroke="#A855F7" strokeWidth="3" />
        <text x={340} y={315} textAnchor="middle" fontSize="25" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          lim(Δw→0) Δz/Δw = 3w²
        </text>
        <VectorArrow x1={610} y1={356} x2={520} y2={332} color="#F59E0B" width={3} />
        <text x={624} y={366} fontSize="24" fontWeight="800" fill="#F59E0B">← DERIVAÇÃO!</text>
      </g>
    );
  }

  /* ==================== EP 05: DERIVADA BEM MASTIGADA ==================== */
  if (ep === "fis-ep05") {
    if (sc === "exponent-drop") {
      const drop = smooth(0.12, 0.72, t);
      const dropX = 282 - 126 * drop;
      const dropY = 148 + 40 * drop - 32 * Math.sin(Math.PI * drop);
      return (
        <g>
          <Card x={40} y={82} w={540} h={336} accent="#10B981" title="ANIMAÇÃO DO 'TOMBO' DO EXPOENTE" />
          <text x={120} y={214} fontSize="42" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
            x = t⁴  →
          </text>
          <text x={dropX} y={dropY} fontSize={36 + 8 * drop} fontWeight="800" fill="#F59E0B" fontFamily="var(--font-mono), monospace">
            4
          </text>
          <text x={150} y={295} fontSize="28" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={smooth(0.55, 0.85, t)}>
            v = 4 · t⁴⁻¹ = 4t³
          </text>

          <Card x={600} y={82} w={320} h={160} accent="#38BDF8" title="CASO 1: CONSTANTE" />
          <text x={760} y={160} textAnchor="middle" fontSize="24" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            x = 5  ⇒  v = 0
          </text>
          <text x={760} y={204} textAnchor="middle" fontSize="13" fill="#CBD5E1">Parado! Taxa de variação = 0</text>

          <Card x={600} y={258} w={320} h={160} accent="#F59E0B" title="CASO 2: LINEAR (FOTO 7)" />
          <text x={760} y={336} textAnchor="middle" fontSize="24" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
            y = t¹  ⇒  v_y = 1
          </text>
          <text x={760} y={380} textAnchor="middle" fontSize="13" fill="#CBD5E1">1 tomba e t⁰ = 1!</text>
        </g>
      );
    }

    if (sc === "constant-mult") {
      return (
        <g>
          <Card x={42} y={82} w={876} h={336} accent="#10B981" title="CONSTANTE NA FRENTE ESPERA E MULTIPLICA (FOTO 2)" />
          {[
            { orig: "x = 3 · t⁴", mid: "3 · (4 t³)", fin: "v = 12t³", col: "#6EE7B7" },
            { orig: "y = −5 · t²", mid: "−5 · (2 t¹)", fin: "v_y = −10t", col: "#7DD3FC" },
            { orig: "x = 40 · t¹", mid: "40 · (1 t⁰)", fin: "v_x = 40", col: "#FDE68A" },
          ].map((row, idx) => {
            const y = 148 + idx * 84;
            const vis = smooth(idx * 0.2, idx * 0.2 + 0.25, t);
            return (
              <g key={row.orig} opacity={vis}>
                <rect x={68} y={y - 28} width={824} height={62} rx="12" fill="rgba(15,23,42,0.75)" stroke="rgba(148,163,184,0.2)" />
                <text x={96} y={y + 10} fontSize="22" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">{row.orig}</text>
                <text x={355} y={y + 10} fontSize="20" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">→  {row.mid}</text>
                <text x={858} y={y + 10} textAnchor="end" fontSize="24" fontWeight="800" fill={row.col} fontFamily="var(--font-mono), monospace">{row.fin}</text>
              </g>
            );
          })}
        </g>
      );
    }

    if (sc === "sum-rule") {
      return (
        <g>
          <Card x={42} y={82} w={876} h={336} accent="#10B981" title="REGRA DA SOMA NA LOUSA (FOTO 2): DERIVE CADA TERMO SEPARADO" />
          <text x={480} y={144} textAnchor="middle" fontSize="21" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            x = f(t) + g(t)   ⟹   v = df/dt + dg/dt
          </text>
          <text x={480} y={214} textAnchor="middle" fontSize="27" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
            Exemplo da lousa:  x = <tspan fill="#38BDF8">t²</tspan> + <tspan fill="#F59E0B">t³</tspan>
          </text>
          <VectorArrow x1={490} y1={228} x2={420} y2={264} color="#38BDF8" width={3} />
          <VectorArrow x1={575} y1={228} x2={640} y2={264} color="#F59E0B" width={3} />
          <text x={480} y={310} textAnchor="middle" fontSize="30" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={smooth(0.45, 0.8, t)}>
            v = <tspan fill="#38BDF8">2t</tspan> + <tspan fill="#F59E0B">3t²</tspan>
          </text>
          <text x={480} y={370} textAnchor="middle" fontSize="15.5" fill="#CBD5E1">
            Funciona para quantos termos somados ou subtraídos você tiver!
          </text>
        </g>
      );
    }

    // neg-roots-traps
    return (
      <g>
        <Card x={42} y={82} w={876} h={336} accent="#F59E0B" title="REESCREVA FRAÇÕES & RAÍZES COMO POTÊNCIA ANTES DE TOMBAR!" />
        <rect x={68} y={136} width={396} height={118} rx="14" fill="rgba(56,189,248,0.1)" stroke="#38BDF8" />
        <text x={266} y={178} textAnchor="middle" fontSize="20" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
          1 / t²  =  t⁻²
        </text>
        <text x={266} y={220} textAnchor="middle" fontSize="20" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          ⇒  −2 · t⁻²⁻¹  =  −2t⁻³
        </text>

        <rect x={496} y={136} width={396} height={118} rx="14" fill="rgba(168,85,247,0.1)" stroke="#A855F7" />
        <text x={694} y={178} textAnchor="middle" fontSize="20" fontWeight="800" fill="#D8B4FE" fontFamily="var(--font-mono), monospace">
          √t  =  t¹⁄²
        </text>
        <text x={694} y={220} textAnchor="middle" fontSize="20" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          ⇒  ½ · t⁻¹⁄²  =  1 / (2√t)
        </text>

        <Card x={68} y={278} w={824} h={118} accent="#EF4444" title="4 ERROS QUE VOCÊ NUNCA VAI COMETER" />
        <text x={92} y={334} fontSize="14" fontWeight="700" fill="#FECACA">1. −2 − 1 = −3 (não −1!)   ·   2. (3t⁴)&apos; = 12t³ (constante multiplicando não zera!)</text>
        <text x={92} y={366} fontSize="14" fontWeight="700" fill="#FECACA">3. (7)&apos; = 0 (constante sozinha zera)   ·   4. (t)&apos; = 1 (não x!)</text>
      </g>
    );
  }

  /* ==================== EP 06: ACELERAÇÃO & CASCATA x → v → a ==================== */
  if (ep === "fis-ep06") {
    if (sc === "acc-def") {
      return (
        <g>
          <Card x={42} y={84} w={876} h={332} accent="#EF4444" title="FOTO 4 DA LOUSA: ACELERAÇÃO INSTANTÂNEA" />
          <text x={480} y={170} textAnchor="middle" fontSize="30" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
            a ≡ lim(Δt→0) (Δv / Δt) = dv / dt
          </text>
          <g transform="translate(88, 232)">
            <rect x="0" y="0" width="210" height="86" rx="14" fill="rgba(56,189,248,0.14)" stroke="#38BDF8" strokeWidth="2" />
            <text x="105" y="38" textAnchor="middle" fontSize="17" fontWeight="800" fill="#7DD3FC">Posição x(t)</text>
            <text x="105" y="64" textAnchor="middle" fontSize="13" fill="#CBD5E1">Onde está (m)</text>

            <VectorArrow x1={222} y1={43} x2={278} y2={43} color="#F59E0B" width={3.5} label="d/dt" labelDx={-36} labelDy={-12} />

            <rect x="292" y="0" width="210" height="86" rx="14" fill="rgba(245,158,11,0.14)" stroke="#F59E0B" strokeWidth="2" />
            <text x="397" y="38" textAnchor="middle" fontSize="17" fontWeight="800" fill="#FDE68A">Velocidade v(t)</text>
            <text x="397" y="64" textAnchor="middle" fontSize="13" fill="#CBD5E1">Taxa de x (m/s)</text>

            <VectorArrow x1={514} y1={43} x2={570} y2={43} color="#EF4444" width={3.5} label="d/dt" labelDx={-36} labelDy={-12} />

            <rect x="584" y="0" width="210" height="86" rx="14" fill="rgba(239,68,68,0.14)" stroke="#EF4444" strokeWidth="2" />
            <text x="689" y="38" textAnchor="middle" fontSize="17" fontWeight="800" fill="#FCA5A5">Aceleração a(t)</text>
            <text x="689" y="64" textAnchor="middle" fontSize="13" fill="#CBD5E1">Taxa de v (m/s²)</text>
          </g>
        </g>
      );
    }

    if (sc === "t10-cascade") {
      return (
        <g>
          <Card x={42} y={84} w={876} h={332} accent="#EF4444" title="FOTO 4 DA LOUSA: CASCATA COM x = t¹⁰" />
          <rect x={80} y={142} width={350} height={190} rx="16" fill="rgba(56,189,248,0.1)" stroke="#38BDF8" />
          <text x={255} y={182} textAnchor="middle" fontSize="14" fontWeight="800" fill="#7DD3FC">QUADRO 1 (v → a)</text>
          <text x={255} y={232} textAnchor="middle" fontSize="28" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">v = t¹⁰</text>
          <text x={255} y={288} textAnchor="middle" fontSize="30" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">a = 10t⁹</text>

          <rect x={470} y={142} width={410} height={240} rx="16" fill="rgba(239,68,68,0.1)" stroke="#EF4444" />
          <text x={675} y={182} textAnchor="middle" fontSize="14" fontWeight="800" fill="#FCA5A5">QUADRO 2 (x → v → a)</text>
          <text x={675} y={230} textAnchor="middle" fontSize="26" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">x = t¹⁰</text>
          <text x={675} y={282} textAnchor="middle" fontSize="26" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace" opacity={smooth(0.25, 0.55, t)}>
            v = 10t⁹
          </text>
          <text x={675} y={338} textAnchor="middle" fontSize="28" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={smooth(0.55, 0.85, t)}>
            a = 90t⁸
          </text>
        </g>
      );
    }

    if (sc === "sign-speedup-brake") {
      return (
        <g>
          <Card x={42} y={84} w={424} h={332} accent="#10B981" title="MESMO SINAL (v·a > 0) = ACELERA!" />
          <VectorArrow x1={120} y1={210} x2={260} y2={210} color="#38BDF8" width={4.5} label="v = −10 m/s" labelDx={-60} labelDy={-14} />
          <VectorArrow x1={260} y1={260} x2={120} y2={260} color="#10B981" width={4.5} label="a = −2 m/s² (também ←)" labelDx={10} labelDy={22} />
          <text x={254} y={352} textAnchor="middle" fontSize="15.5" fontWeight="800" fill="#6EE7B7">
            Ré cada vez mais rápida: |v| cresce!
          </text>

          <Card x={494} y={84} w={424} h={332} accent="#F43F5E" title="SINAIS OPOSTOS (v·a < 0) = FREIA!" />
          <VectorArrow x1={620} y1={210} x2={790} y2={210} color="#38BDF8" width={4.5} label="v = +20 m/s (→)" labelDx={-120} labelDy={-14} />
          <VectorArrow x1={790} y1={260} x2={650} y2={260} color="#F43F5E" width={4.5} label="a = −5 m/s² (← freio)" labelDx={10} labelDy={22} />
          <text x={706} y={352} textAnchor="middle" fontSize="15.5" fontWeight="800" fill="#FDA4AF">
            O freio puxa contra o movimento: |v| cai!
          </text>
        </g>
      );
    }

    // mruv-origin
    return (
      <g>
        <Card x={42} y={84} w={876} h={332} accent="#F97316" title="DEDUZINDO O MRUV EM 2 DERIVADAS!" />
        <text x={480} y={168} textAnchor="middle" fontSize="27" fontWeight="800" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
          x(t) = x₀ + v₀·t + ½·a·t²
        </text>
        <text x={480} y={248} textAnchor="middle" fontSize="28" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace" opacity={smooth(0.25, 0.55, t)}>
          v(t) = 0 + v₀ + ½·a·(2t) = v₀ + a·t
        </text>
        <text x={480} y={330} textAnchor="middle" fontSize="28" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace" opacity={smooth(0.6, 0.9, t)}>
          a(t) = 0 + a = constante!
        </text>
      </g>
    );
  }

  /* ==================== EP 07: MOVIMENTO PLANO 2D (SOMBRAS & r⃗) ==================== */
  if (ep === "fis-ep07") {
    const box = { x: 46, y: 84, w: 480, h: 332 };
    const xFn = (tau: number) => 2 * tau - 1;
    const yFn = (tau: number) => -1.5 * tau * tau + 5.5 * tau - 1;
    const curT = 1 + 2 * smooth(0.08, 0.92, t);
    const cx = xFn(curT);
    const cy = yFn(curT);
    const pt = mapXY(cx, cy, 0, 6, 0, 5, box);
    const orig = mapXY(0, 0, 0, 6, 0, 5, box);
    const shX = mapXY(cx, 0, 0, 6, 0, 5, box);
    const shY = mapXY(0, cy, 0, 6, 0, 5, box);

    if (sc === "two-lamps") {
      const curvePath = buildCurve((x) => {
        const tau = (x + 1) / 2;
        return yFn(tau);
      }, 0.5, 5.5, 0, 5, p, box);
      return (
        <g>
          <PlotPanel box={box} xMin={0} xMax={6} yMin={0} yMax={5} xLabel="x (sombra)" yLabel="y (sombra)" clipId="ep7sh" />
          {/* Light beams from top and right */}
          {[0.2, 0.4, 0.6, 0.8].map((f) => (
            <g key={f} opacity="0.45">
              <line x1={box.x + f * box.w} y1={box.y + 8} x2={box.x + f * box.w} y2={box.y + 38} stroke="#FDE68A" strokeWidth="1.5" />
              <polygon points={`${box.x + f * box.w},${box.y + 42} ${box.x + f * box.w - 4},${box.y + 34} ${box.x + f * box.w + 4},${box.y + 34}`} fill="#FDE68A" />
            </g>
          ))}
          <path d={curvePath} fill="none" stroke="#38BDF8" strokeWidth="3.5" clipPath="url(#ep7sh)" />
          {/* Projection rays & shadows */}
          <line x1={pt.px} y1={pt.py} x2={shX.px} y2={shX.py} stroke="#2DD4BF" strokeDasharray="4 4" strokeWidth="1.8" />
          <line x1={pt.px} y1={pt.py} x2={shY.px} y2={shY.py} stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.8" />
          <circle cx={shX.px} cy={shX.py} r="7" fill="#2DD4BF" />
          <circle cx={shY.px} cy={shY.py} r="7" fill="#F59E0B" />
          <circle cx={pt.px} cy={pt.py} r="8.5" fill="#F97316" stroke="#FFF" strokeWidth="2" />

          <Card x={548} y={84} w={374} h={332} accent="#38BDF8" title="FOTOS 3 E 5 DA LOUSA: LANTERNAS" />
          <text x={570} y={146} fontSize="16" fontWeight="800" fill="#5EEAD4">Sombra no Chão → Movimento x(t)</text>
          <text x={570} y={188} fontSize="16" fontWeight="800" fill="#FDE68A">Sombra na Parede → Movimento y(t)</text>
          <text x={570} y={244} fontSize="14" fill="#CBD5E1">
            Qualquer curva complicada no plano
          </text>
          <text x={570} y={266} fontSize="14" fill="#CBD5E1">
            vira DOIS movimentos 1D em paralelo!
          </text>
          <text x={735} y={332} textAnchor="middle" fontSize="22" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            r⃗(t) = ( x(t), y(t) )
          </text>
        </g>
      );
    }

    const r1 = mapXY(1, 3, 0, 6, 0, 5, box);
    const r2 = mapXY(3, 4, 0, 6, 0, 5, box);
    const rf = mapXY(5, 2, 0, 6, 0, 5, box);
    const fullPath = buildCurve((x) => yFn((x + 1) / 2), 0.7, 5.3, 0, 5, 1, box);

    if (sc === "pos-vectors") {
      return (
        <g>
          <PlotPanel box={box} xMin={0} xMax={6} yMin={0} yMax={5} xLabel="x" yLabel="y" clipId="ep7vec" />
          <path d={fullPath} fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="2.5" strokeDasharray="6 4" clipPath="url(#ep7vec)" />
          <VectorArrow x1={orig.px} y1={orig.py} x2={r1.px} y2={r1.py} color="#38BDF8" width={3} label="rᵢ=(1,3)" labelDy={-10} />
          {t > 0.3 && <VectorArrow x1={orig.px} y1={orig.py} x2={r2.px} y2={r2.py} color="#F59E0B" width={3} label="r₂=(3,4)" labelDy={-10} />}
          {t > 0.6 && <VectorArrow x1={orig.px} y1={orig.py} x2={rf.px} y2={rf.py} color="#10B981" width={3} label="r_f=(5,2)" labelDy={-10} />}

          <Card x={548} y={84} w={374} h={332} accent="#0EA5E9" title="VETOR POSIÇÃO NA LOUSA" />
          <text x={576} y={162} fontSize="22" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">r⃗ᵢ(t=1) = (1, 3)</text>
          <text x={576} y={214} fontSize="22" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">r⃗₂(t=2) = (3, 4)</text>
          <text x={576} y={266} fontSize="22" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">r⃗_f(t=3) = (5, 2)</text>
          <text x={576} y={326} fontSize="14.5" fill="#CBD5E1">
            A seta sai sempre da origem (0,0)
          </text>
          <text x={576} y={348} fontSize="14.5" fill="#CBD5E1">
            e aponta para a posição da partícula.
          </text>
        </g>
      );
    }

    if (sc === "disp-vmed") {
      return (
        <g>
          <PlotPanel box={box} xMin={0} xMax={6} yMin={0} yMax={5} xLabel="x" yLabel="y" clipId="ep7dr" />
          <path d={fullPath} fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="2.5" clipPath="url(#ep7dr)" />
          <VectorArrow x1={orig.px} y1={orig.py} x2={r1.px} y2={r1.py} color="#38BDF8" width={2.2} label="rᵢ" />
          <VectorArrow x1={orig.px} y1={orig.py} x2={rf.px} y2={rf.py} color="#10B981" width={2.2} label="r_f" />
          <VectorArrow x1={r1.px} y1={r1.py} x2={rf.px} y2={rf.py} color="#F97316" width={4} label="Δr⃗ = (4, −1)" labelDx={-110} labelDy={-12} />

          <Card x={548} y={84} w={374} h={332} accent="#F97316" title="DESLOCAMENTO & v⃗_méd" />
          <text x={570} y={160} fontSize="19" fontWeight="800" fill="#FDBA74" fontFamily="var(--font-mono), monospace">
            Δr⃗ = (5−1, 2−3) = (4, −1)
          </text>
          <text x={570} y={222} fontSize="19" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            Δt = t_f − tᵢ = 3 − 1 = 2 s
          </text>
          <rect x={568} y={260} width={334} height={86} rx="12" fill="rgba(249,115,22,0.14)" stroke="#F97316" />
          <text x={735} y={300} textAnchor="middle" fontSize="19" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
            v⃗_méd = (Δx/Δt, Δy/Δt)
          </text>
          <text x={735} y={330} textAnchor="middle" fontSize="20" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
            = (2, −0,5)
          </text>
        </g>
      );
    }

    // v-tangent
    const vx = 2;
    const vy = -3 * curT + 5.5;
    const tip = mapXY(cx + vx * 0.45, cy + vy * 0.45, 0, 6, 0, 5, box);
    return (
      <g>
        <PlotPanel box={box} xMin={0} xMax={6} yMin={0} yMax={5} xLabel="x" yLabel="y" clipId="ep7vt" />
        <path d={fullPath} fill="none" stroke="#38BDF8" strokeWidth="3.2" clipPath="url(#ep7vt)" />
        <circle cx={pt.px} cy={pt.py} r="7.5" fill="#F59E0B" stroke="#FFF" strokeWidth="2" />
        <VectorArrow x1={pt.px} y1={pt.py} x2={tip.px} y2={tip.py} color="#10B981" width={3.8} label="v⃗ (tangente!)" labelDy={-10} />

        <Card x={548} y={84} w={374} h={332} accent="#10B981" title="DERIVANDO O VETOR POSIÇÃO" />
        <text x={735} y={178} textAnchor="middle" fontSize="22" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          v⃗ = ( dx/dt , dy/dt )
        </text>
        <text x={735} y={222} textAnchor="middle" fontSize="22" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          = ( v_x , v_y )
        </text>
        <text x={574} y={288} fontSize="14.5" fill="#CBD5E1">
          • Derive X de um lado da vírgula
        </text>
        <text x={574} y={316} fontSize="14.5" fill="#CBD5E1">
          • Derive Y do outro lado da vírgula
        </text>
        <text x={574} y={344} fontSize="14.5" fontWeight="800" fill="#6EE7B7">
          • v⃗ aponta sempre TANGENTE à curva!
        </text>
      </g>
    );
  }

  /* ==================== EP 08: EXERCÍCIO TOP 10 / P1 Q11 ==================== */
  if (ep === "fis-ep08") {
    const box = { x: 46, y: 84, w: 480, h: 332 };
    const xFn = (tau: number) => 40 * tau;
    const yFn = (tau: number) => -5 * tau * tau + 30 * tau;
    const path = buildCurve((x) => yFn(x / 40), 0, 240, 0, 52, sc === "top10-setup" ? p : 1, box);
    const curT =
      sc === "top10-ymax-solo"
        ? 3 * smooth(0.1, 0.5, t) + 3 * smooth(0.55, 0.92, t)
        : 1 + 3.5 * smooth(0.1, 0.9, t);
    const px = xFn(curT);
    const py = yFn(curT);
    const pt = mapXY(px, py, 0, 250, 0, 52, box);
    const vx = 40;
    const vy = -10 * curT + 30;
    const vTip = mapXY(px + vx * 0.9, py + vy * 0.65, 0, 250, 0, 52, box);
    const aTip = mapXY(px, py - 10 * 0.9, 0, 250, 0, 52, box);

    return (
      <g>
        <PlotPanel box={box} xMin={0} xMax={250} yMin={0} yMax={52} xLabel="x (m)" yLabel="y (m)" clipId="ep8top10" />
        <path d={path} fill="none" stroke="#F97316" strokeWidth="3.5" clipPath="url(#ep8top10)" />
        {/* Peak marker */}
        {(() => {
          const pk = mapXY(120, 45, 0, 250, 0, 52, box);
          return (
            <g>
              <line x1={box.x + 28} y1={pk.py} x2={pk.px} y2={pk.py} stroke="#F59E0B" strokeDasharray="4 4" strokeOpacity="0.6" />
              <circle cx={pk.px} cy={pk.py} r="5.5" fill="#FDE68A" />
              <text x={pk.px} y={pk.py - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
                y_máx=45m (t=3s)
              </text>
            </g>
          );
        })()}

        <circle cx={pt.px} cy={pt.py} r="8" fill="#FDE68A" stroke="#F97316" strokeWidth="2.5" />
        <VectorArrow x1={pt.px} y1={pt.py} x2={vTip.px} y2={vTip.py} color="#10B981" width={3.2} label="v⃗" />
        <VectorArrow x1={pt.px} y1={pt.py} x2={aTip.px} y2={aTip.py} color="#EF4444" width={3} label="a⃗=(0,−10)" labelDy={14} />

        <Card x={546} y={84} w={378} h={332} accent="#F97316" title="TOP 10 (FOTOS 6–7) & P1 Q11" />
        <text x={566} y={142} fontSize="16.5" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
          r⃗(t) = (40t , −5t² + 30t)
        </text>
        <text x={566} y={182} fontSize="14.5" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          a) v⃗ = (40, −10t+30) · a⃗ = (0, −10)
        </text>
        <text x={566} y={224} fontSize="15" fontWeight="700" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          b) Lousa (0→1s): v⃗_méd = (40, 25)
        </text>
        <text x={566} y={252} fontSize="15" fontWeight="700" fill="#FDBA74" fontFamily="var(--font-mono), monospace">
          P1 Q11 (0→2s): v⃗_méd = (40, 20)
        </text>
        <text x={566} y={282} fontSize="14.5" fontWeight="700" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
          Nos dois: a⃗_méd = (0, −10) = a⃗(t)!
        </text>
        <rect x={566} y={306} width={338} height={86} rx="12" fill="rgba(249,115,22,0.14)" stroke="#F97316" />
        <text x={735} y={338} textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">
          c) v_y = 0 ⇒ t = 3s · d) y_máx = 45m
        </text>
        <text x={735} y={368} textAnchor="middle" fontSize="15" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          e) Solo (y = 0) ⇒ t = 6 s!
        </text>
      </g>
    );
  }

  /* ==================== EP 09: ESPECIAL LISTA P1 (Q01, Q05, Q09, Q11, Q14, Q15) ==================== */
  if (sc === "p1-q15-trap") {
    const box = { x: 46, y: 84, w: 480, h: 332 };
    const fn = (x: number) => x * x * x - 2 * x * x;
    const path = buildCurve(fn, 0, 2.4, -1.6, 2.5, p, box);
    const minPt = mapXY(4 / 3, fn(4 / 3), 0, 2.4, -1.6, 2.5, box);
    const zeroPt = mapXY(2, 0, 0, 2.4, -1.6, 2.5, box);
    return (
      <g>
        <PlotPanel box={box} xMin={0} xMax={2.4} yMin={-1.6} yMax={2.5} xLabel="x = t" yLabel="y = t³ − 2t²" clipId="ep9q15" />
        <path d={path} fill="none" stroke="#EC4899" strokeWidth="3.5" clipPath="url(#ep9q15)" />
        <circle cx={minPt.px} cy={minPt.py} r="7.5" fill="#F59E0B" stroke="#FFF" strokeWidth="2" />
        <text x={minPt.px} y={minPt.py + 22} textAnchor="middle" fontSize="11" fontWeight="800" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
          t=4/3s (MÍN y=−32/27!)
        </text>
        <circle cx={zeroPt.px} cy={zeroPt.py} r="7" fill="#10B981" stroke="#FFF" strokeWidth="2" />
        <text x={zeroPt.px + 10} y={zeroPt.py + 18} fontSize="11.5" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
          y=0 em t=2s
        </text>

        <Card x={546} y={84} w={378} h={332} accent="#EC4899" title="ALERTA PEGADINHA · LISTA P1 Q15" />
        <text x={566} y={144} fontSize="18" fontWeight="800" fill="#F9A8D4" fontFamily="var(--font-mono), monospace">
          r⃗(t) = ( t , t³ − 2t² )
        </text>
        <text x={566} y={188} fontSize="15.5" fontWeight="700" fill="#E2E8F0" fontFamily="var(--font-mono), monospace">
          v⃗ = (1 , 3t² − 4t) · a⃗ = (0 , 6t − 4)
        </text>
        <text x={566} y={232} fontSize="14.5" fontWeight="700" fill="#FDE68A">
          3t² − 4t = 0 ⇒ t = 4/3 s dá y = −32/27 m!
        </text>
        <text x={566} y={272} fontSize="14" fill="#CBD5E1">
          Como y cresce p/ +∞ após t = 2s,
        </text>
        <text x={566} y={294} fontSize="14" fill="#CBD5E1">
          t = 4/3 s é MÍNIMO local, não máximo!
        </text>
        <text x={566} y={352} fontSize="13.5" fontWeight="800" fill="#6EE7B7">
          Na prova: mostre a conta e avise!
        </text>
      </g>
    );
  }

  // Default EP09 scenes (recipe, q09, checklist)
  const isQ09 = sc === "p1-q09-cubic-x";
  return (
    <g>
      <Card x={42} y={82} w={876} h={338} accent={isQ09 ? "#F59E0B" : "#EC4899"} title={isQ09 ? "LISTA P1 Q09: x = t³ ⇒ ACELERAÇÃO HORIZONTAL VARIÁVEL!" : "RECEITA DAS 6 QUESTÕES DE CINEMÁTICA DA LISTA P1"} />
      {isQ09 ? (
        <g>
          <text x={80} y={156} fontSize="24" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
            r⃗(t) = ( t³ , −5t² + 20t )
          </text>
          <text x={80} y={208} fontSize="22" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">
            v⃗(t) = ( 3t² , −10t + 20 )   ·   a⃗(t) = ( 6t , −10 )
          </text>
          <text x={80} y={262} fontSize="20" fontWeight="700" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
            t = 0 → 2 s:  v⃗_méd = (4, 10)  ·  a⃗_méd = (6, −10) ≠ (6t, −10)!
          </text>
          <text x={80} y={322} fontSize="19" fontWeight="800" fill="#F9A8D4" fontFamily="var(--font-mono), monospace">
            Altura máx: t = 2s, y_máx = 20 m   ·   Solo: t = 4s
          </text>
        </g>
      ) : (
        <g>
          {[
            { q: "Q01", f: "r=(20t, −2t²+20t)", ans: "t_máx=5s · y=50m · solo=10s" },
            { q: "Q05", f: "r=(60t, −5t²+80t)", ans: "t_máx=8s · y=320m · solo=16s" },
            { q: "Q09", f: "r=(t³, −5t²+20t)", ans: "aₓ=6t! · t_máx=2s · y=20m · solo=4s" },
            { q: "Q11", f: "r=(40t, −5t²+30t) ★", ans: "TOP 10! t_máx=3s · y=45m · solo=6s" },
            { q: "Q14", f: "r=(120t, −5t²+160t)", ans: "t_máx=16s · y=1280m · solo=32s" },
          ].map((row, i) => {
            const y = 136 + i * 52;
            return (
              <g key={row.q} opacity={smooth(i * 0.12, i * 0.12 + 0.2, t)}>
                <rect x={70} y={y - 22} width={820} height={42} rx="10" fill="rgba(15,23,42,0.75)" stroke="rgba(148,163,184,0.22)" />
                <text x={92} y={y + 5} fontSize="15" fontWeight="800" fill="#F9A8D4" fontFamily="var(--font-mono), monospace">{row.q}</text>
                <text x={165} y={y + 5} fontSize="15" fontWeight="700" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">{row.f}</text>
                <text x={866} y={y + 5} textAnchor="end" fontSize="14.5" fontWeight="800" fill="#6EE7B7" fontFamily="var(--font-mono), monospace">{row.ans}</text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
