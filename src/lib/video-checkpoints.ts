export interface CheckpointOption {
  id: string;
  label: string;
  correct?: boolean;
}

export interface LessonCheckpoint {
  id: string;
  episodeId: string;
  sceneId: string;
  /** Exact timestamp (seconds) inside the final MP3/WAV if calibrated, overrides triggerSceneRatio */
  triggerSec?: number;
  /** Fallback normalized position 0..1 inside `sceneId` when triggerSec is omitted */
  triggerSceneRatio: number;
  /** Countdown seconds before answer reveal & auto-resume (default: 6) */
  countdownSec?: number;
  professorCue?: string;
  prompt: string;
  options: CheckpointOption[];
  explanation: string;
  xpReward?: number;
}

export const VIDEO_CHECKPOINTS: LessonCheckpoint[] = [
  /* ==================== FÍSICA TEÓRICA 1 ==================== */
  {
    id: "cp-fis01-ref",
    episodeId: "fis-ep01",
    sceneId: "ref-frame",
    triggerSec: 14,
    triggerSceneRatio: 0.42,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Referencial",
    prompt: "Você está sentado num ônibus na Radial Oeste. Você está parado ou em movimento?",
    options: [
      { id: "a", label: "Parado para qualquer observador" },
      { id: "b", label: "Em movimento absoluto pela velocidade da pista" },
      { id: "c", label: "Depende do referencial escolhido!", correct: true },
    ],
    explanation:
      "Em relação ao motorista, você está em repouso; para quem está na calçada, está em movimento junto ao ônibus!",
    xpReward: 15,
  },
  {
    id: "cp-fis01-secant",
    episodeId: "fis-ep01",
    sceneId: "vmed-secant",
    triggerSec: 139,
    triggerSceneRatio: 0.72,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Gráfico x(t)",
    prompt: "No gráfico x × t, o que representa geometricamente a velocidade média Δx / Δt?",
    options: [
      { id: "a", label: "A inclinação da reta secante entre os dois instantes", correct: true },
      { id: "b", label: "A área sombreada embaixo da curva x(t)" },
      { id: "c", label: "O formato físico da estrada vista de cima" },
    ],
    explanation:
      "Ligar os pontos (t₁, x₁) e (t₂, x₂) forma a reta secante, cuja inclinação é exatamente Δx / Δt.",
    xpReward: 15,
  },
  {
    id: "cp-fis02-bolt20",
    episodeId: "fis-ep02",
    sceneId: "bolt-start-20m",
    triggerSec: 28.1,
    triggerSceneRatio: 0.65,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Berlim 2009",
    prompt: "Quando pausamos a final de Berlim 2009 nos primeiros 20 metros (t ≈ 2,88 s), onde estava Usain Bolt?",
    options: [
      { id: "a", label: "Atrás dos largadores mais explosivos, ainda embalando!", correct: true },
      { id: "b", label: "Já em primeiro lugar com 44,2 km/h desde a largada" },
      { id: "c", label: "Exatamente empatado a 10,44 m/s constantes" },
    ],
    explanation:
      "Com 1,95 m de altura, Bolt sai mais devagar do bloco e só ultrapassa todo mundo depois dos 60–80 metros.",
    xpReward: 15,
  },
  {
    id: "cp-fis02-ghost",
    episodeId: "fis-ep02",
    sceneId: "bolt-vs-ghost",
    triggerSec: 84.2,
    triggerSceneRatio: 0.72,
    countdownSec: 6,
    professorCue: "Desafio Bolt Real vs. Fantasma",
    prompt: "Aos 2,88 s (quando Bolt cruza 20 m), onde estaria o 'Bolt Fantasma' correndo a 10,44 m/s constantes?",
    options: [
      { id: "a", label: "Atrás do Bolt real, perto de 15 m" },
      { id: "b", label: "Cerca de 10 metros à frente, perto dos 30 m!", correct: true },
      { id: "c", label: "Na mesma marca exata de 20 m" },
    ],
    explanation:
      "10,44 m/s × 2,88 s ≈ 30,1 m! Por isso a velocidade média apaga a arrancada lenta e o pico final de 44,2 km/h.",
    xpReward: 15,
  },
  {
    id: "cp-fis03-slice",
    episodeId: "fis-ep03",
    sceneId: "slice-time",
    triggerSec: 8.8,
    triggerSceneRatio: 0.38,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Aula 2",
    prompt: "Como estimar a velocidade exatamente no segundo t = 6,5 s se toda fração Δx/Δt exige dois instantes?",
    options: [
      { id: "a", label: "Dividindo x(6,5) direto por 6,5 s" },
      { id: "b", label: "Encolhendo a janela Δt cada vez mais perto de 0!", correct: true },
      { id: "c", label: "Somando todas as posições de 0 a 10 s" },
    ],
    explanation:
      "Quando Δt tende a zero (1 s → 0,1 s → 0,001 s), a secante gira e vira tangente no instante t = 6,5 s.",
    xpReward: 15,
  },
  {
    id: "cp-fis03-0over0",
    episodeId: "fis-ep03",
    sceneId: "zero-over-zero",
    triggerSec: 82.9,
    triggerSceneRatio: 0.42,
    countdownSec: 6,
    professorCue: "Enigma 0/0 · Não Trave na P1!",
    prompt: "Por que NÃO podemos substituir Δt = 0 antes de simplificar [x(t+Δt) − x(t)] / Δt?",
    options: [
      { id: "a", label: "Porque daria 0/0 (indeterminado); primeiro cortamos o Δt em cima e embaixo!", correct: true },
      { id: "b", label: "Porque Δt = 0 sempre torna a velocidade igual a infinito" },
      { id: "c", label: "Porque só é permitido derivar polinômios ímpares" },
    ],
    explanation:
      "Expandimos o numerador, colocamos Δt em evidência e cancelamos com o denominador (com Δt ≠ 0) antes do limite!",
    xpReward: 15,
  },
  {
    id: "cp-fis04-pascal",
    episodeId: "fis-ep04",
    sceneId: "pascal-ladder",
    triggerSec: 43.1,
    triggerSceneRatio: 0.72,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Binômio de Newton",
    prompt: "Na expansão de (t + Δt)ⁿ, quem é SEMPRE o coeficiente do 2º termo (n·tⁿ⁻¹·Δt)?",
    options: [
      { id: "a", label: "Sempre vale 1" },
      { id: "b", label: "Sempre é o próprio expoente n!", correct: true },
      { id: "c", label: "Vale n²" },
    ],
    explanation:
      "Olhando a escada de Pascal (1; 2; 3; 4; 5; 6), o 2º coeficiente é sempre n — e é o único termo em Δt¹ que sobrevive!",
    xpReward: 15,
  },
  {
    id: "cp-fis05-scalar",
    episodeId: "fis-ep05",
    sceneId: "constant-mult",
    triggerSec: 71,
    triggerSceneRatio: 0.76,
    countdownSec: 6,
    professorCue: "Derivação Mastigada · Teste Rápido",
    prompt: "Aplicando a regra do tombo passo a passo em x(t) = 3t⁴, qual é a velocidade v(t)?",
    options: [
      { id: "a", label: "v(t) = 12t³", correct: true },
      { id: "b", label: "v(t) = 4t³ (porque constante zera)" },
      { id: "c", label: "v(t) = 7t³" },
    ],
    explanation:
      "A constante multiplicando (3) espera na frente e multiplica o tombo do 4: 3 · 4t³ = 12t³!",
    xpReward: 15,
  },
  {
    id: "cp-fis05-neg",
    episodeId: "fis-ep05",
    sceneId: "neg-roots-traps",
    triggerSec: 164.8,
    triggerSceneRatio: 0.56,
    countdownSec: 6,
    professorCue: "Cuidado com o Sinal Negativo!",
    prompt: "Ao derivar x(t) = t⁻², o novo expoente após subtrair 1 (n − 1) vale quanto?",
    options: [
      { id: "a", label: "−1" },
      { id: "b", label: "−3 (logo v = −2t⁻³)", correct: true },
      { id: "c", label: "+2" },
    ],
    explanation:
      "Na reta negativa, −2 − 1 = −3 (fica ainda mais negativo)! Nunca caia na armadilha de responder −1.",
    xpReward: 15,
  },
  {
    id: "cp-fis06-t10",
    episodeId: "fis-ep06",
    sceneId: "t10-cascade",
    triggerSec: 63.8,
    triggerSceneRatio: 0.54,
    countdownSec: 6,
    professorCue: "Pergunta do Professor · Foto 4 da Lousa",
    prompt: "Se x(t) = t¹⁰ e já derivamos v(t) = 10t⁹, quanto vale a aceleração instantânea a(t) = dv/dt?",
    options: [
      { id: "a", label: "a(t) = 9t⁸" },
      { id: "b", label: "a(t) = 90t⁸", correct: true },
      { id: "c", label: "a(t) = 10t⁸" },
    ],
    explanation:
      "O 9 desce multiplicando o 10 que já estava lá na frente: 10 · 9 · t⁸ = 90t⁸!",
    xpReward: 15,
  },
  {
    id: "cp-fis07-2d",
    episodeId: "fis-ep07",
    sceneId: "v-tangent",
    triggerSec: 131.8,
    triggerSceneRatio: 0.55,
    countdownSec: 6,
    professorCue: "Movimento em 2D · Sombras Independentes",
    prompt: "Para achar o vetor velocidade instantânea v⃗(t) a partir de r⃗(t) = (x(t), y(t)), o que fazemos?",
    options: [
      { id: "a", label: "Derivamos x(t) e y(t) separadamente: (dx/dt, dy/dt)", correct: true },
      { id: "b", label: "Somamos x(t) + y(t) antes de derivar" },
      { id: "c", label: "Multiplicamos r⃗(t) por Δt" },
    ],
    explanation:
      "Cada lanterna projeta uma sombra independente: dx/dt dá a componente horizontal vₓ e dy/dt dá a vertical v_y!",
    xpReward: 15,
  },
  {
    id: "cp-fis08-top10",
    episodeId: "fis-ep08",
    sceneId: "top10-ymax-solo",
    triggerSec: 137.6,
    triggerSceneRatio: 0.42,
    countdownSec: 6,
    professorCue: "Clássica de P1 · Top 10",
    prompt: "No projétil r⃗(t) = (40t, −5t² + 30t), qual condição física define o instante da altura máxima?",
    options: [
      { id: "a", label: "Velocidade vertical nula: v_y(t) = 0", correct: true },
      { id: "b", label: "Velocidade horizontal nula: vₓ(t) = 0" },
      { id: "c", label: "Posição y(t) igual a zero" },
    ],
    explanation:
      "Enquanto vₓ = 40 m/s continua levando o corpo para frente, na altura máxima ele para de subir por um instante: v_y = 0!",
    xpReward: 15,
  },
  {
    id: "cp-fis09-q15",
    episodeId: "fis-ep09",
    sceneId: "p1-q15-trap",
    triggerSec: 122.3,
    triggerSceneRatio: 0.52,
    countdownSec: 6,
    professorCue: "Pegadinha da Lista P1 (Q15)",
    prompt: "Em r⃗(t) = (t, t³ − 2t²), achamos v_y = 0 em t = 4/3 s. Por que esse ponto NÃO é altura máxima?",
    options: [
      { id: "a", label: "Porque a_y(4/3) = +4 > 0, então t = 4/3 s é um VALE MÍNIMO abaixo do solo!", correct: true },
      { id: "b", label: "Porque t precisa ser um número inteiro" },
      { id: "c", label: "Porque a componente x depende de t³" },
    ],
    explanation:
      "Em t = 4/3 s, y = −32/27 m e a_y > 0 (concavidade para cima): o corpo está no ponto mais BAIXO antes de subir!",
    xpReward: 15,
  },

  /* ==================== GEOMETRIA DESCRITIVA ==================== */
  {
    id: "cp-gd-b1-a",
    episodeId: "gd-list-b1",
    sceneId: "b1-pt-a",
    triggerSec: 20.8,
    triggerSceneRatio: 0.65,
    countdownSec: 6,
    professorCue: "Pausa da Épura · Folha A4",
    prompt: "Para desenhar (A)(−4; +2; +5) no papel A4 (1u = 1 cm), como rebatemos A (afastamento +2) e A' (cota +5)?",
    options: [
      { id: "a", label: "A' sobe 5 cm acima da LT e A desce 2 cm abaixo da LT!", correct: true },
      { id: "b", label: "Ambos sobem acima da Linha de Terra" },
      { id: "c", label: "A sobe 2 cm e A' desce 5 cm" },
    ],
    explanation:
      "No 1º Diedro (+; +): cota positiva sobe para A' e afastamento positivo rebate para baixo em A (5 cm acima e 2 cm abaixo).",
    xpReward: 15,
  },
  {
    id: "cp-gd-b2-e",
    episodeId: "gd-list-b2",
    sceneId: "b2-pt-e",
    triggerSec: 18,
    triggerSceneRatio: 0.66,
    countdownSec: 6,
    professorCue: "Caso Especial · Bloco 2",
    prompt: "O ponto (E)(+4; +3; +3) tem afastamento +3 e cota +3 (sinais iguais, módulo 3). Em que plano ele está?",
    options: [
      { id: "a", label: "1º Bissetor (β₁₃), projeções simétricas em relação à LT", correct: true },
      { id: "b", label: "2º Bissetor (β₂₄), com E ≡ E' no mesmo lugar" },
      { id: "c", label: "Sobre a própria Linha de Terra" },
    ],
    explanation:
      "Afastamento = Cota (y = z = +3): mesma distância de π e π', logo (E) pertence ao β₁₃ com E e E' simétricos em torno da LT!",
    xpReward: 15,
  },
  {
    id: "cp-gd-b3-i",
    episodeId: "gd-list-b3",
    sceneId: "b3-pt-i",
    triggerSec: 18.9,
    triggerSceneRatio: 0.62,
    countdownSec: 6,
    professorCue: "Projeção Nula · Bloco 3",
    prompt: "Por que em (I)(−3; +4; 0) a projeção vertical I' cai exatamente em cima da Linha de Terra?",
    options: [
      { id: "a", label: "Porque sua cota é ZERO (z = 0): o ponto repousa no plano horizontal πA!", correct: true },
      { id: "b", label: "Porque toda abscissa negativa anula a cota" },
      { id: "c", label: "Porque seu afastamento é +4" },
    ],
    explanation:
      "Altura z = 0 significa que o ponto está apoiado no chão frontal (πA), então sua sombra na parede I' encosta na LT!",
    xpReward: 15,
  },
  {
    id: "cp-gd-ep01",
    episodeId: "ep01-monge",
    sceneId: "ambiguous-shadow",
    triggerSec: 44.8,
    triggerSceneRatio: 0.68,
    countdownSec: 6,
    professorCue: "Problema de Monge · Ep. 01",
    prompt: "Por que projetar uma mosca em APENAS UM plano (só no chão π) não basta na Engenharia?",
    options: [
      { id: "a", label: "Moscas em alturas diferentes (1 m e 3 m) deixam exatamente a mesma sombra no chão!", correct: true },
      { id: "b", label: "Porque o chão não mostra o lado direito/esquerdo" },
      { id: "c", label: "Porque uma linha de chamada exige 3 planos obrigatórios" },
    ],
    explanation:
      "Um único plano perde a cota (altura Z). Por isso Gaspard Monge introduziu a parede vertical π' a 90°!",
    xpReward: 15,
  },
  {
    id: "cp-gd-ep02",
    episodeId: "ep02-coordenadas",
    sceneId: "intro",
    triggerSec: 14.6,
    triggerSceneRatio: 0.68,
    countdownSec: 6,
    professorCue: "Regra Alfabética UERJ",
    prompt: "Na convenção brasileira (P)(x; y; z), qual é a ordem fixa das 3 coordenadas?",
    options: [
      { id: "a", label: "Abscissa, Afastamento, Cota (ordem alfabética!)", correct: true },
      { id: "b", label: "Cota, Abscissa, Afastamento" },
      { id: "c", label: "Afastamento, Cota, Abscissa" },
    ],
    explanation:
      "Ordem alfabética perfeita: A-b-scissa (x), A-f-astamento (y), C-ota (z)!",
    xpReward: 15,
  },

  /* ==================== CÁLCULO 1 & LISTA 1 ==================== */
  {
    id: "cp-calc-ep01",
    episodeId: "calc-ep01-conjuntos",
    sceneId: "hierarchy",
    triggerSec: 38.3,
    triggerSceneRatio: 0.68,
    countdownSec: 6,
    professorCue: "Pergunta Rápida · Conjuntos ℝ",
    prompt: "Cuidado clássico de Cálculo 1: onde mora a fração −3/2?",
    options: [
      { id: "a", label: "Em ℚ (Racionais), mas NÃO em ℤ (Inteiros)", correct: true },
      { id: "b", label: "Em ℤ (Inteiros), porque tem sinal negativo" },
      { id: "c", label: "Em 𝕀 (Irracionais), por causa da barra" },
    ],
    explanation:
      "Frações não exatas de inteiros p/q (q ≠ 0) pertencem a ℚ (e a ℝ), nunca a ℤ!",
    xpReward: 15,
  },
  {
    id: "cp-calc-ep02",
    episodeId: "calc-ep02-intervalos",
    sceneId: "ineq-quad",
    triggerSec: 98.15,
    triggerSceneRatio: 0.68,
    countdownSec: 6,
    professorCue: "Quadro de Sinais · Pré-Cálculo",
    prompt: "Resolvendo (x + 2)(x − 1) ≥ 0, quais valores de x deixam o produto maior ou igual a zero?",
    options: [
      { id: "a", label: "x ≤ −2 ou x ≥ 1  ⇒  ]−∞, −2] ∪ [1, +∞[", correct: true },
      { id: "b", label: "Apenas x ≥ 1" },
      { id: "c", label: "Entre as raízes: [−2, 1]" },
    ],
    explanation:
      "Para x ≤ −2 temos (−)·(−) = (+), e para x ≥ 1 temos (+)·(+) = (+)! Entre −2 e 1 dá negativo.",
    xpReward: 15,
  },
  {
    id: "cp-calc-q01",
    episodeId: "list-q01",
    sceneId: "items-ab",
    triggerSec: 57.5,
    triggerSceneRatio: 0.72,
    countdownSec: 6,
    professorCue: "Pegadinha da Lista 1 · Q01(b)",
    prompt: "Sem chutar! √18 / √2 é racional ou irracional?",
    options: [
      { id: "a", label: "RACIONAL! Pois √(18/2) = √9 = 3", correct: true },
      { id: "b", label: "Irracional, porque 18 e 2 não têm raiz exata" },
      { id: "c", label: "Igual a 9, portanto inteiro irracional" },
    ],
    explanation:
      "Nunca julgue antes de simplificar! Juntando num único radical positivo, √18/√2 = √9 = 3 ∈ ℚ.",
    xpReward: 15,
  },
  {
    id: "cp-calc-q03",
    episodeId: "list-q03",
    sceneId: "item-b-trap",
    triggerSec: 153.2,
    triggerSceneRatio: 0.56,
    countdownSec: 6,
    professorCue: "Erro Clássico de Prova · Q03(b)",
    prompt: "Na inequação (x − 1)/(x + 2) > 0, por que NÃO podemos simplesmente passar (x + 2) multiplicando para o 0?",
    options: [
      { id: "a", label: "Não sabemos o sinal de x + 2: se for negativo, inverte > para <!", correct: true },
      { id: "b", label: "Porque zero vezes x + 2 não dá zero" },
      { id: "c", label: "Porque x + 2 zera no numerador" },
    ],
    explanation:
      "Multiplicar sem estudar o sinal apaga o ramo (−∞, −2) onde numerador e denominador são ambos negativos!",
    xpReward: 15,
  },
  {
    id: "cp-calc-q05",
    episodeId: "list-q05",
    sceneId: "quotient",
    triggerSec: 232,
    triggerSceneRatio: 0.62,
    countdownSec: 6,
    professorCue: "Ponte com Física 1 · Quociente de Newton",
    prompt: "Qual etapa destrava [f(x + h) − f(x)] / h antes de aplicarmos h → 0?",
    options: [
      { id: "a", label: "Colocar h em evidência no numerador e cancelar com o h de baixo", correct: true },
      { id: "b", label: "Trocar h por 0 logo na expressão inicial" },
      { id: "c", label: "Substituir f(x + h) por f(x) + f(h)" },
    ],
    explanation:
      "É o mesmo corte do Δt na velocidade instantânea da Física 1: fatorar h elimina o denominador zero!",
    xpReward: 15,
  },
];

export function getEpisodeCheckpoints(episodeId: string): LessonCheckpoint[] {
  return VIDEO_CHECKPOINTS.filter((cp) => cp.episodeId === episodeId);
}

export function resolveCheckpointTimeSec(
  cp: LessonCheckpoint,
  scenes: Array<{ id: string; startSec: number; endSec: number }>
): number {
  if (typeof cp.triggerSec === "number" && Number.isFinite(cp.triggerSec)) {
    return cp.triggerSec;
  }
  const sc = scenes.find((s) => s.id === cp.sceneId);
  if (!sc) return 0;
  const span = Math.max(0.5, sc.endSec - sc.startSec);
  const clamped = Math.max(0.08, Math.min(0.92, cp.triggerSceneRatio));
  return Number((sc.startSec + span * clamped).toFixed(2));
}
