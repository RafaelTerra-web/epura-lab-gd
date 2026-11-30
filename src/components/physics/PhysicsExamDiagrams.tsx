"use client";

import React from "react";
import type { PhysicsDiagramKind } from "@/lib/physics-exam-lists";

export function PhysicsExamDiagram({ kind }: { kind: PhysicsDiagramKind }) {
  return (
    <svg
      viewBox="0 0 240 150"
      className="w-full h-36 rounded-xl bg-blueprint-950 border border-blueprint-800 select-none"
      role="img"
      aria-label={`Diagrama físico: ${kind}`}
    >
      {kind === "vector2d" && (
        <g>
          <line x1="26" y1="126" x2="216" y2="126" stroke="#64748B" strokeWidth="1.5" />
          <line x1="26" y1="126" x2="26" y2="18" stroke="#64748B" strokeWidth="1.5" />
          <path d="M 26 126 Q 116 14 206 126" fill="none" stroke="#F97316" strokeWidth="2.6" />
          <circle cx="116" cy="70" r="4.5" fill="#FDE68A" />
          <line x1="116" y1="70" x2="156" y2="70" stroke="#10B981" strokeWidth="2.2" />
          <line x1="116" y1="70" x2="116" y2="104" stroke="#EF4444" strokeWidth="2.2" />
          <text x="158" y="67" fontSize="9.5" fill="#6EE7B7" fontFamily="monospace">v</text>
          <text x="122" y="104" fontSize="9.5" fill="#FCA5A5" fontFamily="monospace">a</text>
          <text x="116" y="54" textAnchor="middle" fontSize="9" fill="#FDE68A" fontFamily="monospace">y_máx</text>
        </g>
      )}

      {kind === "chain4" && (
        <g>
          <line x1="120" y1="34" x2="120" y2="10" stroke="#F97316" strokeWidth="2.6" />
          <polygon points="120,6 115,15 125,15" fill="#F97316" />
          <text x="132" y="18" fontSize="10" fill="#FDBA74" fontFamily="monospace">52 N</text>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="111" y={36 + i * 24} width="18" height="22" rx="9" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {kind === "crate-angle" && (
        <g>
          <line x1="20" y1="120" x2="220" y2="120" stroke="#64748B" strokeWidth="2" />
          <rect x="48" y="84" width="54" height="36" rx="4" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <text x="75" y="106" textAnchor="middle" fontSize="11" fill="#E0F2FE" fontFamily="monospace">m</text>
          <line x1="102" y1="96" x2="168" y2="62" stroke="#F97316" strokeWidth="2.4" />
          <line x1="102" y1="96" x2="174" y2="96" stroke="#94A3B8" strokeDasharray="4 3" strokeWidth="1.2" />
          <text x="136" y="90" fontSize="10" fill="#FDE68A" fontFamily="monospace">θ</text>
          <text x="150" y="60" fontSize="10" fill="#FDBA74" fontFamily="monospace">T</text>
        </g>
      )}

      {kind === "bowl" && (
        <g>
          <path d="M 44 36 A 76 76 0 0 0 196 36" fill="none" stroke="#38BDF8" strokeWidth="2.6" />
          <line x1="120" y1="36" x2="120" y2="112" stroke="#94A3B8" strokeDasharray="4 3" />
          <line x1="120" y1="36" x2="166" y2="96" stroke="#F59E0B" strokeDasharray="4 3" />
          <rect x="46" y="34" width="12" height="10" fill="#7DD3FC" />
          <circle cx="166" cy="96" r="4" fill="#F97316" />
          <text x="130" y="64" fontSize="10" fill="#FDE68A" fontFamily="monospace">θ  R</text>
          <text x="174" y="102" fontSize="10" fill="#FDBA74" fontFamily="monospace">A</text>
        </g>
      )}

      {kind === "painter-pulley" && (
        <g>
          <circle cx="120" cy="34" r="14" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="106" y1="34" x2="106" y2="112" stroke="#F59E0B" strokeWidth="2" />
          <line x1="134" y1="34" x2="134" y2="92" stroke="#F59E0B" strokeWidth="2" />
          <rect x="86" y="112" width="68" height="10" rx="2" fill="#38BDF8" />
          <circle cx="122" cy="78" r="7" fill="#F97316" />
          <line x1="122" y1="85" x2="122" y2="112" stroke="#FDBA74" strokeWidth="3" />
          <text x="150" y="38" fontSize="9.5" fill="#CBD5E1" fontFamily="monospace">80+40 kg</text>
        </g>
      )}

      {kind === "ramp-block" && (
        <g>
          <polygon points="36,124 206,124 36,34" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" strokeWidth="2" />
          <rect x="46" y="34" width="22" height="14" transform="rotate(28 46 34)" fill="#F97316" />
          <text x="24" y="84" fontSize="10" fill="#7DD3FC" fontFamily="monospace">h</text>
          <text x="164" y="118" fontSize="10" fill="#FDE68A" fontFamily="monospace">θ</text>
        </g>
      )}

      {kind === "line-integral" && (
        <g>
          <line x1="36" y1="124" x2="208" y2="124" stroke="#64748B" strokeWidth="1.4" />
          <line x1="36" y1="124" x2="36" y2="20" stroke="#64748B" strokeWidth="1.4" />
          <line x1="36" y1="124" x2="180" y2="30" stroke="#2DD4BF" strokeWidth="2" />
          <path d="M 36 124 Q 112 122 180 30" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
          <path d="M 36 124 Q 140 124 180 30" fill="none" stroke="#A855F7" strokeWidth="2" />
          <circle cx="180" cy="30" r="4.5" fill="#F8FAFC" />
          <text x="186" y="30" fontSize="9.5" fill="#FDE68A" fontFamily="monospace">(1,1)</text>
        </g>
      )}

      {kind === "two-blocks" && (
        <g>
          <line x1="20" y1="118" x2="220" y2="118" stroke="#64748B" strokeWidth="2" />
          <line x1="28" y1="94" x2="72" y2="94" stroke="#F97316" strokeWidth="3" />
          <polygon points="76,94 67,89 67,99" fill="#F97316" />
          <text x="30" y="86" fontSize="10" fill="#FDBA74" fontFamily="monospace">120 N</text>
          <rect x="78" y="76" width="58" height="42" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <text x="107" y="101" textAnchor="middle" fontSize="10.5" fill="#E0F2FE" fontFamily="monospace">20 kg</text>
          <rect x="138" y="88" width="44" height="30" fill="#0F766E" stroke="#2DD4BF" strokeWidth="2" />
          <text x="160" y="107" textAnchor="middle" fontSize="10" fill="#CCFBF1" fontFamily="monospace">10 kg</text>
        </g>
      )}

      {kind === "pendulum" && (
        <g>
          <circle cx="110" cy="32" r="3" fill="#94A3B8" />
          <line x1="110" y1="32" x2="46" y2="32" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="46" cy="32" r="7" fill="#F97316" />
          <path d="M 46 32 A 64 64 0 0 0 110 96 A 64 64 0 0 0 154 78" fill="none" stroke="#64748B" strokeDasharray="4 4" strokeWidth="1.5" />
          <line x1="110" y1="32" x2="110" y2="108" stroke="#94A3B8" strokeDasharray="3 3" />
          <line x1="110" y1="32" x2="154" y2="78" stroke="#F59E0B" strokeDasharray="4 3" />
          <text x="158" y="84" fontSize="10" fill="#FDE68A" fontFamily="monospace">A</text>
          <text x="110" y="122" textAnchor="middle" fontSize="10" fill="#7DD3FC" fontFamily="monospace">B (fundo)</text>
        </g>
      )}

      {kind === "spring-cannon" && (
        <g>
          <rect x="26" y="64" width="84" height="68" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
          <line x1="26" y1="132" x2="220" y2="132" stroke="#64748B" strokeWidth="2" />
          <path d="M 40 50 L 48 42 L 54 58 L 62 42 L 68 58 L 76 50" fill="none" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="84" cy="50" r="7" fill="#38BDF8" />
          <path d="M 110 50 Q 160 56 186 132" fill="none" stroke="#F97316" strokeDasharray="4 3" strokeWidth="2" />
          <text x="118" y="98" fontSize="9.5" fill="#94A3B8" fontFamily="monospace">h = 20 cm</text>
          <text x="64" y="34" textAnchor="middle" fontSize="9.5" fill="#FDE68A" fontFamily="monospace">4 cm</text>
        </g>
      )}

      {kind === "table-pulley" && (
        <g>
          <polyline points="26,56 168,56 168,132" fill="none" stroke="#64748B" strokeWidth="2.5" />
          <rect x="56" y="30" width="44" height="24" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <text x="78" y="46" textAnchor="middle" fontSize="9.5" fill="#E0F2FE" fontFamily="monospace">m=20</text>
          <circle cx="170" cy="54" r="9" fill="none" stroke="#94A3B8" strokeWidth="2" />
          <line x1="100" y1="44" x2="170" y2="44" stroke="#F59E0B" strokeWidth="2" />
          <line x1="179" y1="54" x2="179" y2="92" stroke="#F59E0B" strokeWidth="2" />
          <rect x="167" y="92" width="24" height="28" fill="#9A3412" stroke="#F97316" strokeWidth="2" />
          <text x="179" y="110" textAnchor="middle" fontSize="9.5" fill="#FFEDD5" fontFamily="monospace">30</text>
        </g>
      )}

      {kind === "ballistic-pendulum" && (
        <g>
          <line x1="126" y1="20" x2="126" y2="74" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="158" y1="20" x2="158" y2="74" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="116" y="74" width="52" height="34" fill="#78350F" stroke="#F59E0B" strokeWidth="2" />
          <text x="142" y="95" textAnchor="middle" fontSize="10" fill="#FEF3C7" fontFamily="monospace">M=5kg</text>
          <line x1="34" y1="90" x2="78" y2="90" stroke="#EF4444" strokeWidth="2.4" />
          <polygon points="82,90 73,85 73,95" fill="#EF4444" />
          <text x="48" y="80" fontSize="9.5" fill="#FCA5A5" fontFamily="monospace">500m/s</text>
        </g>
      )}

      {kind === "cylinder-inertia" && (
        <g>
          <circle cx="120" cy="75" r="46" fill="rgba(56,189,248,0.14)" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="120" cy="75" r="4" fill="#F97316" />
          <circle cx="120" cy="75" r="28" fill="none" stroke="#F59E0B" strokeDasharray="4 4" strokeWidth="1.5" />
          <text x="120" y="138" textAnchor="middle" fontSize="10" fill="#7DD3FC" fontFamily="monospace">I = ½ M R²</text>
        </g>
      )}

      {kind === "beam-cable" && (
        <g>
          <line x1="46" y1="18" x2="46" y2="128" stroke="#64748B" strokeWidth="3" />
          <line x1="46" y1="96" x2="176" y2="96" stroke="#38BDF8" strokeWidth="4" />
          <line x1="46" y1="30" x2="176" y2="96" stroke="#F59E0B" strokeWidth="2" />
          <line x1="176" y1="96" x2="176" y2="114" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="166" y="114" width="20" height="18" fill="#F97316" />
          <text x="54" y="34" fontSize="9.5" fill="#FDE68A" fontFamily="monospace">B</text>
          <text x="34" y="100" fontSize="9.5" fill="#7DD3FC" fontFamily="monospace">A</text>
          <text x="184" y="96" fontSize="9.5" fill="#FDE68A" fontFamily="monospace">C</text>
        </g>
      )}

      {(kind === "particles-cm" || kind === "grid-cm") && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line x1={52 + i * 28} y1="22" x2={52 + i * 28} y2="134" stroke="rgba(148,163,184,0.25)" />
              <line x1="52" y1={22 + i * 28} x2="164" y2={22 + i * 28} stroke="rgba(148,163,184,0.25)" />
            </g>
          ))}
          <circle cx="80" cy="134" r="5" fill="#38BDF8" />
          <circle cx="108" cy="106" r="4" fill="#2DD4BF" />
          <circle cx="80" cy="50" r="5" fill="#F59E0B" />
          <circle cx="136" cy="22" r="7" fill="#F97316" />
          <circle cx="108" cy="62" r="4.5" fill="#EF4444" stroke="#FFF" strokeWidth="1.5" />
          <text x="174" y="66" fontSize="9.5" fill="#FCA5A5" fontFamily="monospace">CM</text>
        </g>
      )}

      {kind === "canoe" && (
        <g>
          <line x1="20" y1="108" x2="220" y2="108" stroke="#38BDF8" strokeWidth="2" />
          <rect x="20" y="64" width="24" height="44" fill="#475569" />
          <path d="M 52 96 L 194 96 L 178 112 L 66 112 Z" fill="#B45309" stroke="#FDE68A" strokeWidth="1.5" />
          <circle cx="72" cy="84" r="6" fill="#38BDF8" />
          <circle cx="172" cy="84" r="6" fill="#EC4899" />
          <text x="122" y="128" textAnchor="middle" fontSize="9.5" fill="#FDE68A" fontFamily="monospace">90kg ↔ 60kg · 3m</text>
        </g>
      )}

      {kind === "car-crash-2d" && (
        <g>
          <line x1="120" y1="14" x2="120" y2="136" stroke="#475569" strokeDasharray="4 4" />
          <line x1="26" y1="75" x2="214" y2="75" stroke="#475569" strokeDasharray="4 4" />
          <rect x="110" y="106" width="20" height="24" rx="3" fill="#38BDF8" />
          <rect x="44" y="65" width="24" height="20" rx="3" fill="#2DD4BF" />
          <line x1="120" y1="75" x2="178" y2="30" stroke="#F97316" strokeWidth="2.8" />
          <polygon points="182,27 172,29 178,37" fill="#F97316" />
          <text x="176" y="48" fontSize="9.5" fill="#FDBA74" fontFamily="monospace">v=(8,6)</text>
        </g>
      )}

      {kind === "atwood-pulley" && (
        <g>
          <circle cx="120" cy="36" r="16" fill="rgba(148,163,184,0.2)" stroke="#94A3B8" strokeWidth="2.4" />
          <line x1="104" y1="36" x2="104" y2="90" stroke="#F59E0B" strokeWidth="2" />
          <line x1="136" y1="36" x2="136" y2="108" stroke="#F59E0B" strokeWidth="2" />
          <rect x="92" y="90" width="24" height="24" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="2" />
          <rect x="126" y="108" width="20" height="18" fill="#0F766E" stroke="#2DD4BF" strokeWidth="2" />
          <text x="104" y="106" textAnchor="middle" fontSize="9.5" fill="#E0F2FE" fontFamily="monospace">6kg</text>
          <text x="136" y="121" textAnchor="middle" fontSize="9.5" fill="#CCFBF1" fontFamily="monospace">2kg</text>
        </g>
      )}

      {kind === "rod-axis" && (
        <g>
          <line x1="36" y1="75" x2="204" y2="75" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
          <line x1="103" y1="26" x2="103" y2="124" stroke="#F97316" strokeWidth="2.5" />
          <text x="114" y="42" fontSize="9.5" fill="#FDBA74" fontFamily="monospace">2/5 L</text>
          <text x="120" y="136" textAnchor="middle" fontSize="9.5" fill="#7DD3FC" fontFamily="monospace">I = (7/75) M L²</text>
        </g>
      )}

      {kind === "collision-1d" && (
        <g>
          <circle cx="64" cy="75" r="14" fill="#38BDF8" />
          <circle cx="154" cy="75" r="18" fill="#F97316" />
          <line x1="82" y1="75" x2="112" y2="75" stroke="#6EE7B7" strokeWidth="2.5" />
          <line x1="176" y1="75" x2="204" y2="75" stroke="#FDE68A" strokeWidth="2.5" />
          <text x="64" y="79" textAnchor="middle" fontSize="9.5" fill="#0F172A" fontWeight="800" fontFamily="monospace">m₁</text>
          <text x="154" y="79" textAnchor="middle" fontSize="9.5" fill="#0F172A" fontWeight="800" fontFamily="monospace">m₂</text>
        </g>
      )}

      {kind === "ladder" && (
        <g>
          <line x1="56" y1="22" x2="56" y2="126" stroke="#64748B" strokeWidth="3" />
          <line x1="56" y1="126" x2="204" y2="126" stroke="#64748B" strokeWidth="3" />
          <line x1="56" y1="36" x2="168" y2="126" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <text x="132" y="118" fontSize="10" fill="#FDE68A" fontFamily="monospace">θ</text>
          <text x="118" y="74" fontSize="10" fill="#7DD3FC" fontFamily="monospace">C</text>
        </g>
      )}

      {kind === "rolling-cylinder" && (
        <g>
          <polygon points="36,124 206,124 36,34" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="72" cy="40" r="15" fill="rgba(249,115,22,0.3)" stroke="#F97316" strokeWidth="2.4" />
          <text x="148" y="118" fontSize="10" fill="#FDE68A" fontFamily="monospace">θ · A_cm=⅔g senθ</text>
        </g>
      )}

      {kind === "collision-2d" && (
        <g>
          <circle cx="54" cy="75" r="8" fill="#38BDF8" />
          <line x1="62" y1="75" x2="108" y2="75" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="118" cy="75" r="8" fill="none" stroke="#94A3B8" strokeDasharray="3 2" strokeWidth="2" />
          <line x1="118" y1="75" x2="188" y2="48" stroke="#10B981" strokeWidth="2.2" />
          <line x1="118" y1="75" x2="152" y2="126" stroke="#F97316" strokeWidth="2.2" />
          <text x="166" y="64" fontSize="9.5" fill="#6EE7B7" fontFamily="monospace">12 m/s (θ)</text>
          <text x="156" y="122" fontSize="9.5" fill="#FDBA74" fontFamily="monospace">5 m/s (α)</text>
        </g>
      )}
    </svg>
  );
}
