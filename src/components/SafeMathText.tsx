"use client";

import React from "react";

/**
 * Pure React safe formatter for pedagogical text, inline math ($...$),
 * bold (**...**), inline code (`...`), and bullet lines.
 * Never uses dangerouslySetInnerHTML.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-extrabold text-ink-900 dark:text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="px-1 py-0.5 rounded bg-paper-200/80 dark:bg-blueprint-800 font-mono text-[0.92em] text-ph dark:text-sky-300"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith("$") && raw.endsWith("$")) {
      const inner = raw
        .slice(1, -1)
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1)/($2)")
        .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
        .replace(/\\Delta/g, "Δ")
        .replace(/\\to|\\rightarrow/g, "→")
        .replace(/\\cdot/g, "·")
        .replace(/\\pi/g, "π")
        .replace(/\\infty/g, "∞");
      tokens.push(
        <span
          key={key++}
          className="font-mono font-bold text-ph dark:text-sky-300"
        >
          {inner}
        </span>
      );
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const SafeMathText = React.memo(function SafeMathText({
  text,
}: {
  text: string;
}) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-1.5 pl-1">
              <span className="text-ph dark:text-sky-400 font-bold shrink-0">•</span>
              <span>{renderInlineTokens(trimmed.replace(/^[-*•]\s+/, ""))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineTokens(trimmed)}</p>;
      })}
    </div>
  );
});
