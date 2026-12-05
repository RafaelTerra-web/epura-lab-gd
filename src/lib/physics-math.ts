export interface BoltSplit {
  t: number;
  x: number;
}

/**
 * Parciais oficiais dos 100m de Usain Bolt (Mundial de Berlim 2009 · 9,58s)
 */
export const BOLT_SPLITS: BoltSplit[] = [
  { t: 0, x: 0 },
  { t: 1.89, x: 10 },
  { t: 2.88, x: 20 },
  { t: 3.78, x: 30 },
  { t: 4.64, x: 40 },
  { t: 5.47, x: 50 },
  { t: 6.31, x: 60 },
  { t: 7.11, x: 70 },
  { t: 7.92, x: 80 },
  { t: 8.75, x: 90 },
  { t: 9.58, x: 100 },
];

export const BOLT_TOTAL_TIME = 9.58;
export const BOLT_TOTAL_DIST = 100;
export const BOLT_AVG_SPEED = BOLT_TOTAL_DIST / BOLT_TOTAL_TIME; // ~10.4384 m/s

// Precompute Fritsch-Carlson monotone cubic spline tangents for smooth position & analytical velocity
function computeMonotoneTangents(pts: BoltSplit[]): number[] {
  const n = pts.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    d.push((pts[i + 1].x - pts[i].x) / (pts[i + 1].t - pts[i].t));
  }
  const m = new Array<number>(n).fill(0);
  // Start from rest at t=0 so early acceleration matches physical sprint start
  m[0] = 0;
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m[i] = 0;
    } else {
      m[i] = (d[i - 1] + d[i]) * 0.5;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const alpha = m[i] / d[i];
    const beta = m[i + 1] / d[i];
    const h = Math.hypot(alpha, beta);
    if (h > 3) {
      const tau = 3 / h;
      m[i] = tau * alpha * d[i];
      m[i + 1] = tau * beta * d[i];
    }
  }
  return m;
}

const BOLT_TANGENTS = computeMonotoneTangents(BOLT_SPLITS);

function evalHermite(t: number): { x: number; v: number } {
  if (t <= 0) return { x: 0, v: 0 };
  if (t >= BOLT_TOTAL_TIME) {
    return { x: BOLT_TOTAL_DIST, v: BOLT_TANGENTS[BOLT_TANGENTS.length - 1] };
  }
  let idx = 0;
  while (idx < BOLT_SPLITS.length - 2 && t > BOLT_SPLITS[idx + 1].t) {
    idx++;
  }
  const t0 = BOLT_SPLITS[idx].t;
  const t1 = BOLT_SPLITS[idx + 1].t;
  const x0 = BOLT_SPLITS[idx].x;
  const x1 = BOLT_SPLITS[idx + 1].x;
  const m0 = BOLT_TANGENTS[idx];
  const m1 = BOLT_TANGENTS[idx + 1];

  const h = t1 - t0;
  const s = (t - t0) / h;
  const s2 = s * s;
  const s3 = s2 * s;

  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;

  const x = h00 * x0 + h10 * h * m0 + h01 * x1 + h11 * h * m1;

  // Analytical time derivative dx/dt = (dh/ds) / h
  const dh00 = 6 * s2 - 6 * s;
  const dh10 = 3 * s2 - 4 * s + 1;
  const dh01 = -6 * s2 + 6 * s;
  const dh11 = 3 * s2 - 2 * s;

  const v = (dh00 * x0 + dh10 * h * m0 + dh01 * x1 + dh11 * h * m1) / h;
  return { x, v };
}

export function boltPosition(t: number): number {
  return evalHermite(t).x;
}

export function boltVelocity(t: number): number {
  return evalHermite(t).v;
}

export function ghostBoltPosition(t: number): number {
  const clamped = Math.max(0, Math.min(BOLT_TOTAL_TIME, t));
  return BOLT_AVG_SPEED * clamped;
}

/**
 * Adversário com largada muito mais explosiva nos primeiros 20m–55m,
 * sendo ultrapassado por Usain Bolt depois dos 60–80m (termina em ~9,92s).
 */
export function fastStarterPosition(t: number): number {
  if (t <= 0) return 0;
  if (t >= 9.92) return 100;
  // Rápida aceleração inicial (tau=0.82s), velocidade de cruzeiro menor (~10.95 m/s) e leve queda no fim
  const tau = 0.82;
  const vCruzeiro = 11.1;
  const raw = vCruzeiro * (t - tau * (1 - Math.exp(-t / tau))) - 0.032 * Math.max(0, t - 4) ** 2;
  const endRaw =
    vCruzeiro * (9.92 - tau * (1 - Math.exp(-9.92 / tau))) -
    0.032 * (9.92 - 4) ** 2;
  return Math.min(100, Math.max(0, (raw / endRaw) * 100));
}

export function boltAverageVelocity(t: number, dt: number): number {
  const t1 = Math.max(0, Math.min(BOLT_TOTAL_TIME, t));
  const t2 = Math.max(0.01, Math.min(BOLT_TOTAL_TIME, t1 + Math.max(0.02, dt)));
  const span = t2 - t1;
  if (span < 1e-4) return boltVelocity(t1);
  return (boltPosition(t2) - boltPosition(t1)) / span;
}

/* ==================== MOTOR SIMBÓLICO DE DERIVAÇÃO ==================== */

export interface PowerTerm {
  coef: number;
  exp: number;
}

export interface TermDerivationStep {
  originalTerm: PowerTerm;
  originalStr: string;
  ruleTag: "constante" | "linear" | "potencia" | "negativo" | "raiz";
  dropStepStr: string;
  resultTerm: PowerTerm | null;
  resultStr: string;
  explanation: string;
}

export function fmtCoef(n: number): string {
  const r = Math.round(n * 1000) / 1000;
  if (Object.is(r, -0) || r === 0) return "0";
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

const SUPERSCRIPTS: Record<string, string> = {
  "-": "⁻",
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  ".": "·",
  "/": "⁄",
};

export function toSuperscript(exp: number): string {
  if (Math.abs(exp - 0.5) < 1e-6) return "¹⁄²";
  if (Math.abs(exp + 0.5) < 1e-6) return "⁻¹⁄²";
  if (Math.abs(exp - 1.5) < 1e-6) return "³⁄²";
  const raw = Number.isInteger(exp) ? String(exp) : fmtCoef(exp);
  return raw
    .split("")
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join("");
}

export function formatSingleTerm(term: PowerTerm, variable = "t"): string {
  if (Math.abs(term.coef) < 1e-9) return "0";
  if (Math.abs(term.exp) < 1e-9) return fmtCoef(term.coef);

  const absC = Math.abs(term.coef);
  const sign = term.coef < 0 ? "−" : "";
  const coefPart = Math.abs(absC - 1) < 1e-9 ? "" : fmtCoef(absC);

  if (Math.abs(term.exp - 1) < 1e-9) {
    return `${sign}${coefPart}${variable}`;
  }
  return `${sign}${coefPart}${variable}${toSuperscript(term.exp)}`;
}

export function formatPolyUnicode(terms: PowerTerm[], variable = "t"): string {
  const nonZero = terms.filter((t) => Math.abs(t.coef) > 1e-9);
  if (nonZero.length === 0) return "0";
  return nonZero
    .map((t, idx) => {
      const absTermStr = formatSingleTerm({ coef: Math.abs(t.coef), exp: t.exp }, variable);
      if (idx === 0) return t.coef < 0 ? `−${absTermStr}` : absTermStr;
      return t.coef < 0 ? ` − ${absTermStr}` : ` + ${absTermStr}`;
    })
    .join("");
}

export function differentiateTerm(term: PowerTerm, variable = "t"): TermDerivationStep {
  const originalStr = formatSingleTerm(term, variable);
  const c = term.coef;
  const n = term.exp;

  if (Math.abs(c) < 1e-9 || Math.abs(n) < 1e-9) {
    return {
      originalTerm: term,
      originalStr,
      ruleTag: "constante",
      dropStepStr: `0 · ${fmtCoef(c)} = 0`,
      resultTerm: null,
      resultStr: "0",
      explanation: `Termo constante (${originalStr}) não muda com o tempo: variação zero ⇒ derivada = 0.`,
    };
  }

  if (Math.abs(n - 1) < 1e-9) {
    return {
      originalTerm: term,
      originalStr,
      ruleTag: "linear",
      dropStepStr: `${fmtCoef(c)} · 1 · ${variable}⁰`,
      resultTerm: { coef: c, exp: 0 },
      resultStr: fmtCoef(c),
      explanation: `Expoente 1 tomba multiplicando (${fmtCoef(c)}·1) e ${variable}¹⁻¹ = ${variable}⁰ = 1. Sobra só a constante ${fmtCoef(c)}!`,
    };
  }

  const nextCoef = c * n;
  const nextExp = n - 1;
  const resultTerm = { coef: nextCoef, exp: nextExp };
  const resultStr = formatSingleTerm(resultTerm, variable);

  const ruleTag: TermDerivationStep["ruleTag"] =
    n < 0 ? "negativo" : !Number.isInteger(n) ? "raiz" : "potencia";

  const coefMult = Math.abs(c - 1) < 1e-9 ? fmtCoef(n) : `${fmtCoef(c)} · (${fmtCoef(n)})`;
  const dropStepStr = `${coefMult} · ${variable}^(${fmtCoef(n)} − 1)`;

  return {
    originalTerm: term,
    originalStr,
    ruleTag,
    dropStepStr,
    resultTerm,
    resultStr,
    explanation: `O expoente ${fmtCoef(n)} tomba multiplicando${Math.abs(c - 1) < 1e-9 ? "" : ` o ${fmtCoef(c)}`} e subtrai 1 do expoente (${fmtCoef(n)} − 1 = ${fmtCoef(nextExp)}), resultando em ${resultStr}.`,
  };
}

export function differentiatePoly(terms: PowerTerm[], variable = "t") {
  const vSteps = terms.map((t) => differentiateTerm(t, variable));
  const vTerms = vSteps
    .map((s) => s.resultTerm)
    .filter((t): t is PowerTerm => t !== null && Math.abs(t.coef) > 1e-9);

  const aSteps = vTerms.map((t) => differentiateTerm(t, variable));
  const aTerms = aSteps
    .map((s) => s.resultTerm)
    .filter((t): t is PowerTerm => t !== null && Math.abs(t.coef) > 1e-9);

  return {
    xStr: formatPolyUnicode(terms, variable),
    vStr: formatPolyUnicode(vTerms, variable),
    aStr: formatPolyUnicode(aTerms, variable),
    vTerms,
    aTerms,
    vSteps,
    aSteps,
  };
}

export function evalPoly(terms: PowerTerm[], t: number): number | null {
  let sum = 0;
  for (const term of terms) {
    if (Math.abs(term.coef) < 1e-9) continue;
    if (term.exp < 0 && Math.abs(t) < 1e-4) return null;
    if (!Number.isInteger(term.exp) && t < 0) return null;
    const val = term.coef * Math.pow(t, term.exp);
    if (!Number.isFinite(val)) return null;
    sum += val;
  }
  return sum;
}

export function binomialCoeff(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

export function binomialExpansionRows(maxN = 6) {
  return Array.from({ length: maxN + 1 }, (_, n) => {
    const coeffs = Array.from({ length: n + 1 }, (__, k) => binomialCoeff(n, k));
    const terms = coeffs.map((c, k) => {
      const tPow = n - k;
      const dtPow = k;
      const cStr = c === 1 && n > 0 ? "" : String(c);
      const tStr = tPow === 0 ? "" : tPow === 1 ? "t" : `t${toSuperscript(tPow)}`;
      const dtStr = dtPow === 0 ? "" : dtPow === 1 ? "Δt" : `(Δt)${toSuperscript(dtPow)}`;
      return `${cStr}${tStr}${dtStr}` || "1";
    });
    return {
      n,
      lhs: `(t + Δt)${toSuperscript(n)}`,
      rhs: terms.join(" + "),
      derivativeTerm: n === 0 ? "0" : n === 1 ? "1" : `${n}t${n - 1 === 1 ? "" : toSuperscript(n - 1)}`,
      coeffs,
    };
  });
}

/* ==================== MOTOR VETORIAL 2D (AULA 3 + LISTA P1) ==================== */

export interface PlanarPreset {
  id: string;
  badge: string;
  title: string;
  formulaLabel: string;
  xTerms: PowerTerm[];
  yTerms: PowerTerm[];
  tMin: number;
  tMax: number;
  defaultT: number;
  defaultT1: number;
  defaultT2: number;
  yMaxT: number | null;
  yMaxVal: number | null;
  tGround: number | null;
  notes: string;
}

export const PLANAR_PRESETS: PlanarPreset[] = [
  {
    id: "p1-symbols",
    badge: "Física do Zero à Prova",
    title: "De A = (2; 1) a B = (8; 5)",
    formulaLabel: "r⃗(t) = (2 + 3t; 1 + t²)",
    xTerms: [{ coef: 2, exp: 0 }, { coef: 3, exp: 1 }],
    yTerms: [{ coef: 1, exp: 0 }, { coef: 1, exp: 2 }],
    tMin: 0,
    tMax: 2,
    defaultT: 0,
    defaultT1: 0,
    defaultT2: 2,
    yMaxT: null,
    yMaxVal: null,
    tGround: null,
    notes: "Neste exemplo, Δr⃗ = (6; 4) m, v⃗ₘ = (3; 2) m/s e a⃗ = (0; 2) m/s². Arraste o instante e compare vê ípsilon com a média.",
  },
  {
    id: "p1-q11",
    badge: "Lousa Top 10 · P1 Q11",
    title: "Lançamento Oblíquo Top 10",
    formulaLabel: "r(t) = (40t, −5t² + 30t)",
    xTerms: [{ coef: 40, exp: 1 }],
    yTerms: [{ coef: -5, exp: 2 }, { coef: 30, exp: 1 }],
    tMin: 0,
    tMax: 6.2,
    defaultT: 1.5,
    defaultT1: 0,
    defaultT2: 1,
    yMaxT: 3,
    yMaxVal: 45,
    tGround: 6,
    notes: "v(t) = (40, −10t + 30) · a(t) = (0, −10) · Na lousa: t=0→1s dá v_méd=(40, 25); na P1 Q11: t=0→2s dá v_méd=(40, 20).",
  },
  {
    id: "board-curve",
    badge: "Aula 3 · Lousa Sombras",
    title: "Curva da Lousa: rᵢ=(1,3), r₂=(3,4), r_f=(5,2)",
    formulaLabel: "r(t) = (2t − 1, −1,5t² + 5,5t − 1)",
    xTerms: [{ coef: 2, exp: 1 }, { coef: -1, exp: 0 }],
    yTerms: [{ coef: -1.5, exp: 2 }, { coef: 5.5, exp: 1 }, { coef: -1, exp: 0 }],
    tMin: 0.6,
    tMax: 3.4,
    defaultT: 2,
    defaultT1: 1,
    defaultT2: 3,
    yMaxT: 11 / 6,
    yMaxVal: 4.04,
    tGround: null,
    notes: "Passa exatamente em rᵢ=(1,3) em t=1, r₂=(3,4) em t=2 e r_f=(5,2) em t=3! Δr = (4, −1) e v_méd(1→3) = (2, −0,5).",
  },
  {
    id: "p1-q01",
    badge: "Lista P1 · Q01",
    title: "Trajetória Parabólica Q01",
    formulaLabel: "r(t) = (20t, −2t² + 20t)",
    xTerms: [{ coef: 20, exp: 1 }],
    yTerms: [{ coef: -2, exp: 2 }, { coef: 20, exp: 1 }],
    tMin: 0,
    tMax: 10.2,
    defaultT: 2.5,
    defaultT1: 0,
    defaultT2: 1,
    yMaxT: 5,
    yMaxVal: 50,
    tGround: 10,
    notes: "v(t) = (20, −4t + 20) · a(t) = (0, −4) · v_méd(0→1) = (20, 18) · Altura máx 50 m em t = 5 s · Solo em t = 10 s.",
  },
  {
    id: "p1-q05",
    badge: "Lista P1 · Q05",
    title: "Alcance Longo Q05",
    formulaLabel: "r(t) = (60t, −5t² + 80t)",
    xTerms: [{ coef: 60, exp: 1 }],
    yTerms: [{ coef: -5, exp: 2 }, { coef: 80, exp: 1 }],
    tMin: 0,
    tMax: 16.2,
    defaultT: 4,
    defaultT1: 0,
    defaultT2: 1,
    yMaxT: 8,
    yMaxVal: 320,
    tGround: 16,
    notes: "v(t) = (60, −10t + 80) · a(t) = (0, −10) · v_méd(0→1) = (60, 75) · Altura máx 320 m em t = 8 s · Solo em t = 16 s.",
  },
  {
    id: "p1-q09",
    badge: "Lista P1 · Q09",
    title: "Aceleração Horizontal Variável (x = t³!)",
    formulaLabel: "r(t) = (t³, −5t² + 20t)",
    xTerms: [{ coef: 1, exp: 3 }],
    yTerms: [{ coef: -5, exp: 2 }, { coef: 20, exp: 1 }],
    tMin: 0,
    tMax: 4.1,
    defaultT: 2,
    defaultT1: 0,
    defaultT2: 2,
    yMaxT: 2,
    yMaxVal: 20,
    tGround: 4,
    notes: "CUIDADO! Aqui aₓ(t) = 6t NÃO é constante: a_méd(0→2) = (6, −10), diferente de a(t) = (6t, −10)! Altura máx 20 m em t = 2 s.",
  },
  {
    id: "p1-q14",
    badge: "Lista P1 · Q14",
    title: "Projétil de Alta Velocidade Q14",
    formulaLabel: "r(t) = (120t, −5t² + 160t)",
    xTerms: [{ coef: 120, exp: 1 }],
    yTerms: [{ coef: -5, exp: 2 }, { coef: 160, exp: 1 }],
    tMin: 0,
    tMax: 32.4,
    defaultT: 8,
    defaultT1: 0,
    defaultT2: 1,
    yMaxT: 16,
    yMaxVal: 1280,
    tGround: 32,
    notes: "v(t) = (120, −10t + 160) · a(t) = (0, −10) · v_méd(0→1) = (120, 155) · Altura máx 1280 m em t = 16 s · Solo em t = 32 s.",
  },
  {
    id: "p1-q15",
    badge: "Lista P1 · Q15 (Pegadinha)",
    title: "Cúbica Vertical y = t³ − 2t²",
    formulaLabel: "r(t) = (t, t³ − 2t²)",
    xTerms: [{ coef: 1, exp: 1 }],
    yTerms: [{ coef: 1, exp: 3 }, { coef: -2, exp: 2 }],
    tMin: 0,
    tMax: 2.5,
    defaultT: 1.33,
    defaultT1: 0,
    defaultT2: 1,
    yMaxT: 4 / 3,
    yMaxVal: -32 / 27,
    tGround: 2,
    notes: "PEGADINHA DA LISTA! v_y = 3t² − 4t = 0 em t = 4/3 s dá um MÍNIMO local (y = −32/27 m), pois para t > 2 s a partícula sobe sem limite!",
  },
];

export function evalPlanarPreset(preset: PlanarPreset, t: number) {
  const vxTerms = differentiatePoly(preset.xTerms).vTerms;
  const vyTerms = differentiatePoly(preset.yTerms).vTerms;
  const axTerms = differentiatePoly(preset.xTerms).aTerms;
  const ayTerms = differentiatePoly(preset.yTerms).aTerms;

  return {
    x: evalPoly(preset.xTerms, t) ?? 0,
    y: evalPoly(preset.yTerms, t) ?? 0,
    vx: evalPoly(vxTerms, t) ?? 0,
    vy: evalPoly(vyTerms, t) ?? 0,
    ax: evalPoly(axTerms, t) ?? 0,
    ay: evalPoly(ayTerms, t) ?? 0,
  };
}

export const PLANAR_MIN_INTERVAL_SEC = 0.5;

/** Keep the plots, sliders, and average calculations on the same valid interval. */
export function normalizePlanarInterval(preset: PlanarPreset, t1: number, t2: number) {
  const round = (time: number) => Math.round(time * 10) / 10;
  const start = Math.min(
    round(preset.tMax - PLANAR_MIN_INTERVAL_SEC),
    Math.max(preset.tMin, round(t1)),
  );
  const end = Math.min(preset.tMax, Math.max(round(start + PLANAR_MIN_INTERVAL_SEC), round(t2)));
  return { t1: start, t2: end };
}

export function evalPlanarAvg(preset: PlanarPreset, t1: number, t2: number) {
  const span = Math.abs(t2 - t1) < 1e-4 ? 0.01 : t2 - t1;
  const p1 = evalPlanarPreset(preset, t1);
  const p2 = evalPlanarPreset(preset, t1 + span);
  return {
    dt: span,
    dx: p2.x - p1.x,
    dy: p2.y - p1.y,
    vxMed: (p2.x - p1.x) / span,
    vyMed: (p2.y - p1.y) / span,
    axMed: (p2.vx - p1.vx) / span,
    ayMed: (p2.vy - p1.vy) / span,
  };
}

export interface PhysicsLabState {
  subMode: "bolt" | "derivative" | "planar2d";
  boltTime: number;
  boltDt: number;
  polyTerms: PowerTerm[];
  derivT: number;
  derivDt: number;
  planarPresetId: string;
  planarT: number;
  planarT1: number;
  planarT2: number;
  showShadows: boolean;
}

export const DEFAULT_PHYSICS_LAB_STATE: PhysicsLabState = {
  subMode: "bolt",
  boltTime: 2.88,
  boltDt: 1.5,
  polyTerms: [
    { coef: 1, exp: 3 },
    { coef: 1, exp: 2 },
  ],
  derivT: 1.5,
  derivDt: 0.8,
  planarPresetId: "p1-q11",
  planarT: 1.5,
  planarT1: 0,
  planarT2: 1,
  showShadows: true,
};
