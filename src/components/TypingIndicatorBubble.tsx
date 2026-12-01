"use client";

import React from "react";
import { ProfessorAvatar } from "./ProfessorAvatar";

interface TypingIndicatorBubbleProps {
  professor?: "monge" | "epura";
}

/**
 * Pure 3-dot sequential typing indicator bubble:
 * - Professor avatar alongside bubble
 * - 3 sequentially animated dots (prefers-reduced-motion safe)
 * - ZERO loading text
 * - Zero artificial delay timers
 */
export function TypingIndicatorBubble({
  professor = "monge",
}: TypingIndicatorBubbleProps) {
  return (
    <div
      data-typing-indicator
      role="status"
      aria-label="Professor digitando"
      className="flex items-end gap-2"
    >
      <ProfessorAvatar
        professor={professor}
        size="sm"
        className="w-7 h-7 shrink-0"
      />
      <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md px-4 py-3 bg-paper-100 dark:bg-blueprint-950 border border-paper-300/90 dark:border-blueprint-700 shadow-sm min-h-[38px]">
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-ph dark:bg-sky-400 typing-dot-1"
        />
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-ph dark:bg-sky-400 typing-dot-2"
        />
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-ph dark:bg-sky-400 typing-dot-3"
        />
      </div>
    </div>
  );
}
