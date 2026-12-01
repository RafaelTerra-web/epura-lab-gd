import { DEFAULT_PHYSICS_LAB_STATE, type PhysicsLabState } from "./physics-math";

export type PhysicsExamListId = "p1" | "p2";

export type PhysicsDiagramKind =
  | "vector2d"
  | "chain4"
  | "crate-angle"
  | "bowl"
  | "painter-pulley"
  | "ramp-block"
  | "line-integral"
  | "two-blocks"
  | "pendulum"
  | "spring-cannon"
  | "table-pulley"
  | "ballistic-pendulum"
  | "cylinder-inertia"
  | "beam-cable"
  | "particles-cm"
  | "canoe"
  | "car-crash-2d"
  | "atwood-pulley"
  | "rod-axis"
  | "collision-1d"
  | "ladder"
  | "rolling-cylinder"
  | "grid-cm"
  | "collision-2d";

export interface PhysicsExamQuestion {
  id: string;
  listId: PhysicsExamListId;
  qNum: number;
  number: string;
  blockId: string;
  blockLabel: string;
  title: string;
  coveredInClass: boolean;
  priorityTag: string;
  diagram: PhysicsDiagramKind;
  statement: string[];
  steps: Array<{ item: string; formula: string; explanation: string }>;
  finalAnswers: string[];
  studyTip: string;
  labState?: PhysicsLabState;
}

export const PHYSICS_P1_BLOCKS = [
  { id: "all", label: "Todas (18)" },
  { id: "cinematica-2d", label: "Cinemática 2D · Aula 3 (6)" },
  { id: "newton-atrito", label: "Leis de Newton & Atrito (6)" },
  { id: "energia-circular", label: "Energia & Circular (3)" },
  { id: "trabalho-integral", label: "Trabalho ∫ F·dr (3)" },
] as const;

export const PHYSICS_P2_BLOCKS = [
  { id: "all", label: "Todas (15)" },
  { id: "sistemas-cm", label: "Sistemas & Centro de Massa (4)" },
  { id: "colisoes", label: "Colisões & Pêndulo Balístico (5)" },
  { id: "estatica-torque", label: "Estática & Torque (2)" },
  { id: "inercia-rotacao", label: "Momento de Inércia & Rotação (4)" },
] as const;

export const PHYSICS_EXAM_QUESTIONS: PhysicsExamQuestion[] = [
  /* ================================================================
   * LISTA P1 — 18 QUESTÕES (UERJ · 1ª PROVA)
   * ================================================================ */
  {
    id: "p1-q01",
    listId: "p1",
    qNum: 1,
    number: "P1 · Q. 01",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "Trajetória Parabólica r(t) = (20t, −2t² + 20t)",
    coveredInClass: true,
    priorityTag: "Conteúdo da Aula 3!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (20t, −2t² + 20t). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 1 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima (para t > 0).",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo (y = 0).",
    ],
    steps: [
      {
        item: "a)",
        formula: "v(t) = (20, −4t + 20) m/s   ·   a(t) = (0, −4) m/s²",
        explanation: "Derive cada componente em t: d(20t)/dt = 20 e d(−2t²+20t)/dt = −4t+20. Derivando novamente: a(t) = (0, −4).",
      },
      {
        item: "b)",
        formula: "v_méd = (20, 18) m/s   ·   a_méd = (0, −4) m/s²",
        explanation: "r(0)=(0,0) e r(1)=(20,18) ⇒ v_méd = (r(1)−r(0))/1 = (20,18). Como v(0)=(20,20) e v(1)=(20,16), a_méd = (0,−4).",
      },
      {
        item: "c)",
        formula: "v_y(t) = −4t + 20 = 0  ⇒  t = 5 s",
        explanation: "Na altura máxima, a velocidade vertical zera (a partícula para de subir, mantendo v_x = 20 m/s).",
      },
      {
        item: "d)",
        formula: "y_máx = y(5) = −2(5)² + 20(5) = −50 + 100 = 50 m",
        explanation: "Substitua t = 5 s na coordenada y(t).",
      },
      {
        item: "e)",
        formula: "−2t² + 20t = 0  ⇔  2t(−t + 10) = 0  ⇒  t = 10 s",
        explanation: "t = 0 é o lançamento; por simetria da parábola, toca o solo em t = 2 × 5 = 10 s.",
      },
    ],
    finalAnswers: [
      "a) v(t) = (20, −4t + 20) m/s; a(t) = (0, −4) m/s²",
      "b) v_méd(0→1) = (20, 18) m/s; a_méd(0→1) = (0, −4) m/s²",
      "c) t = 5 s  ·  d) y_máx = 50 m  ·  e) t_solo = 10 s",
    ],
    studyTip: "Use o mesmo algoritmo do exercício Top 10 da lousa (note que aqui a_y = −4 m/s², não −10!).",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q01",
      planarT: 5,
      planarT1: 0,
      planarT2: 1,
      showShadows: true,
    },
  },
  {
    id: "p1-q02",
    listId: "p1",
    qNum: 2,
    number: "P1 · Q. 02",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Corrente Vertical com 4 Elos Puxada por 52 N",
    coveredInClass: false,
    priorityTag: "Dinâmica · Leis de Newton",
    diagram: "chain4",
    statement: [
      "Uma corrente com quatro elos (1 kg cada) é puxada para cima por uma força vertical de módulo igual a 52 N.",
      "a) Desenhe um diagrama das forças que atuam sobre cada elo.",
      "b) Escolha um sistema de referência e escreva as forças nesse referencial.",
      "c) Escreva as leis de Newton para o problema e deduza as equações pertinentes.",
      "d) Calcule a aceleração da corrente.",
      "e) Calcule as forças que atuam nos elos.",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "Eixo +y vertical para cima · P_elo = mg = 10 N (usando g = 10 m/s²)",
        explanation: "Cada elo tem massa m = 1 kg e peso P = 10 N para baixo. O elo 1 (topo) sofre F = 52 N p/ cima e T₁₂ p/ baixo; elo 2 sofre T₁₂ p/ cima e T₂₃ p/ baixo; elo 3 sofre T₂₃ p/ cima e T₃₄ p/ baixo; elo 4 (base) sofre apenas T₃₄ p/ cima e seu peso P.",
      },
      {
        item: "c–d)",
        formula: "F − 4mg = 4ma  ⇒  52 − 40 = 4a  ⇒  a = 3 m/s²",
        explanation: "Somando as 4 equações da 2ª Lei de Newton (F_res = ma), as trações internas se cancelam e obtemos a aceleração do conjunto para cima.",
      },
      {
        item: "e)",
        formula: "T₃₄ = 13 N  ·  T₂₃ = 26 N  ·  T₁₂ = 39 N",
        explanation: "De baixo para cima: T₃₄ = 1(g+a) = 13 N; T₂₃ = 2(g+a) = 26 N; T₁₂ = 3(g+a) = 39 N. No topo: F − T₁₂ − P = 52 − 39 − 10 = 3 N = 1·a (confere!).",
      },
    ],
    finalAnswers: [
      "a = 3 m/s² para cima (com g = 10 m/s²)",
      "Trações entre elos: T₁₂ = 39 N, T₂₃ = 26 N, T₃₄ = 13 N",
      "Força resultante em cada elo de 1 kg: F_res = 3 N para cima",
    ],
    studyTip: "Cada elo de baixo para cima sustenta o peso + inércia de todos os elos abaixo dele: k × m(g + a).",
  },
  {
    id: "p1-q03",
    listId: "p1",
    qNum: 3,
    number: "P1 · Q. 03",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Caixote Puxado em Ângulo θ com Velocidade Constante",
    coveredInClass: false,
    priorityTag: "Dinâmica · Atrito & Trabalho",
    diagram: "crate-angle",
    statement: [
      "Um caixote de massa m é puxado por meio de uma corda com velocidade constante. A tração na corda é T e o ângulo entre a corda e a horizontal é θ.",
      "a) Escolha um referencial e desenhe um diagrama das forças que atuam sobre o caixote.",
      "b) Calcule a força que o solo exerce no caixote.",
      "c) Calcule o coeficiente de atrito entre o solo e o caixote.",
      "d) Calcule o trabalho realizado por cada uma das forças em um deslocamento de D metros.",
      "e) Qual seria a aceleração do caixote se o coeficiente de atrito baixasse, repentinamente, para a metade do seu valor?",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "N = mg − T·sen θ   ·   f_at = T·cos θ   ·   F_solo = √(N² + f_at²)",
        explanation: "Velocidade constante ⇒ ΣF = 0. Na vertical: N + T·sen θ − mg = 0 ⇒ N = mg − T·sen θ. O solo exerce a Normal N e o Atrito f_at!",
      },
      {
        item: "c)",
        formula: "μ = f_at / N = (T·cos θ) / (mg − T·sen θ)",
        explanation: "Na horizontal: f_at = μN = T·cos θ.",
      },
      {
        item: "d)",
        formula: "W_T = T·D·cos θ  ·  W_at = −T·D·cos θ  ·  W_P = W_N = 0",
        explanation: "Peso e Normal são perpendiculares ao deslocamento (trabalho zero). A soma W_total = 0 confirma ΔK = 0 (velocidade constante).",
      },
      {
        item: "e)",
        formula: "a = [T·cos θ − (μ/2)N] / m = (T·cos θ) / (2m)",
        explanation: "Se μ cai à metade, o atrito f'_at cai de T·cos θ para ½ T·cos θ, sobrando força resultante ½ T·cos θ!",
      },
    ],
    finalAnswers: [
      "b) N = mg − T senθ e f_at = T cosθ (módulo total F_solo = √(N² + f_at²))",
      "c) μ = (T cosθ) / (mg − T senθ)",
      "d) W_T = T D cosθ, W_at = −T D cosθ, W_P = W_N = 0",
      "e) a = (T cosθ) / (2m)",
    ],
    studyTip: "Atenção ao item (b): a força que o solo exerce tem componente vertical (N) e horizontal (f_at)!",
  },
  {
    id: "p1-q04",
    listId: "p1",
    qNum: 4,
    number: "P1 · Q. 04",
    blockId: "energia-circular",
    blockLabel: "Energia & Dinâmica Circular",
    title: "Cubo de Gelo em Vasilha Semiesférica de Raio R",
    coveredInClass: false,
    priorityTag: "Energia + Força Centrípeta",
    diagram: "bowl",
    statement: [
      "Considere uma vasilha semi-esférica de raio R. Um cubo de gelo de massa m cai da borda da vasilha (desconsidere o atrito).",
      "a) Qual o módulo da velocidade do cubo de gelo quando ele passa pelo fundo da vasilha?",
      "b) Faça um diagrama das forças que atuam no cubo de gelo quando ele passa pelo fundo da vasilha.",
      "c) Qual a força que a vasilha exerce sobre o cubo de gelo quando este passa pelo fundo da vasilha?",
      "d) Qual o módulo da velocidade do cubo de gelo no ponto A (ângulo θ com a vertical)?",
      "e) Qual a força que a vasilha exerce sobre o cubo de gelo quando este passa no ponto A?",
    ],
    steps: [
      {
        item: "a)",
        formula: "mgR = ½ m v_fundo²  ⇒  v_fundo = √(2gR)",
        explanation: "Sistema conservativo (sem atrito e Normal perpendicular à trajetória). Descida vertical h = R.",
      },
      {
        item: "b–c)",
        formula: "N − mg = m v_fundo² / R = 2mg  ⇒  N = 3mg",
        explanation: "No fundo da vasilha, atuam Peso (para baixo) e Normal (para cima), gerando resultante centrípeta para o centro.",
      },
      {
        item: "d–e)",
        formula: "v_A = √(2gR·cos θ)   ·   N_A = 3mg·cos θ",
        explanation: "No ponto A (ângulo θ em relação à vertical), o cubo desceu h = R·cos θ. Logo ½mv_A² = mgR cosθ e N_A − mg cosθ = mv_A²/R = 2mg cosθ!",
      },
    ],
    finalAnswers: [
      "a) v_fundo = √(2gR)  ·  c) N_fundo = 3mg",
      "d) v_A = √(2gR cosθ)  ·  e) N_A = 3mg cosθ",
    ],
    studyTip: "No ponto mais baixo (θ = 0°), cos 0° = 1 e recuperamos v = √(2gR) e N = 3mg!",
  },
  {
    id: "p1-q05",
    listId: "p1",
    qNum: 5,
    number: "P1 · Q. 05",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "Alcance Longo r(t) = (60t, −5t² + 80t)",
    coveredInClass: true,
    priorityTag: "Conteúdo da Aula 3!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (60t, −5t² + 80t). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 1 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima (para t > 0).",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo.",
    ],
    steps: [
      {
        item: "a)",
        formula: "v(t) = (60, −10t + 80) m/s   ·   a(t) = (0, −10) m/s²",
        explanation: "Derivando: dx/dt = 60, dy/dt = −10t + 80; segunda derivada: a = (0, −10).",
      },
      {
        item: "b)",
        formula: "v_méd = (60, 75) m/s   ·   a_méd = (0, −10) m/s²",
        explanation: "r(0)=(0,0) e r(1)=(60,75) ⇒ v_méd = (60,75). Como a(t) é constante, a_méd = (0, −10).",
      },
      {
        item: "c–d–e)",
        formula: "t_máx = 8 s   ·   y_máx = 320 m   ·   t_solo = 16 s",
        explanation: "−10t + 80 = 0 ⇒ t = 8 s. y(8) = −5(64) + 80(8) = 320 m. Solo y = 0 ⇒ t(−5t + 80) = 0 ⇒ t = 16 s.",
      },
    ],
    finalAnswers: [
      "a) v(t) = (60, −10t + 80) m/s; a(t) = (0, −10) m/s²",
      "b) v_méd = (60, 75) m/s; a_méd = (0, −10) m/s²",
      "c) t = 8 s  ·  d) y_máx = 320 m  ·  e) t_solo = 16 s",
    ],
    studyTip: "Pratique exatamente no Lab 2D alternando para o preset Q05!",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q05",
      planarT: 8,
      planarT1: 0,
      planarT2: 1,
      showShadows: true,
    },
  },
  {
    id: "p1-q06",
    listId: "p1",
    qNum: 6,
    number: "P1 · Q. 06",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Pintor (80 kg) + Plataforma (40 kg) com Roldana Ideal",
    coveredInClass: false,
    priorityTag: "Dinâmica · Sistemas Acoplados",
    diagram: "painter-pulley",
    statement: [
      "Um pintor de 80 kg está sobre uma plataforma de 40 kg suspensa por uma roldana ideal. Puxando a corda ele faz a plataforma subir com aceleração de 1/2 m/s².",
      "a) Desenhe o diagrama de forças que atuam no pintor e na plataforma e escolha um sistema de referência.",
      "b) Escreva as forças no referencial escolhido.",
      "c) Escreva as leis de Newton para o pintor e para a plataforma.",
      "d) Determine cada uma das forças que atuam no pintor.",
      "e) Determine cada uma das forças que atuam na plataforma.",
    ],
    steps: [
      {
        item: "a–c)",
        formula: "Pintor: T + N − P_p = m_p·a   |   Plataforma: T − N − P_plat = m_plat·a",
        explanation: "A corda passa pela roldana ideal, então os DOIS lados puxam com a mesma tensão T! No pintor atuam T (cima), Normal N da plataforma (cima) e peso P_p = 800 N (baixo). Na plataforma atuam T (cima), N do pintor (baixo) e P_plat = 400 N (baixo).",
      },
      {
        item: "d)",
        formula: "2T − 1200 = 120(0,5) = 60  ⇒  T = 630 N  ⇒  N = 800 + 40 − 630 = 210 N",
        explanation: "Somando as duas equações: 2T − 1200 = 60 ⇒ T = 630 N. Voltando na equação do pintor: N = 210 N (com g = 10 m/s²; com g = 9,8 dá T = 618 N e N = 206 N).",
      },
      {
        item: "e)",
        formula: "Plataforma: T = 630 N (↑), N = 210 N (↓), P_plat = 400 N (↓)",
        explanation: "Conferência: 630 − 210 − 400 = 20 N = 40 kg × 0,5 m/s²!",
      },
    ],
    finalAnswers: [
      "Tensão na corda: T = 630 N (p/ g = 10 m/s²)",
      "Normal entre pintor e plataforma: N = 210 N",
      "Pesos: P_pintor = 800 N, P_plataforma = 400 N",
    ],
    studyTip: "Clássico! Quando o pintor puxa a própria corda, a tensão T aparece puxando TANTO o pintor quanto a plataforma para cima (2T no sistema!).",
  },
  {
    id: "p1-q07",
    listId: "p1",
    qNum: 7,
    number: "P1 · Q. 07",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Bloco em Rampa de Altura h, Ângulo θ e Atrito μ",
    coveredInClass: false,
    priorityTag: "Plano Inclinado + Energia",
    diagram: "ramp-block",
    statement: [
      "Um bloco de massa m é colocado no topo de uma rampa de altura h que faz um ângulo θ com a horizontal. Supondo que o bloco vai deslizar, e que o coeficiente de atrito cinético vale μ, responda:",
      "a) Escolha um referencial e desenhe um diagrama das forças que atuam sobre o bloco.",
      "b) Calcule as forças que atuam no bloco.",
      "c) Calcule a aceleração do bloco.",
      "d) Calcule o trabalho de cada uma das forças que atua sobre o bloco do início ao fim da rampa.",
      "e) Calcule a energia mecânica do bloco no fim da rampa.",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "P = mg · N = mg cosθ · f_at = μ mg cosθ",
        explanation: "Eixo +x descendo a rampa e +y perpendicular para cima.",
      },
      {
        item: "c)",
        formula: "ma = mg senθ − μ mg cosθ  ⇒  a = g(senθ − μ cosθ)",
        explanation: "Aplicando ΣF_x = ma ao longo da rampa.",
      },
      {
        item: "d)",
        formula: "W_P = mgh · W_N = 0 · W_at = −μ mgh cotgθ",
        explanation: "O comprimento da rampa é L = h / senθ. Logo W_at = −(μ mg cosθ)(h / senθ) = −μ mgh cotgθ.",
      },
      {
        item: "e)",
        formula: "E_mec,f = E_mec,i + W_at = mgh(1 − μ cotgθ)",
        explanation: "Pelo Teorema da Energia Mecânica, apenas o atrito dissipa energia ao longo da descida.",
      },
    ],
    finalAnswers: [
      "b) N = mg cosθ, f_at = μ mg cosθ, P = mg",
      "c) a = g(senθ − μ cosθ)",
      "d) W_P = mgh, W_N = 0, W_at = −μ mgh cotgθ",
      "e) E_f = mgh(1 − μ cotgθ)",
    ],
    studyTip: "Note que toda a rampa tem comprimento L = h / sen θ — esse é o truque para eliminar L e escrever tudo em função da altura h!",
  },
  {
    id: "p1-q08",
    listId: "p1",
    qNum: 8,
    number: "P1 · Q. 08",
    blockId: "trabalho-integral",
    blockLabel: "Trabalho por Integral de Linha",
    title: "Trabalho de F = (y, 3x) de (0,0) até (1,1) em 3 Caminhos",
    coveredInClass: false,
    priorityTag: "Integral de Linha ∫ F · dr",
    diagram: "line-integral",
    statement: [
      "Considere um objeto sujeito a uma força F dada por F = (y, 3x). Calcule o trabalho dessa força do ponto r = (0,0) até o ponto r = (1,1) nos seguintes caminhos:",
      "a) y = x",
      "b) y = x²",
      "c) y = x³",
    ],
    steps: [
      {
        item: "a) y = x",
        formula: "dy = dx  ⇒  W = ∫₀¹ (x dx + 3x dx) = ∫₀¹ 4x dx = 2 J",
        explanation: "Substitua y = x e dy = dx na integral de linha W = ∫ (F_x dx + F_y dy).",
      },
      {
        item: "b) y = x²",
        formula: "dy = 2x dx  ⇒  W = ∫₀¹ (x² dx + 3x·2x dx) = ∫₀¹ 7x² dx = 7/3 J",
        explanation: "Como o trabalho muda com o caminho, F NÃO é uma força conservativa!",
      },
      {
        item: "c) y = x³",
        formula: "dy = 3x² dx  ⇒  W = ∫₀¹ (x³ dx + 3x·3x² dx) = ∫₀¹ 10x³ dx = 10/4 = 5/2 J",
        explanation: "Derivando y = x³ obtemos dy = 3x² dx; integrando de 0 a 1 dá 5/2.",
      },
    ],
    finalAnswers: [
      "a) W = 2  ·  b) W = 7/3  ·  c) W = 5/2 (em unidades de energia / Joules)",
    ],
    studyTip: "Como ∂F_y/∂x = 3 ≠ ∂F_x/∂y = 1, o campo é não-conservativo — por isso cada caminho dá um trabalho diferente!",
  },
  {
    id: "p1-q09",
    listId: "p1",
    qNum: 9,
    number: "P1 · Q. 09",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "Aceleração Variável em X: r(t) = (t³, −5t² + 20t)",
    coveredInClass: true,
    priorityTag: "Aula 3 + Pegadinha aₓ(t)=6t!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (t³, −5t² + 20t). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 2 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima para t > 0.",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo (y = 0).",
    ],
    steps: [
      {
        item: "a)",
        formula: "v(t) = (3t², −10t + 20) m/s   ·   a(t) = (6t, −10) m/s²",
        explanation: "Aqui x(t) = t³ gera v_x = 3t² e aceleração horizontal VARIÁVEL a_x(t) = 6t!",
      },
      {
        item: "b)",
        formula: "v_méd(0→2) = (4, 10) m/s   ·   a_méd(0→2) = (6, −10) m/s²",
        explanation: "r(2)=(8, 20) e r(0)=(0,0) ⇒ Δr/2 = (4,10). Já v(2)=(12,0) e v(0)=(0,20) ⇒ Δv/2 = (6, −10). Repare que a_méd ≠ a(t)!",
      },
      {
        item: "c–d–e)",
        formula: "t_máx = 2 s   ·   y_máx = 20 m   ·   t_solo = 4 s",
        explanation: "v_y = −10t + 20 = 0 ⇒ t = 2 s; y(2) = −20 + 40 = 20 m; y = 0 ⇒ t = 4 s.",
      },
    ],
    finalAnswers: [
      "a) v(t) = (3t², −10t + 20); a(t) = (6t, −10)",
      "b) v_méd(0→2) = (4, 10) m/s; a_méd(0→2) = (6, −10) m/s²",
      "c) t = 2 s  ·  d) y_máx = 20 m  ·  e) t_solo = 4 s",
    ],
    studyTip: "Questão favorita de prova para ver se você percebe que a_x = 6t depende do tempo!",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q09",
      planarT: 2,
      planarT1: 0,
      planarT2: 2,
      showShadows: true,
    },
  },
  {
    id: "p1-q10",
    listId: "p1",
    qNum: 10,
    number: "P1 · Q. 10",
    blockId: "trabalho-integral",
    blockLabel: "Trabalho por Integral de Linha",
    title: "Trabalho de F = (y, −x) de (0,0) até (1,1) em 6 Caminhos",
    coveredInClass: false,
    priorityTag: "Integral de Linha + Atenção!",
    diagram: "line-integral",
    statement: [
      "Considere um objeto sujeito a uma força F dada por F = (y, −x). Calcule o trabalho dessa força do ponto r = (0,0) até o ponto r = (1,1) nos seguintes caminhos:",
      "a) y = 2x   b) y = x²   c) y = x³   d) y = 2x³   e) y = x⁴   f) y = x",
    ],
    steps: [
      {
        item: "Fórmula Geral",
        formula: "W = ∫₀¹ [ y(x) − x · y'(x) ] dx",
        explanation: "Como F_x = y e F_y = −x, temos F·dr = y dx − x dy = (y − x y'(x)) dx.",
      },
      {
        item: "b, c, e, f (passam por (1,1))",
        formula: "b) −1/3  ·  c) −1/2  ·  e) −3/5  ·  f) 0",
        explanation: "Padrão geral para y = xⁿ: W = ∫₀¹ (xⁿ − n xⁿ) dx = (1 − n)/(n + 1)! Teste: n=1→0; n=2→−1/3; n=3→−1/2; n=4→−3/5!",
      },
      {
        item: "a) y=2x  e  d) y=2x³ (Alerta da Lista)",
        formula: "OBS: Para x=1, y=2x dá (1,2) e y=2x³ dá (1,2) ≠ (1,1)!",
        explanation: "Nota rigorosa para a prova: as curvas (a) e (d) passam por (1,2) e não por (1,1) (erro de digitação do PDF original). Se integradas em x∈[0,1] dão −1 e −1 respectivamente — vale avisar o professor na prova!",
      },
    ],
    finalAnswers: [
      "b) W = −1/3  ·  c) W = −1/2  ·  e) W = −3/5  ·  f) W = 0",
      "Obs. (a) y=2x e (d) y=2x³ não contêm (1,1) (para x∈[0,1] até (1,2) resultam ambos em −1).",
    ],
    studyTip: "Fórmula de bolso para y = xⁿ em F = (y, −x): W = (1 − n)/(n + 1)!",
  },
  {
    id: "p1-q11",
    listId: "p1",
    qNum: 11,
    number: "P1 · Q. 11",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "EXERCÍCIO 'TOP 10' DA LOUSA: r(t) = (40t, −5t² + 30t)",
    coveredInClass: true,
    priorityTag: "TOP 10 DA AULA 3!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (40t, −5t² + 30t). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 2 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima para t > 0.",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo (y = 0).",
    ],
    steps: [
      {
        item: "a)",
        formula: "v(t) = (40, −10t + 30) m/s   ·   a(t) = (0, −10) m/s²",
        explanation: "Mesmo cálculo das Fotos 6 e 7 da lousa!",
      },
      {
        item: "b) (t=0→2s)",
        formula: "v_méd(0→2) = (40, 20) m/s   ·   a_méd(0→2) = (0, −10) m/s²",
        explanation: "r(2) = (80, 40) e r(0) = (0, 0) ⇒ v_méd = (80/2, 40/2) = (40, 20). (Na lousa, t=0→1s deu (40, 25)).",
      },
      {
        item: "c)",
        formula: "v_y = −10t + 30 = 0  ⇒  t = 3 s",
        explanation: "No ponto mais alto, a componente vertical v_y se anula.",
      },
      {
        item: "d)",
        formula: "y_máx = −5(3)² + 30(3) = −45 + 90 = 45 m",
        explanation: "Substitua t = 3 s em y(t).",
      },
      {
        item: "e)",
        formula: "−5t² + 30t = 0  ⇒  t = 6 s",
        explanation: "t = 0 (partida) e t = 6 s (impacto no solo).",
      },
    ],
    finalAnswers: [
      "a) v(t) = (40, −10t + 30) m/s; a(t) = (0, −10) m/s²",
      "b) v_méd(0→2) = (40, 20) m/s; a_méd = (0, −10) m/s²",
      "c) t = 3 s  ·  d) y_máx = 45 m  ·  e) t_solo = 6 s",
    ],
    studyTip: "É o exercício EXATO do quadro da Aula 3 (só trocando Δt = 1s por Δt = 2s no item b) + itens c, d, e!",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q11",
      planarT: 3,
      planarT1: 0,
      planarT2: 2,
      showShadows: true,
    },
  },
  {
    id: "p1-q12",
    listId: "p1",
    qNum: 12,
    number: "P1 · Q. 12",
    blockId: "energia-circular",
    blockLabel: "Energia & Dinâmica Circular",
    title: "Pêndulo Simples Largado da Horizontal (Fio L)",
    coveredInClass: false,
    priorityTag: "Energia + Tração no Fio",
    diagram: "pendulum",
    statement: [
      "Uma bolinha de massa m amarrada a um fio de comprimento L é largada (v₀ = 0) na posição horizontal. Calcule:",
      "a) Qual deve ser o módulo da velocidade da bolinha no ponto mais baixo?",
      "b) O módulo da força que o fio faz na bolinha no ponto mais baixo.",
      "c) O módulo da velocidade da bolinha no ponto A (ângulo θ com a vertical).",
      "d) O módulo da força que o fio faz na bolinha no ponto A.",
      "e) Qual deveria ser a velocidade v₀ mínima inicial para dar a volta completa?",
    ],
    steps: [
      {
        item: "a–b) Ponto B",
        formula: "v_B = √(2gL)   ·   T_B = 3mg",
        explanation: "Mesma matemática da vasilha (Q04), trocando Normal por Tração: T_B − mg = mv_B²/L = 2mg ⇒ T_B = 3mg!",
      },
      {
        item: "c–d) Ponto A",
        formula: "v_A = √(2gL cosθ)   ·   T_A = 3mg cosθ",
        explanation: "Queda vertical Δh = L cosθ. T_A − mg cosθ = mv_A²/L = 2mg cosθ ⇒ T_A = 3mg cosθ.",
      },
      {
        item: "e) Volta completa",
        formula: "½ m v₀² = mgL + ½ m (gL)  ⇒  v₀ = √(3gL)",
        explanation: "Como o fio NÃO empurra (só puxa, T ≥ 0), no topo da circunferência (altura L acima do ponto inicial) é preciso v_topo ≥ √(gL)!",
      },
    ],
    finalAnswers: [
      "a) v_B = √(2gL)  ·  b) T_B = 3mg",
      "c) v_A = √(2gL cosθ)  ·  d) T_A = 3mg cosθ",
      "e) v₀,mín = √(3gL)",
    ],
    studyTip: "Na condição mínima de fio sem afrouxar no topo: T = 0 ⇒ mg = mv_topo²/L ⇒ v_topo = √(gL).",
  },
  {
    id: "p1-q13",
    listId: "p1",
    qNum: 13,
    number: "P1 · Q. 13",
    blockId: "trabalho-integral",
    blockLabel: "Trabalho por Integral de Linha",
    title: "Trabalho de F = (2y, −x) de (0,0) até (1,1) em 5 Caminhos",
    coveredInClass: false,
    priorityTag: "Integral de Linha ∫ F · dr",
    diagram: "line-integral",
    statement: [
      "Considere um objeto sujeito a uma força F dada por F = (2y, −x). Calcule o trabalho dessa força do ponto r = (0,0) até o ponto r = (1,1) nos seguintes caminhos:",
      "a) y = x   b) y = x²   c) y = x³   d) y = 2x² − x   e) y = x⁴",
    ],
    steps: [
      {
        item: "a–c)",
        formula: "a) 1/2   ·   b) 0   ·   c) −1/4",
        explanation: "W = ∫₀¹ (2y − x y'(x)) dx. Em (a): ∫₀¹ x dx = 1/2. Em (b): ∫₀¹ (2x² − 2x²) dx = 0! Em (c): ∫₀¹ (2x³ − 3x³) dx = −1/4.",
      },
      {
        item: "d) y = 2x² − x",
        formula: "dy = (4x − 1)dx  ⇒  ∫₀¹ [2(2x²−x) − x(4x−1)] dx = ∫₀¹ (−x) dx = −1/2",
        explanation: "Todos os termos em x² cancelam (4x² − 4x²) e sobra apenas −x!",
      },
      {
        item: "e) y = x⁴",
        formula: "∫₀¹ (2x⁴ − 4x⁴) dx = −2/5",
        explanation: "Padrão geral para y = xⁿ em F=(2y, −x): (2 − n)/(n + 1).",
      },
    ],
    finalAnswers: [
      "a) 1/2  ·  b) 0  ·  c) −1/4  ·  d) −1/2  ·  e) −2/5",
    ],
    studyTip: "Na curva y = x², a força F = (2y, −x) é sempre perpendicular ou se compensa exatamente dando trabalho ZERO!",
  },
  {
    id: "p1-q14",
    listId: "p1",
    qNum: 14,
    number: "P1 · Q. 14",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "Projétil Veloz r(t) = (120t, −5t² + 160t)",
    coveredInClass: true,
    priorityTag: "Conteúdo da Aula 3!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (120t, −5t² + 160t). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 1 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima (para t > 0).",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo (y = 0).",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "v(t) = (120, −10t + 160) · a(t) = (0, −10) · v_méd(0→1) = (120, 155)",
        explanation: "Derivação direta em X e Y; para t=0→1s, r(1)=(120, 155).",
      },
      {
        item: "c–d–e)",
        formula: "t_máx = 16 s   ·   y_máx = 1280 m   ·   t_solo = 32 s",
        explanation: "−10t + 160 = 0 ⇒ t = 16 s; y(16) = −5(256) + 160(16) = 1280 m; solo em t = 32 s.",
      },
    ],
    finalAnswers: [
      "a) v(t) = (120, −10t + 160) m/s; a(t) = (0, −10) m/s²",
      "b) v_méd = (120, 155) m/s; a_méd = (0, −10) m/s²",
      "c) t = 16 s  ·  d) y_máx = 1280 m  ·  e) t_solo = 32 s",
    ],
    studyTip: "Atalho de conferência: em y = −5t² + v₀y·t, sempre vale y_máx = v₀y² / 20 = 160² / 20 = 1280 m!",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q14",
      planarT: 16,
      planarT1: 0,
      planarT2: 1,
      showShadows: true,
    },
  },
  {
    id: "p1-q15",
    listId: "p1",
    qNum: 15,
    number: "P1 · Q. 15",
    blockId: "cinematica-2d",
    blockLabel: "Cinemática Vetorial 2D",
    title: "PEGADINHA CÚBICA: r(t) = (t, t³ − 2t²)",
    coveredInClass: true,
    priorityTag: "Pegadinha de Prova!",
    diagram: "vector2d",
    statement: [
      "Uma partícula move-se no plano e a sua posição (r em metros) em função do tempo (t em segundos) é descrita pela função vetorial r(t) = (t, t³ − 2t²). Calcule:",
      "a) A velocidade e a aceleração da partícula em função do tempo.",
      "b) A velocidade média e a aceleração média entre os instantes t = 0 e t = 1 s.",
      "c) O instante de tempo em que a partícula alcança a altura máxima (para t > 0).",
      "d) A altura máxima alcançada (y_máx).",
      "e) O instante de tempo em que a partícula bate no solo (y = 0).",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "v(t) = (1, 3t² − 4t) · a(t) = (0, 6t − 4) · v_méd(0→1) = (1, −1) · a_méd(0→1) = (0, −1)",
        explanation: "Note que a_y(t) = 6t − 4 varia no tempo! v(0)=(1,0) e v(1)=(1,−1) ⇒ a_méd = (0, −1).",
      },
      {
        item: "c–d) Atenção!",
        formula: "v_y = 3t² − 4t = 0 (t>0) ⇒ t = 4/3 s · y(4/3) = −32/27 m (MÍNIMO local!)",
        explanation: "O professor manteve o texto padrão da P1, mas como a_y > 0 depois de t = 2/3 s, t = 4/3 s é um VALE MÍNIMO (abaixo do chão y=0)! Para t → ∞, y → +∞ sem teto.",
      },
      {
        item: "e)",
        formula: "y = t²(t − 2) = 0  ⇒  t = 2 s",
        explanation: "A partícula afunda até y = −32/27 m em t = 4/3 s e cruza y = 0 subindo em t = 2 s.",
      },
    ],
    finalAnswers: [
      "a) v(t) = (1, 3t² − 4t); a(t) = (0, 6t − 4)",
      "b) v_méd(0→1) = (1, −1); a_méd(0→1) = (0, −1)",
      "c–d) v_y = 0 ocorre em t = 4/3 s com y = −32/27 m (mínimo local, pois y → +∞ para t > 2 s!)",
      "e) y = 0 para t > 0 ocorre em t = 2 s",
    ],
    studyTip: "Excelente questão para mostrar domínio real: indique o ponto crítico t = 4/3 s e explique que é mínimo local (a'' = 6(4/3)−4 = +4 > 0)!",
    labState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q15",
      planarT: 1.33,
      planarT1: 0,
      planarT2: 1,
      showShadows: true,
    },
  },
  {
    id: "p1-q16",
    listId: "p1",
    qNum: 16,
    number: "P1 · Q. 16",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Dois Blocos (20 kg e 10 kg) Empurrados por 120 N (μ = 0,2)",
    coveredInClass: false,
    priorityTag: "Dinâmica · Força de Contato",
    diagram: "two-blocks",
    statement: [
      "Dois blocos (10 kg e 20 kg) são empurrados por uma força horizontal de 120 N (20 kg atrás recebendo 120 N e empurrando o de 10 kg à frente). O coeficiente de atrito entre os blocos e o solo é 0,2.",
      "a) Desenhe um diagrama das forças que atuam em cada um dos blocos e as escreva em um referencial.",
      "b) Determine a aceleração do conjunto e as forças que atuam em cada bloco.",
      "c) Se a posição dos blocos fosse trocada o que mudaria nas forças e na aceleração?",
      "d) Calcule o trabalho das forças em um arraste de 2 m.",
      "e) Se os blocos se encontravam em repouso, calcule a energia cinética dos blocos após o arraste de 2 m.",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "a = (120 − 60) / 30 = 2 m/s²   ·   Força de contato N_c = 40 N",
        explanation: "Atrito total = μ(m₁+m₂)g = 0,2(300) = 60 N (40 N no bloco 20 kg + 20 N no bloco 10 kg). No bloco de 10 kg: N_c − 20 = 10·2 ⇒ N_c = 40 N.",
      },
      {
        item: "c) Trocando posição",
        formula: "a = 2 m/s² (NÃO muda!)  ·  N_c passa de 40 N para 80 N!",
        explanation: "Se o bloco de 20 kg for empurrado na frente, o contato precisa acelerar 20 kg + vencer 40 N de atrito: N_c = 20·2 + 40 = 80 N.",
      },
      {
        item: "d–e)",
        formula: "W_F = 240 J, W_at = −120 J, W_res = 120 J = K_final",
        explanation: "K₁₀ = 40 J e K₂₀ = 80 J (total K = 120 J).",
      },
    ],
    finalAnswers: [
      "b) a = 2 m/s²; f_at(20kg)=40 N, f_at(10kg)=20 N, contato N_c = 40 N",
      "c) Aceleração não muda (2 m/s²), mas o contato dobra para N_c = 80 N",
      "d–e) W_total = K_total = 120 J (40 J no de 10 kg e 80 J no de 20 kg)",
    ],
    studyTip: "Aceleração depende da massa TOTAL, mas a força de contato entre eles depende apenas de quem vai NA FRENTE!",
  },
  {
    id: "p1-q17",
    listId: "p1",
    qNum: 17,
    number: "P1 · Q. 17",
    blockId: "energia-circular",
    blockLabel: "Energia & Lançamento Horizontal",
    title: "Canhão-de-Mola na Bancada (m = 50 g, k = 500 N/m, h = 20 cm)",
    coveredInClass: false,
    priorityTag: "Energia Elástica + Queda 2D",
    diagram: "spring-cannon",
    statement: [
      "Uma bolinha de massa m = 50 g é colocada no canhão-de-mola. Sabendo que k = 500 N/m, compressão x = 4 cm e altura da mesa h = 20 cm:",
      "a) Qual a energia mecânica inicial da bolinha?",
      "b) Qual a velocidade da bolinha quando ela chega à boca do canhão?",
      "c) O tempo que a bolinha leva para alcançar o solo.",
      "d) A velocidade da bolinha no instante imediatamente anterior ao choque com o solo.",
      "e) O ponto em que a bolinha toca o solo (sua posição quando chega no chão).",
    ],
    steps: [
      {
        item: "a)",
        formula: "E_el = ½ k x² = 0,40 J   |   E_mec(solo=0) = 0,40 + mgh = 0,50 J",
        explanation: "Converta tudo para SI: m = 0,05 kg, x = 0,04 m, h = 0,20 m! ½(500)(0,04)² = 0,40 J; mgh = 0,05·10·0,20 = 0,10 J.",
      },
      {
        item: "b)",
        formula: "½ m v₀² = 0,40  ⇒  v₀ = √(0,80 / 0,05) = √16 = 4 m/s",
        explanation: "Toda energia elástica vira cinética horizontal na boca do canhão.",
      },
      {
        item: "c–d–e)",
        formula: "t = 0,2 s   ·   v_solo = (4, −2) m/s (|v| = √20 ≈ 4,47 m/s)   ·   x = 0,8 m",
        explanation: "Queda vertical h = ½gt² ⇒ 0,20 = 5t² ⇒ t = 0,2 s. v_y = −gt = −2 m/s. Alcance horizontal x = v₀·t = 4 × 0,2 = 0,8 m (80 cm da base).",
      },
    ],
    finalAnswers: [
      "a) E_el = 0,40 J (total c/ solo=0: 0,50 J)  ·  b) v_boca = 4 m/s",
      "c) t = 0,2 s  ·  d) v_solo = (4, −2) m/s (módulo 2√5 m/s)  ·  e) (0,8 m ; 0)",
    ],
    studyTip: "Nunca esqueça de converter g → kg (0,05) e cm → m (0,04 e 0,20) antes de aplicar a fórmula!",
  },
  {
    id: "p1-q18",
    listId: "p1",
    qNum: 18,
    number: "P1 · Q. 18",
    blockId: "newton-atrito",
    blockLabel: "Leis de Newton & Atrito",
    title: "Bloco na Mesa (20 kg, μ = 0,2) Ligado a Bloco Suspenso (30 kg)",
    coveredInClass: false,
    priorityTag: "Dinâmica · Mesa + Roldana",
    diagram: "table-pulley",
    statement: [
      "Considere o sistema com bloco m = 20 kg sobre mesa horizontal (μ = 0,2) ligado por fio e roldana ideal a M = 30 kg pendurado:",
      "a) Faça um diagrama das forças que atuam sobre os blocos, escolha um referencial e escreva as forças.",
      "b) Calcule as forças que atuam nos blocos.",
      "c) Calcule a aceleração dos blocos.",
      "d) Calcule o trabalho dessas forças em um deslocamento de 3 m.",
      "e) Partindo do repouso, qual a variação de energia cinética do sistema em 3 m?",
    ],
    steps: [
      {
        item: "a–c)",
        formula: "a = (P_M − f_at) / (m + M) = (300 − 40) / 50 = 5,2 m/s²",
        explanation: "f_at = μmg = 0,2 × 200 = 40 N; P_M = 300 N (g = 10 m/s²).",
      },
      {
        item: "b)",
        formula: "T = 20(5,2) + 40 = 144 N  ·  N = P_m = 200 N  ·  P_M = 300 N  ·  f_at = 40 N",
        explanation: "Confira em M: P_M − T = 300 − 144 = 156 N = 30 × 5,2!",
      },
      {
        item: "d–e)",
        formula: "W_PM = +900 J, W_at = −120 J, W_T = ±432 J (soma 0) ⇒ ΔK = 780 J",
        explanation: "Trabalho líquido = 900 − 120 = 780 J.",
      },
    ],
    finalAnswers: [
      "b) T = 144 N, N = P_m = 200 N, f_at = 40 N, P_M = 300 N",
      "c) a = 5,2 m/s²",
      "d) W_PM = +900 J, W_at = −120 J, W_T(m) = +432 J, W_T(M) = −432 J",
      "e) ΔK = 780 J",
    ],
    studyTip: "Os trabalhos das tensões internas sempre somam zero (+432 − 432 = 0)!",
  },

  /* ================================================================
   * LISTA P2 — 15 QUESTÕES (UERJ · 2ª PROVA)
   * ================================================================ */
  {
    id: "p2-q01",
    listId: "p2",
    qNum: 1,
    number: "P2 · Q. 01",
    blockId: "colisoes",
    blockLabel: "Colisões & Pêndulo Balístico",
    title: "Pêndulo Balístico: Bala (10 g, 500 m/s) em Bloco (5 kg)",
    coveredInClass: false,
    priorityTag: "Momento Linear + Energia",
    diagram: "ballistic-pendulum",
    statement: [
      "Uma bala de massa m = 10 g é disparada com velocidade de 500 m/s para dentro de um bloco de madeira de massa M = 5 kg pendurado por dois fios longos.",
      "a) Escreva a quantidade de movimento (momento linear) do sistema bloco + bala antes da colisão.",
      "b) Calcule a velocidade do sistema bloco + bala logo após o impacto.",
      "c) Calcule a energia cinética da bala antes da colisão.",
      "d) Qual a porcentagem de energia mecânica dissipada no processo de colisão?",
      "e) Qual a altura h atingida pelo conjunto?",
    ],
    steps: [
      {
        item: "a–b)",
        formula: "Q_i = 0,01 · 500 = 5 kg·m/s   ⇒   v_f = 5 / 5,01 ≈ 0,998 m/s",
        explanation: "Na colisão perfeitamente inelástica, Q se conserva: m v₀ = (m + M) v_f.",
      },
      {
        item: "c–d)",
        formula: "K_i = ½(0,01)(500)² = 1250 J  ·  K_f ≈ 2,495 J  ⇒  99,8% dissipada!",
        explanation: "A fração que sobra é m/(m+M) = 0,01/5,01 ≈ 0,20%, logo 99,80% vira calor/deformação!",
      },
      {
        item: "e)",
        formula: "h = v_f² / (2g) = (0,998)² / 20 ≈ 0,0498 m ≈ 5,0 cm",
        explanation: "Após o impacto, a subida conserva energia mecânica.",
      },
    ],
    finalAnswers: [
      "a) Q_i = 5,0 kg·m/s  ·  b) v_f = 500/501 ≈ 0,998 m/s",
      "c) K_i = 1250 J  ·  d) 99,8% dissipada  ·  e) h ≈ 5,0 cm (g = 10 m/s²)",
    ],
    studyTip: "Nunca iguale ½ m v₀² = (m+M)gh direto! Na colisão inelástica perde-se 99,8% da energia!",
  },
  {
    id: "p2-q02",
    listId: "p2",
    qNum: 2,
    number: "P2 · Q. 02",
    blockId: "inercia-rotacao",
    blockLabel: "Momento de Inércia & Rotação",
    title: "Momento de Inércia I de um Cilindro Maciço pelo Eixo Central",
    coveredInClass: false,
    priorityTag: "Integral de Inércia",
    diagram: "cylinder-inertia",
    statement: [
      "Calcule o momento de inércia I (a 'massa angular') de um cilindro homogêneo de massa M e raio R em relação a um eixo que passa pelo centro da circunferência nas duas faces.",
    ],
    steps: [
      {
        item: "Casca cilíndrica dm",
        formula: "dm = ρ · (2π r dr · H) = (2M / R²) r dr",
        explanation: "Fatie o cilindro em cascas finas de raio r e espessura dr, com ρ = M / (π R² H).",
      },
      {
        item: "Integração 0 → R",
        formula: "I = ∫ r² dm = (2M/R²) ∫₀ᴿ r³ dr = (2M/R²)(R⁴/4) = ½ M R²",
        explanation: "O resultado clássico vale tanto para disco fino quanto para cilindro longo maciço!",
      },
    ],
    finalAnswers: ["I = ½ M R²"],
    studyTip: "A densidade volumétrica cancela com a altura H no final, sobrando só M e R!",
  },
  {
    id: "p2-q03",
    listId: "p2",
    qNum: 3,
    number: "P2 · Q. 03",
    blockId: "estatica-torque",
    blockLabel: "Estática & Torque",
    title: "Barra Articulada (1 m, 10 kg) + Bloco (5 kg) + Cabo BC (T_máx = 600 N)",
    coveredInClass: false,
    priorityTag: "Equilíbrio ΣF=0 & Στ=0",
    diagram: "beam-cable",
    statement: [
      "Um bloco de massa 5 kg está suportado por um cabo preso a uma barra (1 m de comprimento e massa 10 kg) articulada no ponto A. A barra é sustentada por outro cabo BC preso à parede (cos θ = 4/5).",
      "a) Faça o diagrama de forças para a barra e escreva-as em um referencial.",
      "b) Escreva ΣF = 0 e Στ = 0 para a barra e ΣF = 0 para o bloco.",
      "c) Calcule as forças e os torques associados em relação à origem.",
      "d) Se o cabo BC suporta tensão máxima de 600 N, qual a máxima massa pendurada em C sem arrebentar?",
    ],
    steps: [
      {
        item: "a–c)",
        formula: "sen θ = 3/5 · Στ_A = T·L·senθ − P_barra(L/2) − P_bloco·L = 0 ⇒ 0,6T = 50 + 50 ⇒ T = 500/3 ≈ 166,7 N",
        explanation: "Com origem na articulação A, a reação do pino (A_x, A_y) tem torque ZERO! Logo A_x = T cosθ = 400/3 N e A_y = 150 − T senθ = 50 N.",
      },
      {
        item: "d) Massa máxima",
        formula: "0,6 · 600 = 10·g·0,5 + M_máx·g  ⇒  360 = 50 + 10 M_máx  ⇒  M_máx = 31 kg",
        explanation: "Com g = 10 m/s², o limite de 600 N no cabo BC comporta até 31 kg em C!",
      },
    ],
    finalAnswers: [
      "T_BC = 500/3 ≈ 166,7 N · Reação no pino A: A_x = 400/3 N, A_y = 50 N",
      "d) M_máx = 31 kg (usando g = 10 m/s²)",
    ],
    studyTip: "Escolha sempre o pivô A como origem dos torques para eliminar as incógnitas A_x e A_y de uma vez!",
  },
  {
    id: "p2-q04",
    listId: "p2",
    qNum: 4,
    number: "P2 · Q. 04",
    blockId: "sistemas-cm",
    blockLabel: "Sistemas & Centro de Massa",
    title: "Sistema de 2 Partículas (2 kg cada): r₁=(4t, t², 0) e r₂=(2t, t⁴, 0)",
    coveredInClass: true,
    priorityTag: "Usa Derivada da Aula 3!",
    diagram: "particles-cm",
    statement: [
      "Sistema composto por duas partículas de massa 2 kg cada, com posições r₁ = (4t, t², 0) e r₂ = (2t, t⁴, 0). Calcule de (a) a (j): v, a, momento linear p, força F, momento angular L, torque τ de cada partícula e do Centro de Massa / Sistema Total.",
    ],
    steps: [
      {
        item: "a–c) Individual",
        formula: "v₁=(4,2t,0), a₁=(0,2,0), p₁=(8,4t,0), F₁=(0,4,0) | v₂=(2,4t³,0), a₂=(0,12t²,0), p₂=(4,8t³,0), F₂=(0,24t²,0)",
        explanation: "Basta derivar r₁ e r₂ com a regra n·t^(n−1) e multiplicar por m = 2 kg!",
      },
      {
        item: "d–e) L = r×p e τ = r×F",
        formula: "L₁ = (0, 0, 8t²) · τ₁ = (0, 0, 16t) | L₂ = (0, 0, 12t⁴) · τ₂ = (0, 0, 48t³)",
        explanation: "Produto vetorial (x,y,0)×(px,py,0) = (0, 0, x·py − y·px): L₁z = 4t·4t − t²·8 = 8t² (τ₁z = dL₁z/dt = 16t); L₂z = 2t·8t³ − t⁴·4 = 12t⁴ (τ₂z = 2t·24t² = 48t³)!",
      },
      {
        item: "f–j) Centro de Massa & Totais",
        formula: "R_cm = (3t, (t²+t⁴)/2, 0) · V_cm = (3, t+2t³, 0) · A_cm = (0, 1+6t², 0) · P_tot=(12, 4t+8t³, 0) · F_tot=(0, 4+24t², 0) · L_tot=(0,0,8t²+12t⁴) · τ_tot=(0,0,16t+48t³)",
        explanation: "Como m₁ = m₂ = 2 kg, o Centro de Massa é a média aritmética (r₁+r₂)/2 e os totais são a soma direta!",
      },
    ],
    finalAnswers: [
      "1) v₁=(4,2t,0), a₁=(0,2,0), p₁=(8,4t,0), F₁=(0,4,0), L₁=(0,0,8t²), τ₁=(0,0,16t)",
      "2) v₂=(2,4t³,0), a₂=(0,12t²,0), p₂=(4,8t³,0), F₂=(0,24t²,0), L₂=(0,0,12t⁴), τ₂=(0,0,48t³)",
      "CM: R_cm = (3t, (t²+t⁴)/2, 0); P_tot = 4 V_cm; F_tot = 4 A_cm; τ_tot = dL_tot/dt",
    ],
    studyTip: "Excelente prova real na hora da prova: confira sempre se dL/dt bate exatamente com τ = r × F!",
  },
  {
    id: "p2-q05",
    listId: "p2",
    qNum: 5,
    number: "P2 · Q. 05",
    blockId: "sistemas-cm",
    blockLabel: "Sistemas & Centro de Massa",
    title: "Homem (90 kg) e Namorada (60 kg) Trocando de Lugar na Canoa (100 kg, 3 m)",
    coveredInClass: false,
    priorityTag: "Conservação do Centro de Massa",
    diagram: "canoe",
    statement: [
      "Um homem de 90 kg sentado na popa de uma canoa de 100 kg e 3 m de comprimento traz a canoa encostada ao ancoradouro. Na proa está sua namorada (60 kg). Se os dois trocarem de lugar, de que distância a canoa se afastará do ancoradouro?",
    ],
    steps: [
      {
        item: "x_cm constante",
        formula: "ΔX_cm = 0  ⇒  m_H Δx_H + m_N Δx_N + M_c Δx_c = 0",
        explanation: "Sem atrito com a água, não há força externa horizontal: o Centro de Massa permanece parado!",
      },
      {
        item: "Cálculo",
        formula: "90(3 + Δx_c) + 60(−3 + Δx_c) + 100 Δx_c = 0  ⇒  250 Δx_c = −90  ⇒  Δx_c = −0,36 m",
        explanation: "Como o homem mais pesado anda para a frente (+), a canoa recua 36 cm para trás (em direção ao ancoradouro, ou afasta conforme o lado encostado — deslocamento de 36 cm!).",
      },
    ],
    finalAnswers: ["Deslocamento da canoa = 0,36 m (36 cm) no sentido oposto ao movimento do homem"],
    studyTip: "Δx_canoa = −[(m_H − m_N)·L] / (m_H + m_N + M_c) = −[(90−60)·3]/250 = −0,36 m!",
  },
  {
    id: "p2-q06",
    listId: "p2",
    qNum: 6,
    number: "P2 · Q. 06",
    blockId: "colisoes",
    blockLabel: "Colisões & Pêndulo Balístico",
    title: "Colisão 2D de Caminhonete (3 t, 10 m/s N) e Carro (2 t, 20 m/s L)",
    coveredInClass: false,
    priorityTag: "Colisão Inelástica 2D + Atrito",
    diagram: "car-crash-2d",
    statement: [
      "Uma caminhonete (3 t, sul-norte a 10 m/s) colide com um carro (2 t, oeste-leste a 20 m/s). Sabendo que μ = 0,5:",
      "a) As componentes da velocidade do conjunto logo após o choque.",
      "b) A distância entre o ponto de colisão e onde pararam.",
      "c) O trabalho da força do solo durante o arraste.",
      "d) A energia mecânica dissipada na colisão.",
      "e) A energia mecânica dissipada no arraste.",
    ],
    steps: [
      {
        item: "a)",
        formula: "v_x = (2000·20)/5000 = 8 m/s (Leste) · v_y = (3000·10)/5000 = 6 m/s (Norte) · |v| = 10 m/s",
        explanation: "Triângulo 3-4-5! √(8² + 6²) = 10 m/s.",
      },
      {
        item: "b–c–e)",
        formula: "d = v²/(2μg) = 100/(2·0,5·10) = 10 m  ·  W_solo = −250 kJ  ·  E_arraste = 250 kJ",
        explanation: "Energia cinética logo após o choque: ½(5000)(10²) = 250 kJ, totalmente dissipada no arraste!",
      },
      {
        item: "d)",
        formula: "K_antes = ½(3000)(10²) + ½(2000)(20²) = 150 + 400 = 550 kJ ⇒ E_colisão = 550 − 250 = 300 kJ",
        explanation: "300 kJ viraram barulho e lataria amassada; 250 kJ viraram calor nos pneus!",
      },
    ],
    finalAnswers: [
      "a) v_f = (8, 6) m/s (módulo 10 m/s)  ·  b) d = 10 m",
      "c) W_at = −250 kJ  ·  d) ΔE_colisão = 300 kJ  ·  e) ΔE_arraste = 250 kJ",
    ],
    studyTip: "Os números foram escolhidos a dedo para fechar o triângulo 6-8-10!",
  },
  {
    id: "p2-q07",
    listId: "p2",
    qNum: 7,
    number: "P2 · Q. 07",
    blockId: "inercia-rotacao",
    blockLabel: "Momento de Inércia & Rotação",
    title: "Máquina de Atwood com Roldana Maciça (m₁=6 kg, m₂=2 kg, M=3 kg)",
    coveredInClass: false,
    priorityTag: "Rotação τ = Iα",
    diagram: "atwood-pulley",
    statement: [
      "m₁ = 6 kg, m₂ = 2 kg, roldana M = 3 kg e R = 0,2 m (I = MR²/2) sem deslizamento da corda:",
      "a) Diagrama de forças; b) Equações ΣF = ma e Στ = Iα; c) Tensões T₁ e T₂; d) Forças na roldana.",
    ],
    steps: [
      {
        item: "a–c)",
        formula: "a = (m₁−m₂)g / (m₁ + m₂ + M/2) = 40 / 9,5 = 80/19 ≈ 4,21 m/s²",
        explanation: "Como a corda gira a roldana, T₁ ≠ T₂! P₁−T₁=6a; T₂−P₂=2a; (T₁−T₂)R = (½MR²)(a/R) ⇒ T₁−T₂ = (M/2)a = 1,5a.",
      },
      {
        item: "Tensões & Eixo",
        formula: "T₁ = 6(10 − 80/19) = 660/19 ≈ 34,74 N · T₂ = 2(10 + 80/19) = 540/19 ≈ 28,42 N · F_eixo = T₁+T₂+Mg = 1770/19 ≈ 93,16 N",
        explanation: "O eixo sustenta T₁ + T₂ + peso da roldana (30 N).",
      },
    ],
    finalAnswers: [
      "a = 80/19 ≈ 4,21 m/s² (α = a/R ≈ 21,05 rad/s²)",
      "T₁ = 660/19 ≈ 34,74 N  ·  T₂ = 540/19 ≈ 28,42 N",
      "Força para cima do eixo na roldana: 1770/19 ≈ 93,16 N",
    ],
    studyTip: "A massa efetiva que a roldana adiciona à inércia do sistema é sempre I/R² = M/2!",
  },
  {
    id: "p2-q08",
    listId: "p2",
    qNum: 8,
    number: "P2 · Q. 08",
    blockId: "inercia-rotacao",
    blockLabel: "Momento de Inércia & Rotação",
    title: "Momento de Inércia de Barra a 2/5 L da Extremidade",
    coveredInClass: false,
    priorityTag: "Teorema de Steiner",
    diagram: "rod-axis",
    statement: [
      "Uma barra homogênea de massa M e comprimento L. Calcule o momento de inércia (I) da barra em relação a um eixo que passa a 2/5 de uma das extremidades.",
    ],
    steps: [
      {
        item: "Teorema dos Eixos Paralelos",
        formula: "I = I_cm + M d² = (1/12)ML² + M(L/2 − 2L/5)²",
        explanation: "A distância do centro de massa (L/2) até o eixo (2L/5) é d = L/10.",
      },
      {
        item: "Soma das frações",
        formula: "I = (1/12 + 1/100) M L² = (25 + 3)/300 · ML² = (28/300) ML² = (7/75) M L²",
        explanation: "Confere integrando ∫_{-2L/5}^{3L/5} (M/L) x² dx = (M/3L)[(27+8)L³/125] = (7/75)ML²!",
      },
    ],
    finalAnswers: ["I = (7/75) M L²"],
    studyTip: "Conferir via Steiner E via integral direta leva 10 segundos e dá 100% de certeza!",
  },
  {
    id: "p2-q09",
    listId: "p2",
    qNum: 9,
    number: "P2 · Q. 09",
    blockId: "colisoes",
    blockLabel: "Colisões & Pêndulo Balístico",
    title: "Choque Frontal (1 kg a 4 m/s alcançando 2 kg a 2 m/s)",
    coveredInClass: false,
    priorityTag: "Elástica · Parcial · Inelástica",
    diagram: "collision-1d",
    statement: [
      "Choque frontal entre duas bolinhas (m₁ = 1 kg, m₂ = 2 kg, v₁ = 4 m/s, v₂ = 2 m/s, mesmo sentido):",
      "a) Colisão elástica: velocidades finais.",
      "b) 1/12 da energia mecânica inicial dissipada: velocidades finais.",
      "c) Bolinhas ficam coladas: velocidade final.",
      "d) Energia dissipada no item (c).",
    ],
    steps: [
      {
        item: "a) Elástica",
        formula: "v'₁ = 4/3 m/s   ·   v'₂ = 10/3 m/s",
        explanation: "Q = 4 + 4 = 8 kg·m/s; velocidade de aproximação = 4 − 2 = 2 = v'₂ − v'₁.",
      },
      {
        item: "b) ΔK = −1/12 K_i",
        formula: "K_i = 8 + 4 = 12 J ⇒ ΔK = −1 J ⇒ K_f = 11 J ⇒ (v'₁, v'₂) = (2 m/s, 3 m/s)",
        explanation: "Resolvendo v'₁ + 2v'₂ = 8 e ½v'₁² + v'₂² = 11 obtemos a solução física pós-choque (v'₂ ≥ v'₁): v'₁ = 2 m/s e v'₂ = 3 m/s! (A outra raiz é antes do choque: 10/3 e 7/3).",
      },
      {
        item: "c–d) Coladas",
        formula: "v_f = 8/3 m/s   ·   ΔE_diss = 12 − ½(3)(64/9) = 4/3 J",
        explanation: "Colisão totalmente inelástica dissipa 4/3 J (= 1/9 de K_i!).",
      },
    ],
    finalAnswers: [
      "a) v'₁ = 4/3 m/s, v'₂ = 10/3 m/s",
      "b) v'₁ = 2 m/s, v'₂ = 3 m/s",
      "c) v_f = 8/3 m/s  ·  d) ΔE_diss = 4/3 J",
    ],
    studyTip: "No item (b), K_i = 12 J foi escolhido exatamente para que 1/12 de K_i seja 1 J inteiro e feche (2, 3) m/s!",
  },
  {
    id: "p2-q10",
    listId: "p2",
    qNum: 10,
    number: "P2 · Q. 10",
    blockId: "estatica-torque",
    blockLabel: "Estática & Torque",
    title: "Escada Homogênea (m, C, ângulo θ) Apoiada em Parede Lisa",
    coveredInClass: false,
    priorityTag: "Equilíbrio Estático",
    diagram: "ladder",
    statement: [
      "Uma escada homogênea de massa m e comprimento C está apoiada a uma parede absolutamente lisa (ângulo θ com o chão):",
      "a–b) Referencial, diagrama e ΣF = 0, Στ = 0; c) Força da parede; d) Força do chão; e) Coeficiente de atrito mínimo μ_mín.",
    ],
    steps: [
      {
        item: "Equações",
        formula: "N_chão = mg · f_at = N_parede · Στ_base: N_parede·C·senθ = mg·(C/2)·cosθ",
        explanation: "A parede é lisa (sem atrito vertical), então só exerce normal horizontal N_parede.",
      },
      {
        item: "c–e)",
        formula: "N_parede = mg / (2 tg θ) · F_chão = mg√(1 + 1/(4 tg²θ)) · μ_mín = 1 / (2 tg θ) = ½ cotg θ",
        explanation: "Condição de não escorregar: f_at ≤ μ N_chão ⇒ N_parede ≤ μ mg.",
      },
    ],
    finalAnswers: [
      "c) N_parede = (mg)/(2 tg θ)",
      "d) N_chão = mg, f_at = (mg)/(2 tg θ) ⇒ F_chão = mg √(1 + ¼ cotg²θ)",
      "e) μ_mín = (cotg θ)/2 = 1/(2 tg θ)",
    ],
    studyTip: "Quanto menor o ângulo θ (escada mais deitada), maior cotg θ e maior o atrito necessário para ela não escorregar!",
  },
  {
    id: "p2-q11",
    listId: "p2",
    qNum: 11,
    number: "P2 · Q. 11",
    blockId: "inercia-rotacao",
    blockLabel: "Momento de Inércia & Rotação",
    title: "Cilindro Rolando Sem Deslizar na Rampa (vs. Aro)",
    coveredInClass: false,
    priorityTag: "Rolamento + Dinâmica Rotacional",
    diagram: "rolling-cylinder",
    statement: [
      "Cilindro (M, R, I = MR²/2) rola sem deslizar do topo de uma rampa (ângulo θ, altura h):",
      "a–b) Diagrama e ΣF = M A_cm, Στ = I α; c) Força da rampa; d) A_cm; e) ω(t); f) Um aro (I = MR²) gastaria mais ou menos tempo?",
    ],
    steps: [
      {
        item: "a–d)",
        formula: "Mg senθ − f_at = M A_cm  e  f_at·R = (½MR²)(A_cm/R) ⇒ f_at = ½ M A_cm ⇒ A_cm = (2/3) g senθ",
        explanation: "A força da rampa tem N = Mg cosθ e f_at = (1/3) Mg senθ!",
      },
      {
        item: "e–f)",
        formula: "ω(t) = (A_cm / R)·t = (2g senθ / 3R)·t  |  Aro: A_aro = ½ g senθ < (2/3) g senθ ⇒ Aro gasta MAIS tempo!",
        explanation: "O aro concentra toda massa na borda (I = MR²), desviando mais energia para girar e descendo mais devagar!",
      },
    ],
    finalAnswers: [
      "c) N = Mg cosθ e f_at = (1/3) Mg senθ",
      "d) A_cm = (2/3) g senθ  ·  e) ω(t) = [2g senθ / (3R)]·t",
      "f) O aro gasta MAIS tempo (A_aro = ½ g senθ é menor que 2/3 g senθ).",
    ],
    studyTip: "Fórmula universal para rolar sem deslizar: A_cm = g senθ / (1 + I/(MR²))!",
  },
  {
    id: "p2-q12",
    listId: "p2",
    qNum: 12,
    number: "P2 · Q. 12",
    blockId: "sistemas-cm",
    blockLabel: "Sistemas & Centro de Massa",
    title: "Partículas em 3D (2 kg cada): r₁=(0, t², t²) e r₂=(t, t³, 0)",
    coveredInClass: true,
    priorityTag: "Derivadas & Vetores 3D!",
    diagram: "particles-cm",
    statement: [
      "Duas partículas de massa 2 kg cada: r₁ = (0, t², t²) e r₂ = (t, t³, 0). Calcule v, a, p, F de cada partícula, R_cm, V_cm, A_cm, P_tot e F_ext.",
    ],
    steps: [
      {
        item: "k–m)",
        formula: "v₁=(0,2t,2t), a₁=(0,2,2), p₁=(0,4t,4t), F₁=(0,4,4) | v₂=(1,3t²,0), a₂=(0,6t,0), p₂=(2,6t²,0), F₂=(0,12t,0)",
        explanation: "Mesma derivação componente a componente em 3D!",
      },
      {
        item: "n–o)",
        formula: "R_cm=(t/2, (t²+t³)/2, t²/2) · V_cm=(½, t+1.5t², t) · A_cm=(0, 1+3t, 1) · P_tot=(2, 4t+6t², 4t) · F_ext=(0, 4+12t, 4)",
        explanation: "P_tot = p₁ + p₂ = 4 V_cm e F_ext = F₁ + F₂ = 4 A_cm.",
      },
    ],
    finalAnswers: [
      "1) v₁=(0,2t,2t), a₁=(0,2,2), p₁=(0,4t,4t), F₁=(0,4,4)",
      "2) v₂=(1,3t²,0), a₂=(0,6t,0), p₂=(2,6t²,0), F₂=(0,12t,0)",
      "CM: R_cm = (½t, ½(t²+t³), ½t²); P_tot = (2, 4t+6t², 4t); F_ext = (0, 4+12t, 4)",
    ],
    studyTip: "Cada uma das 3 coordenadas deriva de forma totalmente independente!",
  },
  {
    id: "p2-q13",
    listId: "p2",
    qNum: 13,
    number: "P2 · Q. 13",
    blockId: "sistemas-cm",
    blockLabel: "Sistemas & Centro de Massa",
    title: "Centro de Massa de 4 Massas na Grade 4×4 (Lado Unitário a)",
    coveredInClass: false,
    priorityTag: "Centro de Massa Discreto",
    diagram: "grid-cm",
    statement: [
      "Calcule o centro de massa das 4 partículas na grade 4×4 (despreze a massa da grade): 2 kg em (1,0), 1 kg em (2,1), 2 kg em (1,3) e 4 kg em (3,4) em unidades da célula.",
    ],
    steps: [
      {
        item: "Coordenadas da grade",
        formula: "M_tot = 2 + 1 + 2 + 4 = 9 kg",
        explanation: "Tomando o canto inferior esquerdo como origem (0,0) e lado de quadradinho = a: m₁=2kg em (1,0); m₂=1kg em (2,1); m₃=2kg em (1,3); m₄=4kg em (3,4).",
      },
      {
        item: "Média ponderada",
        formula: "X_cm = (2·1 + 1·2 + 2·1 + 4·3)/9 = 18/9 = 2a   ·   Y_cm = (2·0 + 1·1 + 2·3 + 4·4)/9 = 23/9 a",
        explanation: "X_cm = 2 células, Y_cm = 23/9 ≈ 2,56 células!",
      },
    ],
    finalAnswers: [
      "R_cm = ( 2a , (23/9)a ) ≈ ( 2,00 a , 2,56 a ) (tomando o canto inferior esquerdo como (0,0))",
    ],
    studyTip: "Defina claramente onde você colocou a origem (0,0) na figura ao responder na prova!",
  },
  {
    id: "p2-q14",
    listId: "p2",
    qNum: 14,
    number: "P2 · Q. 14",
    blockId: "colisoes",
    blockLabel: "Colisões & Pêndulo Balístico",
    title: "Choque Elástico 2D com Massas Iguais (13 m/s, cos θ = 12/13)",
    coveredInClass: false,
    priorityTag: "Triângulo 5-12-13!",
    diagram: "collision-2d",
    statement: [
      "Uma bolinha de massa m e velocidade 13 m/s colide com outra bolinha de massa m inicialmente em repouso. O choque é elástico e cos θ = 12/13.",
      "a) Escreva as equações de conservação de E_M e Q.",
      "b) Calcule as velocidades finais.",
    ],
    steps: [
      {
        item: "a) Massas iguais!",
        formula: "v₁ + v₂ = v₀  e  v₁² + v₂² = v₀²  ⇒  v₁ ⊥ v₂  (α + θ = 90°!)",
        explanation: "Em colisão elástica 2D com massas iguais e alvo parado, os vetores finais SEMPRE formam um triângulo retângulo de 90°!",
      },
      {
        item: "b) Triângulo 5-12-13",
        formula: "v₁ = 13 · cos θ = 12 m/s   ·   v₂ = 13 · sen θ = 5 m/s   ·   α = arccos(5/13)",
        explanation: "5² + 12² = 25 + 144 = 169 = 13²! O ângulo de espalhamento do alvo é α = 90° − θ (sen α = 12/13, cos α = 5/13).",
      },
    ],
    finalAnswers: [
      "a) Q: v₀ = v₁ + v₂; E_M: ½mv₀² = ½mv₁² + ½mv₂² ⇒ vetores finais perpendiculares (90°)",
      "b) v₁ = 12 m/s (a θ com cosθ=12/13) e v₂ = 5 m/s (a 90°−θ do outro lado)",
    ],
    studyTip: "Em colisão elástica 2D de massas iguais com alvo em repouso, os vetores finais SEMPRE saem a 90° entre si!",
  },
  {
    id: "p2-q15",
    listId: "p2",
    qNum: 15,
    number: "P2 · Q. 15",
    blockId: "colisoes",
    blockLabel: "Colisões & Pêndulo Balístico",
    title: "Choque Frontal em Sentidos Opostos (1 kg a +5 m/s vs 6 kg a −1 m/s)",
    coveredInClass: false,
    priorityTag: "Colisão 1D Sinais Opostos",
    diagram: "collision-1d",
    statement: [
      "Choque frontal com m₁ = 1 kg (v₁ = 5 m/s p/ cima) e m₂ = 6 kg (v₂ = 1 m/s p/ baixo):",
      "a) Elástica: velocidades após o choque; b) Coladas: velocidade final; c) Energia dissipada no item (b).",
    ],
    steps: [
      {
        item: "a) Elástica",
        formula: "Q = 1(5) + 6(−1) = −1 kg·m/s  e  v'₂ − v'₁ = 5 − (−1) = 6 ⇒ v'₁ = −37/7 m/s, v'₂ = +5/7 m/s",
        explanation: "A bolinha leve rebate forte para baixo (−5,29 m/s) e a pesada inverte o sentido subindo a +0,71 m/s!",
      },
      {
        item: "b–c) Coladas",
        formula: "v_f = −1/7 m/s (p/ baixo)  ·  K_i = 15,5 J, K_f = 1/14 J  ⇒  ΔE_diss = 108/7 ≈ 15,43 J",
        explanation: "Praticamente toda energia (108/7 J) se dissipa porque os momentos iniciais quase se anulam!",
      },
    ],
    finalAnswers: [
      "a) v'₁ = −37/7 ≈ −5,29 m/s (para baixo), v'₂ = +5/7 ≈ +0,71 m/s (para cima)",
      "b) v_f = −1/7 ≈ −0,14 m/s (para baixo)  ·  c) ΔE_diss = 108/7 ≈ 15,43 J",
    ],
    studyTip: "Cuidado número 1 em colisões 1D: defina o sentido positivo e coloque sinal NEGATIVO (−1 m/s) na bolinha que vem de frente!",
  },
];
