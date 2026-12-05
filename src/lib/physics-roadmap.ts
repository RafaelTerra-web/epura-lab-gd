import { P1_FAMILIES, type P1Family } from "./physics-p1-sources";
import type { P1Field } from "./physics-p1-practice";

interface Foundation {
  id: string;
  title: string;
  description: string;
  prerequisites: string[];
  column: number;
  lane: number;
  minutes: number;
  episode?: string;
  playlist: number[];
  lab?: "vectors" | "derivatives";
  practice: { prompt: string; field: P1Field; method: string };
}

const foundations: Foundation[] = [
  {
    id: "math", title: "Contas e funções", description: "Use frações, potências e substituição para ler y(t). Isole a incógnita antes de arredondar.",
    prerequisites: [], column: 0, lane: 1, minutes: 15, playlist: [3, 4], episode: "fis-ep05",
    practice: { prompt: "Quanto vale x(t) = ½t² − 2t + 3 em t = 4 s?", field: { label: "x(4)", expected: 3, unit: "m" }, method: "Calcule 4² = 16, depois ½ × 16 − 2 × 4 + 3 = 3." },
  },
  {
    id: "symbols", title: "Decifrando a Física", description: "Leia coordenadas, índices, unidades e símbolos do movimento. Separe Δx, dx e distância percorrida.",
    prerequisites: [], column: 0, lane: 3, minutes: 12, episode: "fis-p1-decifrando", playlist: [1],
    practice: { prompt: "A coordenada x passa de 2 m para 8 m. Qual é Δx?", field: { label: "Δx", expected: 6, unit: "m" }, method: "Delta indica final menos inicial. Calcule 8 − 2 = 6 m." },
  },
  {
    id: "reading", title: "Ler o enunciado", description: "Separe dados, hipóteses e incógnitas e marque a origem dos ângulos na figura.",
    prerequisites: ["symbols"], column: 1, lane: 4, minutes: 10, episode: "fis-p1-reading", playlist: [5, 11],
    practice: { prompt: "O enunciado diz que o bloco foi abandonado do repouso. Qual sua rapidez inicial?", field: { label: "Rapidez inicial", expected: 0, unit: "m/s" }, method: "Partir do repouso define a rapidez inicial como zero." },
  },
  {
    id: "trig", title: "Ângulos e projeções", description: "Localize o ângulo no desenho. Use o cateto adjacente para o cosseno e o oposto para o seno.",
    prerequisites: ["math"], column: 1, lane: 1, minutes: 15, episode: "fis-p1-projections", playlist: [4, 15], lab: "vectors",
    practice: { prompt: "Um vetor de módulo 10 N faz 60° com a vertical positiva no primeiro quadrante. Quanto vale a componente vertical?", field: { label: "Componente vertical", expected: 5, unit: "N" }, method: "O cateto vertical é adjacente ao ângulo. 10 cos 60° = 5 N." },
  },
  {
    id: "vectors", title: "Vetores e eixos", description: "Separe um vetor em componentes, use unidades e combine as projeções em cada eixo.",
    prerequisites: ["symbols"], column: 1, lane: 3, minutes: 15, episode: "fis-ep07", playlist: [4, 5], lab: "vectors",
    practice: { prompt: "Qual é o módulo do deslocamento (6; 4) m?", field: { label: "|Δr⃗|", expected: Math.sqrt(52), unit: "m" }, method: "Eleve os dois catetos ao quadrado, some e tire a raiz, √(36 + 16)." },
  },
  {
    id: "derivative", title: "Variação e derivadas", description: "Passe de posição para velocidade e aceleração usando a regra da potência em cada componente.",
    prerequisites: ["math", "symbols"], column: 1, lane: 5, minutes: 20, episode: "fis-p1-rates", playlist: [2, 3, 4], lab: "derivatives",
    practice: { prompt: "Escreva vᵧ(t) para y(t) = 4t² − t³/2.", field: { label: "vᵧ(t)", expected: [{ coef: 8, exp: 1 }, { coef: -1.5, exp: 2 }], unit: "m/s" }, method: "Multiplique cada coeficiente pelo expoente, depois diminua cada expoente em uma unidade." },
  },
  {
    id: "forces", title: "Diagramas e forças", description: "Isole o corpo, escolha eixos e projete peso, normal e tração antes de somar.",
    prerequisites: ["trig", "vectors", "reading"], column: 2, lane: 0, minutes: 20, playlist: [7, 8, 9, 10, 11],
    practice: { prompt: "Uma caixa de 4 kg está em repouso numa mesa horizontal. Sem outras forças, quanto vale N? Use g = 10 m/s².", field: { label: "Normal", expected: 40, unit: "N" }, method: "Na vertical, N − mg = 0. Portanto N = 40 N." },
  },
  {
    id: "kinematics-core", title: "Médias e pontos críticos", description: "Calcule taxas em um intervalo. Use vᵧ = 0 e mudança de sinal para o máximo. Modele o solo com y = 0.",
    prerequisites: ["vectors", "derivative", "reading"], column: 2, lane: 5, minutes: 25, episode: "fis-ep06", playlist: [5, 6], lab: "vectors",
    practice: { prompt: "A coordenada y cai de 5 m para 1 m em 2 segundos. Qual é vₘᵧ?", field: { label: "vₘᵧ", expected: -2, unit: "m/s" }, method: "Divida a variação 1 − 5 pelo tempo gasto, 2 s." },
  },
  {
    id: "newton", title: "Leis de Newton", description: "Aplique ΣF⃗ = ma⃗ e identifique quais forças entre corpos se cancelam quando você considera o conjunto.",
    prerequisites: ["forces"], column: 3, lane: 0, minutes: 22, playlist: [7, 8, 9, 10, 11],
    practice: { prompt: "Uma força resultante vertical de 12 N aponta para cima num corpo de 3 kg. Qual é a aceleração com o eixo positivo para cima?", field: { label: "a", expected: 4, unit: "m/s²" }, method: "Divida a componente da resultante pela massa. 12/3 = 4 m/s²." },
  },
  {
    id: "energy", title: "Trabalho e energia", description: "Escolha o nível de referência para altura, calcule trabalho e relacione a perda de altura à rapidez.",
    prerequisites: ["forces", "math"], column: 3, lane: 2, minutes: 24, episode: "fis-p1-principles", playlist: [12, 13, 14],
    practice: { prompt: "Um bloco de 2 kg desce 3 m na vertical. Use g = 10 m/s². Qual é o trabalho do peso?", field: { label: "W do peso", expected: 60, unit: "J" }, method: "O peso e a queda apontam no mesmo sentido, então W = +mgH = +60 J." },
  },
  {
    id: "circular", title: "Movimento circular", description: "Escolha o sentido radial para o centro. Relacione v²/R, forças de vínculo e o limite de contato.",
    prerequisites: ["newton", "energy"], column: 4, lane: 3, minutes: 25, playlist: [16, 17, 18],
    practice: { prompt: "Um corpo se move a 6 m/s num arco de raio 3 m. Qual é a aceleração centrípeta?", field: { label: "a centrípeta", expected: 12, unit: "m/s²" }, method: "Calcule v²/R = 36/3 = 12 m/s², no sentido do centro." },
  },
];

const applications: Array<{
  id: P1Family;
  description: string;
  prerequisites: string[];
  column: number;
  lane: number;
  playlist: number[];
  episode?: string;
  lab?: Foundation["lab"];
}> = [
  { id: "painter", description: "Isole cada corpo e identifique as duas trações externas ao conjunto.", prerequisites: ["newton"], column: 4, lane: 0, playlist: [10, 11] },
  { id: "chain", description: "Encontre a aceleração conjunta e depois as forças de interação elo a elo.", prerequisites: ["newton"], column: 4, lane: 1, playlist: [10, 11] },
  { id: "ramp", description: "Conecte as projeções do peso, o trabalho e a rapidez no fim da rampa.", prerequisites: ["trig", "newton", "energy"], column: 4, lane: 2, playlist: [8, 12, 14, 15] },
  { id: "kinematics", description: "Derive duas vezes, calcule médias, classifique a altura máxima e encontre o impacto.", prerequisites: ["kinematics-core"], column: 3, lane: 5, playlist: [5, 6], episode: "fis-ep08", lab: "vectors" },
  { id: "pendulum", description: "Use energia para a rapidez e a equação radial para a tração.", prerequisites: ["circular"], column: 5, lane: 2, playlist: [16, 17, 18] },
  { id: "dome", description: "Acompanhe a normal diminuir até zero e determine o desprendimento.", prerequisites: ["circular"], column: 5, lane: 3, playlist: [16, 17, 18] },
  { id: "loop", description: "Calcule a reação da pista e a altura mínima para completar a volta.", prerequisites: ["circular"], column: 5, lane: 4, playlist: [16, 17, 18] },
  { id: "bowl", description: "Relacione a queda à rapidez e à força normal no fundo da vasilha.", prerequisites: ["circular"], column: 5, lane: 5, playlist: [16, 17, 18] },
];

export interface PhysicsRoadmapNode extends Omit<Foundation, "practice"> {
  family?: P1Family;
  practice?: Foundation["practice"];
}

export const PHYSICS_ROADMAP: PhysicsRoadmapNode[] = [
  ...foundations,
  ...applications.map((node) => ({ ...node, family: node.id, title: P1_FAMILIES[node.id].title, minutes: 30 })),
];

export const ROADMAP_NODE_BY_ID = new Map(PHYSICS_ROADMAP.map((node) => [node.id, node]));
export const P1_INTRO_EPISODE = "fis-p1-decifrando";

export interface P1Attempt {
  node: string;
  variant: number;
  correct: number;
  total: number;
  usedHints: boolean;
  at: number;
  review?: string[];
}

export const P1_ITEM_REVIEW: Record<P1Family, string[]> = {
  kinematics: ["derivative", "kinematics-core", "kinematics-core", "math", "kinematics-core"],
  ramp: ["trig", "forces", "newton", "energy", "energy"],
  painter: ["forces", "vectors", "newton", "newton", "newton"],
  chain: ["forces", "forces", "newton", "newton", "newton"],
  pendulum: ["trig", "energy", "circular", "forces", "circular"],
  dome: ["trig", "energy", "circular", "forces", "circular"],
  loop: ["trig", "energy", "circular", "forces", "circular"],
  bowl: ["trig", "energy", "circular", "forces", "circular"],
};

export function normalizeP1Attempts(value: unknown): Record<string, P1Attempt> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value).filter(([key, raw]) => {
    if (!raw || typeof raw !== "object") return false;
    const attempt = raw as P1Attempt;
    return ROADMAP_NODE_BY_ID.has(attempt.node) && Number.isInteger(attempt.variant)
      && attempt.variant >= 0 && attempt.variant <= 0xffffffff
      && Number.isInteger(attempt.total) && attempt.total >= 1 && attempt.total <= 20
      && Number.isInteger(attempt.correct) && attempt.correct >= 0 && attempt.correct <= attempt.total
      && typeof attempt.usedHints === "boolean" && Number.isFinite(attempt.at)
      && attempt.at > 0 && attempt.at <= 8.64e15 && key === p1AttemptKey(attempt);
  }) as Array<[string, P1Attempt]>;
  return Object.fromEntries(entries.sort(([, a], [, b]) => b.at - a.at).slice(0, 144).map(([key, attempt]) => [
    key,
    {
      node: attempt.node, variant: attempt.variant, correct: attempt.correct, total: attempt.total,
      usedHints: attempt.usedHints, at: attempt.at,
      ...(Array.isArray(attempt.review) && { review: [...new Set(attempt.review.filter((id) => ROADMAP_NODE_BY_ID.has(id)))].slice(0, 5) }),
    },
  ]));
}

export function p1AttemptKey(attempt: P1Attempt) {
  return `${attempt.node}/${attempt.variant}/${attempt.usedHints ? "guided" : "independent"}`;
}

export function mergeP1Attempts(local: Record<string, P1Attempt>, remote: Record<string, P1Attempt>) {
  const merged = { ...local };
  for (const [key, attempt] of Object.entries(remote)) {
    if (!merged[key] || attempt.at > merged[key].at ||
      (attempt.at === merged[key].at && attempt.correct > merged[key].correct)) merged[key] = attempt;
  }
  return normalizeP1Attempts(merged);
}

const DAY = 86_400_000;
type RoadmapState = "review" | "mastered" | "started" | "pending" | "available" | "new";
export function evaluateRoadmap(attempts: Record<string, P1Attempt>, watched: string[], now: number) {
  const own = new Map(PHYSICS_ROADMAP.map((node) => {
    const history = Object.values(attempts).filter((attempt) => attempt.node === node.id).sort((a, b) => b.at - a.at);
    const independent = history.filter((entry) => !entry.usedHints);
    const required = node.family ? 2 : 1;
    const correct = independent.filter((entry) => entry.correct === entry.total).length;
    const latest = independent[0];
    return [node.id, {
      mastered: correct >= required && latest?.correct === latest?.total,
      review: Boolean(latest && (latest.correct < latest.total || now - latest.at >= 7 * DAY)),
      started: history.length > 0 || Boolean(node.episode && watched.includes(node.episode)),
      independent,
      reviewSkills: latest?.review ?? [],
      readiness: independent.length
        ? Math.round(100 * (latest.correct / latest.total) * Math.min(1, independent.length / required)
          * (now - latest.at >= 7 * DAY ? 0.85 : 1))
        : null,
    }] as const;
  }));
  return PHYSICS_ROADMAP.map((node) => {
    const evidence = own.get(node.id)!;
    const pending = node.prerequisites.filter((id) => !own.get(id)?.mastered || own.get(id)?.review);
    const state: RoadmapState = evidence.review ? "review"
      : evidence.mastered ? "mastered"
      : evidence.started ? "started"
      : pending.length ? "pending"
      : node.id === "symbols" || node.id === "math" ? "available"
      : "new";
    return { node, pending, state, reviewSkills: evidence.reviewSkills, readiness: evidence.readiness, attempts: evidence.independent.length };
  });
}

export function recommendPhysicsNode(roadmap: ReturnType<typeof evaluateRoadmap>) {
  const preferred = ["symbols", "math", "reading", "vectors", "derivative", "kinematics-core", "kinematics", "trig", "forces", "newton", "energy", "ramp"];
  const ordered = [...roadmap].sort((a, b) => (preferred.indexOf(a.node.id) + 1 || 100) - (preferred.indexOf(b.node.id) + 1 || 100));
  const reviewTarget = ordered.find(({ state, reviewSkills }) => state === "review" && reviewSkills.length)?.reviewSkills[0];
  const prerequisite = ordered.find(({ node, state, pending }) => node.id === reviewTarget && !pending.length && state !== "mastered");
  return prerequisite ?? ordered.find(({ state, pending }) => state === "review" && !pending.length)
    ?? ordered.find(({ state, pending }) => state !== "mastered" && !pending.length)
    ?? ordered.find(({ state }) => state !== "mastered")
    ?? null;
}
