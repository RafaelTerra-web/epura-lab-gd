"use client";

import React from "react";

function readBalancedBraces(src: string, openIdx: number): { content: string; endIdx: number } | null {
  if (src[openIdx] !== "{") return null;
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === "{" && src[i - 1] !== "\\") depth++;
    else if (src[i] === "}" && src[i - 1] !== "\\") {
      depth--;
      if (depth === 0) {
        return { content: src.slice(openIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

function renderLatexExpr(expr: string, keyPrefix = "m"): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  let buf = "";

  const flushBuf = () => {
    if (!buf) return;
    const pretty = buf
      .replace(/\\Delta/g, "Δ")
      .replace(/\\pi/g, "π")
      .replace(/\\alpha/g, "α")
      .replace(/\\theta/g, "θ")
      .replace(/\\beta/g, "β")
      .replace(/\\infty/g, "∞")
      .replace(/\\to|\\rightarrow/g, "→")
      .replace(/\\Rightarrow|\\implies/g, "⇒")
      .replace(/\\cdot/g, "·")
      .replace(/\\times/g, "×")
      .replace(/\\leq|\\le/g, "≤")
      .replace(/\\geq|\\ge/g, "≥")
      .replace(/\\neq|\\ne/g, "≠")
      .replace(/\\approx/g, "≈")
      .replace(/\\in/g, "∈")
      .replace(/\\cup/g, "∪")
      .replace(/\\cap/g, "∩")
      .replace(/\\mathbb\{R\}/g, "ℝ")
      .replace(/\\mathbb\{N\}/g, "ℕ")
      .replace(/\\mathbb\{Z\}/g, "ℤ")
      .replace(/\\mathbb\{Q\}/g, "ℚ")
      .replace(/\\left|\\right/g, "")
      .replace(/\\lim/g, "lim")
      .replace(/\\int/g, "∫");
    nodes.push(<React.Fragment key={`${keyPrefix}-t-${key++}`}>{pretty}</React.Fragment>);
    buf = "";
  };

  while (i < expr.length) {
    if (expr.startsWith("\\frac", i)) {
      let c = i + 5;
      while (c < expr.length && expr[c] === " ") c++;
      const g1 = readBalancedBraces(expr, c);
      if (g1) {
        let c2 = g1.endIdx + 1;
        while (c2 < expr.length && expr[c2] === " ") c2++;
        const g2 = readBalancedBraces(expr, c2);
        if (g2) {
          flushBuf();
          nodes.push(
            <span
              key={`${keyPrefix}-frac-${key++}`}
              className="inline-flex flex-col items-center align-middle mx-0.5 leading-none text-[0.88em]"
            >
              <span className="px-1 pb-0.5 border-b border-current/60">
                {renderLatexExpr(g1.content, `${keyPrefix}-fn-${key}`)}
              </span>
              <span className="px-1 pt-0.5">
                {renderLatexExpr(g2.content, `${keyPrefix}-fd-${key}`)}
              </span>
            </span>
          );
          i = g2.endIdx + 1;
          continue;
        }
      }
    }

    if (expr.startsWith("\\sqrt", i)) {
      let c = i + 5;
      while (c < expr.length && expr[c] === " ") c++;
      const g = readBalancedBraces(expr, c);
      if (g) {
        flushBuf();
        nodes.push(
          <span key={`${keyPrefix}-sqrt-${key++}`} className="inline-flex items-baseline">
            <span>√(</span>
            <span>{renderLatexExpr(g.content, `${keyPrefix}-sr-${key}`)}</span>
            <span>)</span>
          </span>
        );
        i = g.endIdx + 1;
        continue;
      }
    }

    if (expr.startsWith("\\vec", i) || expr.startsWith("\\text", i) || expr.startsWith("\\mathrm", i)) {
      const cmdLen = expr.startsWith("\\vec") ? 4 : expr.startsWith("\\text") ? 5 : 7;
      let c = i + cmdLen;
      while (c < expr.length && expr[c] === " ") c++;
      const g = readBalancedBraces(expr, c);
      if (g) {
        flushBuf();
        nodes.push(
          <span key={`${keyPrefix}-cmd-${key++}`} className={cmdLen === 4 ? "underline decoration-1 underline-offset-2" : "font-sans font-semibold"}>
            {renderLatexExpr(g.content, `${keyPrefix}-cm-${key}`)}
          </span>
        );
        i = g.endIdx + 1;
        continue;
      }
    }

    if ((expr[i] === "^" || expr[i] === "_") && i + 1 < expr.length) {
      const isSup = expr[i] === "^";
      if (expr[i + 1] === "{") {
        const g = readBalancedBraces(expr, i + 1);
        if (g) {
          flushBuf();
          const Tag = isSup ? "sup" : "sub";
          nodes.push(
            <Tag key={`${keyPrefix}-sc-${key++}`} className="text-[0.76em] leading-none">
              {renderLatexExpr(g.content, `${keyPrefix}-sc-${key}`)}
            </Tag>
          );
          i = g.endIdx + 1;
          continue;
        }
      } else if (/[A-Za-z0-9+\-−']/.test(expr[i + 1])) {
        flushBuf();
        const Tag = isSup ? "sup" : "sub";
        nodes.push(
          <Tag key={`${keyPrefix}-sc-${key++}`} className="text-[0.76em] leading-none">
            {expr[i + 1]}
          </Tag>
        );
        i += 2;
        continue;
      }
    }

    buf += expr[i];
    i++;
  }
  flushBuf();
  return nodes;
}

/**
 * Pure React safe formatter for pedagogical text, display/inline math ($$...$$ / $...$),
 * bold (**...**), inline code (`...`), and bullet lines.
 * Never uses dangerouslySetInnerHTML.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\$\$[^$\n]+\$\$|\$[^$\n]+\$)/g;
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
    } else if (raw.startsWith("$$") && raw.endsWith("$$")) {
      tokens.push(
        <span
          key={key++}
          className="block my-1.5 px-3 py-2 rounded-xl bg-paper-200/60 dark:bg-blueprint-900/80 border border-paper-300/70 dark:border-blueprint-700/80 font-mono font-bold text-ph dark:text-sky-300 text-center overflow-x-auto"
        >
          {renderLatexExpr(raw.slice(2, -2).trim(), `dm-${key}`)}
        </span>
      );
    } else if (raw.startsWith("$") && raw.endsWith("$")) {
      tokens.push(
        <span
          key={key++}
          className="font-mono font-bold text-ph dark:text-sky-300"
        >
          {renderLatexExpr(raw.slice(1, -1).trim(), `im-${key}`)}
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
