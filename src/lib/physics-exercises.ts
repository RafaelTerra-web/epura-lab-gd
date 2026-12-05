import { DEFAULT_PHYSICS_LAB_STATE, type PhysicsLabState } from "./physics-math";

export type PhysicsExerciseTrack =
  | "fis_cinematica"
  | "fis_derivadas"
  | "fis_aceleracao"
  | "fis_vetores2d"
  | "fis_p1_simulado";

export interface PhysicsExercise {
  id: string;
  track: PhysicsExerciseTrack;
  badge: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  xp: number;
  labState?: PhysicsLabState;
}

export const PHYSICS_EXERCISES: PhysicsExercise[] = [
  /* Track 1: Bolt & Velocidade */
  {
    id: "fc-1",
    track: "fis_cinematica",
    badge: "Usain Bolt · 100m",
    prompt: "Por que descrever os 100m de Usain Bolt (9,58 s) usando apenas v_méd = 10,44 m/s não representa fielmente a corrida?",
    options: [
      "Porque nos primeiros 20m ele ainda acelera atrás de rivais, e entre 60–80m atinge pico > 12 m/s passando todos!",
      "Porque a velocidade média só funciona para movimento circular uniforme.",
      "Porque a distância de 100 metros muda dependendo do observador.",
      "Porque Usain Bolt correu em velocidade constante de 10,44 m/s do início ao fim.",
    ],
    correctIndex: 0,
    hint: "Lembre da comparação entre o Bolt real e o 'Bolt Fantasma' que vimos na Aula 1.",
    explanation:
      "A velocidade média mistura a largada do repouso (0 m/s → atrás nos primeiros 20m) com o pico de ~44,2 km/h (entre 60–80m) dentro de um único número constante fictício.",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 2.88, boltDt: 1.5 },
  },
  {
    id: "fc-2",
    track: "fis_cinematica",
    badge: "Secante → Tangente",
    prompt: "No limite v(t) = lim(Δt→0) [x(t+Δt) − x(t)] / Δt, por que NÃO podemos simplesmente substituir Δt = 0 antes de simplificar?",
    options: [
      "Porque resultaria em 0/0 (indeterminação matemática) — precisamos primeiro fatorar e cortar o Δt!",
      "Porque Δt é sempre maior que 1 segundo na Física.",
      "Porque a velocidade instantânea é igual à posição dividida por zero.",
      "Porque a reta secante se transforma em parábola quando Δt = 0.",
    ],
    correctIndex: 0,
    hint: "O que acontece com o numerador x(t + 0) − x(t) e com o denominador Δt = 0?",
    explanation:
      "Primeiro mantemos Δt ≠ 0, expandimos e colocamos Δt em evidência para cancelar o Δt do denominador. Só depois deixamos os termos restantes com Δt irem a zero!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 1, exp: 3 }] },
  },
  {
    id: "fc-3",
    track: "fis_cinematica",
    badge: "Exemplo da Lousa x = t³",
    prompt: "Para x(t) = t³, na lousa chegamos a v_méd = 3t² | + 3tΔt + Δt². Fazendo Δt → 0, qual é a velocidade instantânea v(t)?",
    options: ["3t²", "3t² + 3t", "t³", "6t"],
    correctIndex: 0,
    hint: "Tudo que fica à direita da barra vertical tem Δt multiplicando!",
    explanation:
      "Quando Δt → 0, tanto 3t·Δt quanto Δt² zeram, restando exatamente v(t) = 3t²!",
    xp: 25,
  },
  /* Track 2: Derivação Mastigada */
  {
    id: "fd-1",
    track: "fis_derivadas",
    badge: "Regra do Tombo",
    prompt: "Qual é a derivada v(t) = dx/dt da função x(t) = 3t⁴ (exemplo exato da Foto 2)?",
    options: ["12t³", "7t³", "3t³", "12t⁴"],
    correctIndex: 0,
    hint: "O expoente 4 tomba MULTIPLICANDO o 3, e depois diminui 1 unidade!",
    explanation:
      "x = 3t⁴ ⇒ v = 3 · 4 · t^(4−1) = 12t³!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 3, exp: 4 }] },
  },
  {
    id: "fd-2",
    track: "fis_derivadas",
    badge: "Regra da Soma & Constante",
    prompt: "Calcule a derivada de x(t) = t² + t³ − 4t + 9:",
    options: ["2t + 3t² − 4", "2t + 3t² − 4 + 9", "t + t² − 4", "2t + 3t²"],
    correctIndex: 0,
    hint: "Derive cada termo separado: constante isolada (9) zera, linear (−4t) vira −4!",
    explanation:
      "(t²)' = 2t; (t³)' = 3t²; (−4t)' = −4; e (9)' = 0. Juntando: v(t) = 2t + 3t² − 4.",
    xp: 25,
  },
  {
    id: "fd-3",
    track: "fis_derivadas",
    badge: "Expoente Negativo",
    prompt: "Reescrevendo x(t) = 1/t² = t⁻², quanto vale sua derivada dx/dt?",
    options: ["−2t⁻³", "−2t⁻¹", "2t⁻³", "1 / (2t)"],
    correctIndex: 0,
    hint: "Cuidado ao subtrair 1 de −2: −2 − 1 = −3!",
    explanation:
      "O −2 tomba na frente e o novo expoente é −2 − 1 = −3, dando −2t⁻³ = −2/t³!",
    xp: 30,
  },
  {
    id: "fd-4",
    track: "fis_derivadas",
    badge: "Raiz como Potência",
    prompt: "Qual é a derivada de x(t) = √t = t¹⁄²?",
    options: ["½ t⁻¹⁄² (ou 1 / (2√t))", "2√t", "½ t¹⁄²", "−½ t⁻³⁄²"],
    correctIndex: 0,
    hint: "½ tomba na frente e ½ − 1 = −½.",
    explanation:
      "(t¹⁄²)' = ½ · t^(½ − 1) = ½ · t⁻¹⁄² = 1 / (2√t)!",
    xp: 30,
  },
  /* Track 3: Aceleração x → v → a */
  {
    id: "fa-1",
    track: "fis_aceleracao",
    badge: "Lousa Foto 4 · x = t¹⁰",
    prompt: "Se a posição é x(t) = t¹⁰, quanto valem respectivamente a velocidade v(t) e a aceleração a(t)?",
    options: ["v = 10t⁹ e a = 90t⁸", "v = 10t⁹ e a = 10t⁸", "v = 9t⁹ e a = 72t⁸", "v = 10t¹⁰ e a = 90t⁹"],
    correctIndex: 0,
    hint: "Derive uma vez (10 tomba); derive a resposta mais uma vez (9 tomba multiplicando o 10!).",
    explanation:
      "v = 10t⁹; derivando de novo: a = 10 · 9 · t^(9−1) = 90t⁸!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "derivative", polyTerms: [{ coef: 1, exp: 10 }] },
  },
  {
    id: "fa-2",
    track: "fis_aceleracao",
    badge: "Acelerar vs Frear",
    prompt: "Em qual situação um móvel está FREANDO (reduzindo o módulo da velocidade)?",
    options: [
      "Quando v(t) e a(t) possuem sinais OPOSTOS (ex.: v = −10 m/s e a = +3 m/s²).",
      "Sempre que a aceleração a(t) é negativa.",
      "Quando v(t) = −10 m/s e a(t) = −2 m/s².",
      "Sempre que a velocidade média é menor que a instantânea.",
    ],
    correctIndex: 0,
    hint: "Se v e a têm o mesmo sinal (− e −, ou + e +), empurram no mesmo sentido!",
    explanation:
      "Só ocorre frenagem quando v e a apontam para lados opostos (produto v·a < 0)!",
    xp: 25,
  },
  /* Track 4: Vetores 2D & Top 10 */
  {
    id: "fv-1",
    track: "fis_vetores2d",
    badge: "Lousa Fotos 3 & 5",
    prompt: "Na lousa, uma partícula foi de rᵢ=(1, 3) em tᵢ=1 s até r_f=(5, 2) em t_f=3 s. Quanto vale v⃗_méd?",
    options: ["(2, −0,5)", "(4, −1)", "(3, 2,5)", "(−2, +0,5)"],
    correctIndex: 0,
    hint: "v⃗_méd = (Δx/Δt, Δy/Δt) com Δt = 3 − 1 = 2 s.",
    explanation:
      "Δr⃗ = (5−1, 2−3) = (4, −1). Dividindo por Δt = 2 s obtemos (4/2, −1/2) = (2, −0,5)!",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "board-curve", planarT: 2, planarT1: 1, planarT2: 3 },
  },
  {
    id: "fv-2",
    track: "fis_vetores2d",
    badge: "Top 10 · Lousa & P1 Q11",
    prompt: "No exercício Top 10, r⃗(t) = (40t, −5t² + 30t). Quanto vale o vetor velocidade v⃗(t) e o vetor aceleração a⃗(t)?",
    options: [
      "v⃗ = (40, −10t + 30) e a⃗ = (0, −10)",
      "v⃗ = (40, −5t + 30) e a⃗ = (0, −5)",
      "v⃗ = (40t, −10t + 30) e a⃗ = (40, −10)",
      "v⃗ = (0, −10t + 30) e a⃗ = (0, −10)",
    ],
    correctIndex: 0,
    hint: "Lembre que derivada de 40t é 40 (constante!), e derivada de 40 é 0!",
    explanation:
      "Derivando X: 40t → 40 → 0. Derivando Y: −5t²+30t → −10t+30 → −10.",
    xp: 25,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11" },
  },
  {
    id: "fv-3",
    track: "fis_vetores2d",
    badge: "1 · Deslocamento não é distância",
    prompt: "Um carrinho parte de (0, 0), anda 3 m para leste e depois 4 m para norte. Qual é o módulo do deslocamento e qual é a distância percorrida?",
    options: ["7 m e 5 m", "5 m e 7 m", "7 m e 7 m", "5 m e 5 m"],
    correctIndex: 1,
    hint: "Desenhe os dois trechos e ligue o começo ao fim com uma única seta.",
    explanation:
      "O deslocamento é (3, 4) m e seu módulo é √(3² + 4²) = 5 m. A distância acompanha o caminho, então vale 3 + 4 = 7 m.",
    xp: 25,
  },
  {
    id: "fv-4",
    track: "fis_vetores2d",
    badge: "2 · Velocidade média vs. instantânea",
    prompt: "Para r⃗(t) = (40t, −5t² + 30t) em metros, compare a velocidade média de t = 1 s a t = 3 s com a velocidade instantânea em t = 3 s. Quais são os vetores, nessa ordem?",
    options: ["(40, 0) e (40, 10) m/s", "(80, 20) e (40, 0) m/s", "(40, 10) e (40, 0) m/s", "(40, 10) e (0, 0) m/s"],
    correctIndex: 2,
    hint: "A média usa as duas posições e Δt = 2 s. A instantânea usa a derivada em t = 3 s.",
    explanation:
      "r⃗(1) = (40, 25) e r⃗(3) = (120, 45). Logo, v⃗_méd = (80, 20)/2 = (40, 10) m/s. Já v⃗(t) = (40, −10t + 30), então v⃗(3) = (40, 0) m/s.",
    xp: 30,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11", planarT: 3, planarT1: 1, planarT2: 3 },
  },
  {
    id: "fv-5",
    track: "fis_vetores2d",
    badge: "3 · Sinais e rapidez",
    prompt: "Na curva r⃗(t) = (2t − 1, −1,5t² + 5,5t − 1), em metros, compare v⃗(1) e v⃗(3). Em qual instante o módulo da velocidade é maior?",
    options: ["Em 1 s, porque a componente vertical é positiva.", "Os módulos são iguais, porque vₓ é constante.", "Em 1 s, porque a aceleração vertical é negativa.", "Em 3 s, porque |vᵧ(3)| > |vᵧ(1)| e vₓ é o mesmo."],
    correctIndex: 3,
    hint: "Use o módulo √(vₓ² + vᵧ²). O sinal de vᵧ indica sentido, não rapidez.",
    explanation:
      "v⃗(1) = (2; 2,5) m/s e v⃗(3) = (2; −3,5) m/s. Como 2² + 3,5² > 2² + 2,5², a rapidez em 3 s é maior, mesmo com vᵧ negativa.",
    xp: 30,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "board-curve", planarT: 3, planarT1: 1, planarT2: 3 },
  },
  {
    id: "fv-6",
    track: "fis_vetores2d",
    badge: "4 · Aceleração e variação da rapidez",
    prompt: "Um projétil segue r⃗(t) = (40t, −5t² + 30t), em metros. Em t = 3 s, o que acontece com sua rapidez instantânea e sua aceleração?",
    options: [
      "A rapidez é 40 m/s, sua taxa de variação é zero e a aceleração é (0, −10) m/s².",
      "A rapidez e a aceleração são ambas zero.",
      "A rapidez é 40 m/s, sua taxa de variação é −10 m/s² e a aceleração é (0, −10) m/s².",
      "A rapidez é zero, mas a aceleração é (0, −10) m/s².",
    ],
    correctIndex: 0,
    hint: "No topo, v⃗ é horizontal e a⃗ vertical. Só a componente da aceleração paralela a v⃗ muda a rapidez naquele instante.",
    explanation:
      "Em 3 s, v⃗ = (40, 0) m/s e a⃗ = (0, −10) m/s². A rapidez é 40 m/s e, como v⃗ · a⃗ = 0, sua taxa naquele instante é zero. A aceleração muda a direção de v⃗.",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11", planarT: 3, planarT1: 1, planarT2: 3 },
  },
  /* Track 5: Simulado Lista P1 UERJ */
  {
    id: "fp-1",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q11 (Top 10)",
    prompt: "Para r⃗(t) = (40t, −5t² + 30t), qual é o instante da altura máxima (t > 0), y_máx e o instante em que bate no solo?",
    options: [
      "t = 3 s, y_máx = 45 m, solo em t = 6 s",
      "t = 6 s, y_máx = 90 m, solo em t = 12 s",
      "t = 1,5 s, y_máx = 33,75 m, solo em t = 3 s",
      "t = 3 s, y_máx = 30 m, solo em t = 6 s",
    ],
    correctIndex: 0,
    hint: "Iguale v_y = −10t + 30 = 0 para achar t_máx, depois jogue em y(t).",
    explanation:
      "v_y = 0 ⇒ t = 3 s. y(3) = −5(9) + 30(3) = 45 m. Solo y = 0 ⇒ t(−5t+30)=0 ⇒ t = 6 s!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q11", planarT: 3 },
  },
  {
    id: "fp-2",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q09",
    prompt: "Na P1 Q09, r⃗(t) = (t³, −5t² + 20t). Qual é a aceleração instantânea a⃗(t) e a média a⃗_méd entre t = 0 e t = 2 s?",
    options: [
      "a⃗(t) = (6t, −10) e a⃗_méd(0→2) = (6, −10)",
      "a⃗(t) = (3t², −10) e a⃗_méd(0→2) = (6, −10)",
      "a⃗(t) = (0, −10) e a⃗_méd(0→2) = (0, −10)",
      "a⃗(t) = (6t, −10) e a⃗_méd(0→2) = (12, −10)",
    ],
    correctIndex: 0,
    hint: "v_x = 3t² ⇒ a_x = 6t. Calcule [v(2) − v(0)] / 2 para a média!",
    explanation:
      "a(t) = (6t, −10). Em t=0, v=(0,20); em t=2, v=(12,0). Logo a_méd = (12/2, −20/2) = (6, −10)!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q09", planarT: 2, planarT1: 0, planarT2: 2 },
  },
  {
    id: "fp-3",
    track: "fis_p1_simulado",
    badge: "Simulado P1 · Q15 (Pegadinha)",
    prompt: "Na P1 Q15, r⃗(t) = (t, t³ − 2t²), igualando v_y = 0 encontramos t = 4/3 s. O que ocorre nesse instante?",
    options: [
      "Um MÍNIMO local com y = −32/27 m (a partícula desce abaixo da origem antes de cruzar y = 0 em t = 2 s!).",
      "Uma altura máxima de y = +32/27 m antes de cair no solo.",
      "A partícula para completamente nos dois eixos (v_x = 0 e v_y = 0).",
      "A partícula bate no solo imediatamente em t = 4/3 s.",
    ],
    correctIndex: 0,
    hint: "Teste o sinal de y(4/3) = (4/3)³ − 2(4/3)²!",
    explanation:
      "y(4/3) = 64/27 − 96/27 = −32/27 m < 0, e para t > 2 s y cresce sem limite: t = 4/3 s é um vale mínimo!",
    xp: 35,
    labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "planar2d", planarPresetId: "p1-q15", planarT: 1.33 },
  },
];
