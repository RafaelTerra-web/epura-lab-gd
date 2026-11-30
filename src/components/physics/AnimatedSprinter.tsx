"use client";

import React from "react";

export const SPRINTER_FRAMES = [
  "/sprites/bolt-run/frame-1.png",
  "/sprites/bolt-run/frame-2.png",
  "/sprites/bolt-run/frame-3.png",
  "/sprites/bolt-run/frame-4.png",
] as const;

export type SprinterVariant = "bolt" | "rival" | "ghost";

const VARIANT_STYLE: Record<SprinterVariant, { filter?: string; opacity: number }> = {
  bolt: {
    opacity: 1,
  },
  rival: {
    filter: "hue-rotate(168deg) saturate(1.15) brightness(1.02)",
    opacity: 0.96,
  },
  ghost: {
    filter: "grayscale(1) sepia(1) hue-rotate(145deg) saturate(3.2) brightness(1.18)",
    opacity: 0.64,
  },
};

export function SvgSprinterSprite({
  x,
  y,
  size = 56,
  frameIdx = 0,
  variant = "bolt",
}: {
  x: number;
  y: number;
  size?: number;
  frameIdx?: number;
  variant?: SprinterVariant;
}) {
  const safeFrame = ((frameIdx % SPRINTER_FRAMES.length) + SPRINTER_FRAMES.length) % SPRINTER_FRAMES.length;
  const st = VARIANT_STYLE[variant];
  return (
    <g
      transform={`translate(${(x - size / 2).toFixed(1)}, ${(y - size * 0.56).toFixed(1)})`}
      style={st.filter ? { filter: st.filter } : undefined}
    >
      {SPRINTER_FRAMES.map((src, idx) => (
        <image
          key={src}
          href={src}
          x="0"
          y="0"
          width={size}
          height={size}
          preserveAspectRatio="xMidYMid meet"
          opacity={idx === safeFrame ? st.opacity : 0}
        />
      ))}
    </g>
  );
}

export function HtmlSprinterSprite({
  frameIdx = 0,
  variant = "bolt",
  size = 44,
}: {
  frameIdx?: number;
  variant?: SprinterVariant;
  size?: number;
}) {
  const safeFrame = ((frameIdx % SPRINTER_FRAMES.length) + SPRINTER_FRAMES.length) % SPRINTER_FRAMES.length;
  const st = VARIANT_STYLE[variant];
  return (
    <span
      className="relative inline-block shrink-0 pointer-events-none select-none"
      style={{
        width: size,
        height: size,
        filter: st.filter,
      }}
    >
      {SPRINTER_FRAMES.map((src, idx) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain"
          style={{ opacity: idx === safeFrame ? st.opacity : 0 }}
        />
      ))}
    </span>
  );
}
