export type SpeechSubject = "gd" | "calc1" | "fis1";

export interface SpeechSegment {
  index: number;
  rawText: string;
  spokenText: string;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": "-",
  "⁺": "+",
  "ⁿ": "n",
};

const SUBSCRIPT_MAP: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

function decodeUnicodeSuperscripts(seq: string): string {
  return Array.from(seq)
    .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
    .join("");
}

function decodeUnicodeSubscripts(seq: string): string {
  return Array.from(seq)
    .map((ch) => SUBSCRIPT_MAP[ch] ?? ch)
    .join("");
}

function speakExponent(exp: string): string {
  const clean = exp.trim().replace(/^\{|\}$/g, "").replace(/^\(|\)$/g, "");
  if (clean === "2") return " ao quadrado";
  if (clean === "3") return " ao cubo";
  const normalized = clean
    .replace(/−|-/g, " menos ")
    .replace(/\+/g, " mais ")
    .replace(/\s+/g, " ")
    .trim();
  return ` elevado a ${normalized}`;
}

function speakSignedNumber(raw: string): string {
  const trimmed = raw.trim().replace(",", " vírgula ");
  if (trimmed.startsWith("+")) return `mais ${trimmed.slice(1)}`;
  if (trimmed.startsWith("-") || trimmed.startsWith("−")) {
    return `menos ${trimmed.slice(1)}`;
  }
  return trimmed;
}

/**
 * Converts pedagogical Markdown, LaTeX, math/physics formulas, and GD notation
 * into natural, human-sounding Brazilian Portuguese for neural TTS & Web Speech.
 */
export function formatTextForSpeech(
  raw: string,
  subject?: SpeechSubject
): string {
  void subject;
  if (!raw || typeof raw !== "string") return "";

  let text = raw;

  // Strip speaker prefixes
  text = text
    .replace(/^prof\.?\s*monge\s*:/gim, "")
    .replace(/^profa\.?\s*[eé]pura\s*:/gim, "");

  // Strip hidden metadata fences if any leaked
  text = text.replace(/<<<EXATAS_META>>>[\s\S]*?(<<<END_META>>>|$)/g, "");

  // Strip Markdown formatting without losing spoken content
  text = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1");

  // Strip LaTeX math delimiters while keeping inner expressions
  text = text
    .replace(/\$\$([\s\S]+?)\$\$/g, " $1 ")
    .replace(/\$([^$\n]+?)\$/g, " $1 ")
    .replace(/\\\[([\s\S]+?)\\\]/g, " $1 ")
    .replace(/\\\(([\s\S]+?)\\\)/g, " $1 ");

  // GD coordinates like (A)(+2; -3; +4) or A(+2; +5; +3)
  text = text.replace(
    /\(?([A-Z])\)?\s*\(\s*([+-−]?\d+(?:[.,]\d+)?)\s*;\s*([+-−]?\d+(?:[.,]\d+)?)\s*;\s*([+-−]?\d+(?:[.,]\d+)?)\s*\)/g,
    (_, lbl: string, x: string, y: string, z: string) =>
      `ponto ${lbl} de coordenadas ${speakSignedNumber(x)}, ${speakSignedNumber(y)} e ${speakSignedNumber(z)}`
  );

  // Common LaTeX commands
  text = text
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\mathrm\{([^}]+)\}/g, "$1")
    .replace(/\\mathbf\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 sobre $2")
    .replace(/\\sqrt\[3\]\{([^}]+)\}/g, "raiz cúbica de $1")
    .replace(/\\sqrt\{([^}]+)\}/g, "raiz quadrada de $1")
    .replace(/\\lim_\{([^}]+)\}/g, "limite quando $1")
    .replace(/\\lim\b/g, "limite")
    .replace(/\\int_\{([^}]+)\}\^\{([^}]+)\}/g, "integral de $1 até $2 de ")
    .replace(/\\int\b/g, "integral de ")
    .replace(/\\sum\b/g, "somatório de ")
    .replace(/\\beta_\{?13\}?/g, "primeiro bissetor")
    .replace(/\\beta_\{?24\}?/g, "segundo bissetor")
    .replace(/\\Delta\b/g, "delta ")
    .replace(/\\pi\b/g, "pi ")
    .replace(/\\alpha\b/g, "alfa ")
    .replace(/\\theta\b/g, "teta ")
    .replace(/\\infty\b/g, "infinito")
    .replace(/\\to\b|\\rightarrow\b/g, " tende a ")
    .replace(/\\Rightarrow\b|\\implies\b/g, " implica ")
    .replace(/\\leq\b|\\le\b/g, " menor ou igual a ")
    .replace(/\\geq\b|\\ge\b/g, " maior ou igual a ")
    .replace(/\\neq\b|\\ne\b/g, " diferente de ")
    .replace(/\\approx\b/g, " aproximadamente ")
    .replace(/\\cdot\b|\\times\b/g, " vezes ")
    .replace(/\\in\b/g, " pertence a ")
    .replace(/\\subset\b/g, " contido em ")
    .replace(/\\cup\b/g, " união ")
    .replace(/\\cap\b/g, " interseção ")
    .replace(/\\mathbb\{R\}/g, "reais")
    .replace(/\\mathbb\{N\}/g, "naturais")
    .replace(/\\mathbb\{Z\}/g, "inteiros")
    .replace(/\\mathbb\{Q\}/g, "racionais")
    .replace(/\\left|\\right/g, "");

  // Physics units & compound notations (before generic slash handling)
  text = text
    .replace(/\bm\/s[²^]2?\b/gi, "metros por segundo ao quadrado")
    .replace(/\bm\/s²/gi, "metros por segundo ao quadrado")
    .replace(/\bm\/s\b/gi, "metros por segundo")
    .replace(/\bkm\/h\b/gi, "quilômetros por hora")
    .replace(/\bv_m[eé]d\b/gi, "velocidade média")
    .replace(/\ba_m[eé]d\b/gi, "aceleração média")
    .replace(/\by_?max\b/gi, "y máximo")
    .replace(/\b0\/0\b/g, "zero sobre zero")
    .replace(/\bdx\/dt\b/g, "derivada de x em relação a t")
    .replace(/\bdv\/dt\b/g, "derivada de v em relação a t")
    .replace(/\bdy\/dt\b/g, "derivada de y em relação a t")
    .replace(/\bdc\/dt\b/g, "derivada de c em relação a t")
    .replace(/Δx\/Δt/g, "delta x sobre delta t")
    .replace(/Δy\/Δx/g, "delta y sobre delta x")
    .replace(/Δv\/Δt/g, "delta v sobre delta t");

  // GD specific symbols
  text = text
    .replace(/β₁₃/g, "primeiro bissetor")
    .replace(/β₂₄/g, "segundo bissetor")
    .replace(/π'/g, "pi linha")
    .replace(/πA\b/g, "pi anterior")
    .replace(/πP\b/g, "pi posterior")
    .replace(/π/g, "pi")
    .replace(/≡/g, " coincide com ")
    .replace(/\bLT\b/g, "Linha de Terra")
    .replace(/\b1º\b/g, "primeiro")
    .replace(/\b2º\b/g, "segundo")
    .replace(/\b3º\b/g, "terceiro")
    .replace(/\b4º\b/g, "quarto");

  // Derivatives f''(x), f'(x), A', B', r'
  text = text
    .replace(/\bf''\(/g, "f duas linhas de (")
    .replace(/\bf'\(/g, "f linha de (")
    .replace(/\b([A-Zrs])'(?![A-Za-z])/g, "$1 linha");

  // Limits and roots
  text = text
    .replace(/\blim_\{([^}]+)\}/gi, "limite quando $1")
    .replace(/√\(([^)]+)\)/g, "raiz quadrada de $1")
    .replace(/√([A-Za-z0-9]+)/g, "raiz quadrada de $1")
    .replace(/√/g, "raiz quadrada de ");

  // Exponents (ASCII ^ and Unicode superscripts)
  text = text
    .replace(
      /([A-Za-z0-9)])\^(\{[^}]+\}|\([^)]+\)|[+-−]?\d+|[a-zA-Z])/g,
      (_, base: string, exp: string) => `${base}${speakExponent(exp)}`
    )
    .replace(
      /([A-Za-z0-9)])([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]+)/g,
      (_, base: string, sup: string) =>
        `${base}${speakExponent(decodeUnicodeSuperscripts(sup))}`
    );

  // Unicode subscripts
  text = text.replace(
    /([A-Za-z])([₀₁₂₃₄₅₆₇₈₉]+)/g,
    (_, base: string, sub: string) => `${base} ${decodeUnicodeSubscripts(sub)}`
  );

  // Math & set symbols
  text = text
    .replace(/[−-]∞/g, "menos infinito")
    .replace(/\+∞/g, "mais infinito")
    .replace(/∞/g, "infinito")
    .replace(/Δ/g, "delta ")
    .replace(/∫/g, "integral de ")
    .replace(/ℝ/g, "conjunto dos reais")
    .replace(/ℕ/g, "conjunto dos naturais")
    .replace(/ℤ/g, "conjunto dos inteiros")
    .replace(/ℚ/g, "conjunto dos racionais")
    .replace(/𝕀/g, "conjunto dos irracionais")
    .replace(/∈/g, " pertence a ")
    .replace(/⊂/g, " contido em ")
    .replace(/∪/g, " união ")
    .replace(/∩/g, " interseção ")
    .replace(/≤/g, " menor ou igual a ")
    .replace(/≥/g, " maior ou igual a ")
    .replace(/≠/g, " diferente de ")
    .replace(/≈/g, " aproximadamente ")
    .replace(/⇒/g, " implica ")
    .replace(/↔/g, " e ")
    .replace(/→/g, " tende a ")
    .replace(/·/g, " vezes ")
    .replace(/×/g, " vezes ")
    .replace(/−(\d)/g, "menos $1");

  // Common Brazilian Portuguese academic abbreviations
  text = text
    .replace(/\bp\.\s*ex\./gi, "por exemplo")
    .replace(/\bex\.\s*(\d+)/gi, "exercício $1")
    .replace(/\bex\./gi, "por exemplo")
    .replace(/\bProfa\./g, "Professora")
    .replace(/\bProf\./g, "Professor")
    .replace(/\bObs\./gi, "Observação:")
    .replace(/\bEq\./gi, "Equação")
    .replace(/\bFig\./gi, "Figura")
    .replace(/\bEP\.\s*0?(\d+)/gi, "episódio $1")
    .replace(/\bQ\.\s*0?(\d+)/gi, "questão $1")
    .replace(/\bQ0?(\d+)\b/g, "questão $1")
    .replace(/\bpts\b/gi, "pontos");

  // Remove any stray LaTeX commands or redundant braces/pipes
  text = text
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}]/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\n+/g, ". ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

const PROTECTED_ABBR_RE =
  /(?:^|[\s(])(prof|profa|ex|p\.ex|obs|eq|fig|ep|q|vol|pag|pág|art|cap|sr|sra|dr|dra|etc|approx|min|máx|max|nº)\.$/i;

function isSafeSentenceBoundary(text: string, endIdx: number): boolean {
  const ch = text[endIdx];
  if (ch !== "." && ch !== "!" && ch !== "?") return false;

  // Don't break inside decimals like 9.58 or 3.14
  if (
    ch === "." &&
    endIdx > 0 &&
    endIdx + 1 < text.length &&
    /\d/.test(text[endIdx - 1]) &&
    /\d/.test(text[endIdx + 1])
  ) {
    return false;
  }

  // Must be followed by whitespace, closing quote/paren, or end-of-string
  const next = text[endIdx + 1];
  if (next && !/[\s)"'»”\]]/.test(next)) {
    return false;
  }

  // Don't break inside unclosed parentheses or LaTeX $...$
  const prefix = text.slice(0, endIdx + 1);
  let parenDepth = 0;
  let dollarCount = 0;
  for (let i = 0; i < prefix.length; i++) {
    const c = prefix[i];
    if (c === "(") parenDepth++;
    else if (c === ")" && parenDepth > 0) parenDepth--;
    else if (c === "$" && prefix[i - 1] !== "\\") dollarCount++;
  }
  if (parenDepth > 0 || dollarCount % 2 === 1) return false;

  // Protect common abbreviations like "Prof.", "Ex.", "Q.", "p.ex."
  if (ch === ".") {
    const tail = prefix.slice(Math.max(0, prefix.length - 16));
    if (PROTECTED_ABBR_RE.test(tail)) return false;
  }

  return true;
}

function splitLongSentence(sentence: string, maxChars: number): string[] {
  const trimmed = sentence.trim();
  if (trimmed.length <= maxChars) return trimmed ? [trimmed] : [];

  const result: string[] = [];
  let remaining = trimmed;

  while (remaining.length > maxChars) {
    const windowStr = remaining.slice(0, maxChars);
    let cut = -1;

    // Prefer clause delimiters near the second half of the window
    const minCut = Math.floor(maxChars * 0.42);
    for (const sep of ["; ", ": ", " — ", " - ", ", "]) {
      const idx = windowStr.lastIndexOf(sep);
      if (idx >= minCut) {
        cut = idx + sep.length;
        break;
      }
    }

    if (cut === -1) {
      const ws = windowStr.lastIndexOf(" ");
      cut = ws >= minCut ? ws + 1 : maxChars;
    }

    const head = remaining.slice(0, cut).trim();
    if (head) result.push(head);
    remaining = remaining.slice(cut).trim();
  }

  if (remaining) result.push(remaining);
  return result;
}

/**
 * Splits a full response into coherent, ordered TTS segments without ever
 * truncating long responses or breaking mid-word / mid-formula.
 */
export function segmentTextForTts(
  raw: string,
  opts?: {
    firstChunkMaxChars?: number;
    maxChars?: number;
    subject?: SpeechSubject;
  }
): SpeechSegment[] {
  const firstMax = Math.max(120, Math.min(800, opts?.firstChunkMaxChars ?? 240));
  const maxChars = Math.max(200, Math.min(1000, opts?.maxChars ?? 540));
  const cleaned = raw.trim();
  if (!cleaned) return [];

  // Extract raw sentences first
  const rawSentences: string[] = [];
  let start = 0;
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === "\n" && cleaned[i + 1] === "\n") {
      const part = cleaned.slice(start, i).trim();
      if (part) rawSentences.push(part);
      start = i + 2;
      i++;
      continue;
    }
    if (isSafeSentenceBoundary(cleaned, i)) {
      let end = i + 1;
      while (end < cleaned.length && /[)"'»”\]]/.test(cleaned[end])) {
        end++;
      }
      const part = cleaned.slice(start, end).trim();
      if (part) rawSentences.push(part);
      start = end;
      i = end - 1;
    }
  }
  const tail = cleaned.slice(start).trim();
  if (tail) rawSentences.push(tail);

  // Pack sentences into well-sized segments (smaller first chunk for fast time-to-first-audio)
  const segments: SpeechSegment[] = [];
  let bucket = "";

  const pushBucket = () => {
    const rawChunk = bucket.trim();
    if (!rawChunk) return;
    const spoken = formatTextForSpeech(rawChunk, opts?.subject);
    if (!spoken) return;
    const limit = segments.length === 0 ? firstMax : maxChars;
    if (spoken.length <= limit) {
      segments.push({
        index: segments.length,
        rawText: rawChunk,
        spokenText: spoken,
      });
    } else {
      for (const piece of splitLongSentence(spoken, limit)) {
        segments.push({
          index: segments.length,
          rawText: piece,
          spokenText: piece,
        });
      }
    }
    bucket = "";
  };

  for (const s of rawSentences) {
    const limit = segments.length === 0 ? firstMax : maxChars;
    const candidate = bucket ? `${bucket} ${s}` : s;
    const candidateSpoken = formatTextForSpeech(candidate, opts?.subject);
    if (bucket && candidateSpoken.length > limit) {
      pushBucket();
      bucket = s;
    } else {
      bucket = candidate;
      // Flush first segment eagerly once it has a solid complete sentence
      if (segments.length === 0 && candidateSpoken.length >= 60) {
        pushBucket();
      }
    }
  }
  pushBucket();

  return segments;
}

/**
 * Incremental sentence extractor for streaming LLM text.
 * Emits complete, boundary-safe sentences as tokens arrive so TTS begins
 * before the entire response completes.
 */
export class IncrementalSentenceExtractor {
  private buffer = "";
  private emittedCount = 0;

  push(delta: string): string[] {
    if (!delta) return [];
    this.buffer += delta;
    const ready: string[] = [];

    let scanStart = 0;
    while (scanStart < this.buffer.length) {
      let foundEnd = -1;

      for (let i = scanStart; i < this.buffer.length; i++) {
        // Paragraph break
        if (this.buffer[i] === "\n" && this.buffer[i + 1] === "\n") {
          foundEnd = i + 2;
          break;
        }
        // Sentence boundary — require at least 1 trailing char so we can check next char
        if (
          i + 1 < this.buffer.length &&
          isSafeSentenceBoundary(this.buffer, i)
        ) {
          let end = i + 1;
          while (end < this.buffer.length && /[)"'»”\]]/.test(this.buffer[end])) {
            end++;
          }
          const candidate = this.buffer.slice(0, end).trim();
          const minChars = this.emittedCount === 0 ? 32 : 48;
          if (candidate.length >= minChars) {
            foundEnd = end;
            break;
          }
        }
      }

      if (foundEnd === -1) {
        // Safety valve: if buffer grows very large without punctuation, split cleanly
        if (this.buffer.length >= 340) {
          const pieces = splitLongSentence(this.buffer, 260);
          if (pieces.length > 1) {
            ready.push(pieces[0]);
            this.emittedCount++;
            this.buffer = pieces.slice(1).join(" ");
            scanStart = 0;
            continue;
          }
        }
        break;
      }

      const sentence = this.buffer.slice(0, foundEnd).trim();
      this.buffer = this.buffer.slice(foundEnd).trimStart();
      scanStart = 0;

      if (sentence) {
        ready.push(sentence);
        this.emittedCount++;
      }
    }

    return ready;
  }

  flush(): string[] {
    const rest = this.buffer.trim();
    this.buffer = "";
    if (!rest) return [];
    this.emittedCount++;
    return [rest];
  }

  reset(): void {
    this.buffer = "";
    this.emittedCount = 0;
  }
}
