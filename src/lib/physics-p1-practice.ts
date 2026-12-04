import { differentiatePoly, evalPoly, formatPolyUnicode, type PowerTerm } from "./physics-math";
import { P1_FAMILIES, type P1Family } from "./physics-p1-sources";

export interface P1Field {
  label: string;
  unit: string;
  expected: number | PowerTerm[];
}

interface P1Item {
  prompt: string;
  fields: P1Field[];
  hint: string;
  method: string;
}

export interface P1Problem {
  family: P1Family;
  seed: number;
  statement: string;
  items: P1Item[];
  parameters: Record<string, number>;
}

const g = 10;
const rad = Math.PI / 180;
const numeric = (label: string, expected: number, unit: string): P1Field => ({ label, expected, unit });
const polynomial = (label: string, expected: PowerTerm[], unit: string): P1Field => ({ label, expected, unit });
const item = (prompt: string, fields: P1Field[], hint: string, method: string): P1Item =>
  ({ prompt, fields, hint, method });

function kinematics(seed: number, pick: (n: number) => number): P1Problem {
  const x = [{ coef: 1 + pick(4), exp: 1 + pick(3) }];
  const cubic = pick(2) === 1;
  const b = 2 + pick(6);
  const c = [0.5, 1, 2][pick(3)];
  const y = [{ coef: -c, exp: cubic ? 3 : 2 }, { coef: b, exp: cubic ? 2 : 1 }];
  const hit = b / c;
  const from = hit > 3 ? pick(2) : 0;
  const to = from + Math.min(1, hit / 2);
  const { vTerms: vx, aTerms: ax } = differentiatePoly(x);
  const { vTerms: vy, aTerms: ay } = differentiatePoly(y);
  const peak = cubic ? 2 * b / (3 * c) : b / (2 * c);
  const value = (terms: PowerTerm[], t: number) => evalPoly(terms, t) ?? 0;
  const average = (terms: PowerTerm[]) => (value(terms, to) - value(terms, from)) / (to - from);
  return {
    family: "kinematics", seed,
    parameters: { xCoefficient: x[0].coef, xPower: x[0].exp, yNegative: c, yPositive: b, yPower: y[0].exp, hit, peak },
    statement: `Uma partícula tem posição r⃗(t) = (${formatPolyUnicode(x)}; ${formatPolyUnicode(y)}) em metros, com t em segundos. Considere t ≥ 0 e o solo em y = 0. Para as médias use [${from}; ${to}] s.`,
    items: [
      item("Escreva as componentes de velocidade e aceleração em função de t.", [polynomial("vₓ", vx, "m/s"), polynomial("vᵧ", vy, "m/s"), polynomial("aₓ", ax, "m/s²"), polynomial("aᵧ", ay, "m/s²")],
        "Derive x e y separadamente e repita a operação nas velocidades.",
        "Aplique d(ctⁿ)/dt = cn tⁿ⁻¹ a cada termo. As unidades mudam de m para m/s e depois para m/s²."),
      item("Calcule as componentes das médias vetoriais.", [numeric("vₘₓ", average(x), "m/s"), numeric("vₘᵧ", average(y), "m/s"), numeric("aₘₓ", average(vx), "m/s²"), numeric("aₘᵧ", average(vy), "m/s²")],
        "Calcule cada diferença como valor final menos inicial.",
        "Divida as diferenças de posição e velocidade pelo intervalo. Derivar para achar a velocidade instantânea é uma operação diferente."),
      item("Encontre o instante de altura máxima.", [numeric("t no máximo", peak, "s")],
        "Procure onde vᵧ = 0 e o sinal de vᵧ muda de positivo para negativo.",
        "A raiz positiva de vᵧ dá o máximo dentro do trecho físico. Verifique o sinal nos dois lados e compare com as extremidades."),
      item("Qual é a altura máxima?", [numeric("y máximo", value(y, peak), "m")],
        "Substitua o instante encontrado na função vertical de posição.",
        "Avalie y(t) no instante de altura máxima. O valor é uma coordenada vertical em metros."),
      item("Determine o instante e as coordenadas do impacto após a partida.", [numeric("t de impacto", hit, "s"), numeric("x de impacto", value(x, hit), "m"), numeric("y de impacto", 0, "m")],
        "Iguale a coordenada vertical a zero e fatore a potência comum de t.",
        "A raiz t = 0 indica a partida. A outra raiz é o retorno ao solo. Use esse instante em x(t) e y(t)."),
    ],
  };
}

function ramp(seed: number, pick: (n: number) => number): P1Problem {
  const angle = 25 + pick(36);
  const vertical = pick(2) === 1;
  const givenHeight = pick(2) === 1;
  const length = 2 + pick(8);
  const mass = 2 + pick(6);
  const alpha = (vertical ? 90 - angle : angle) * rad;
  const height = givenHeight ? length : length * Math.tan(alpha);
  const normal = mass * g * Math.cos(alpha);
  const parallel = mass * g * Math.sin(alpha);
  return {
    family: "ramp", seed, parameters: { angle, vertical: +vertical, alpha, height, mass, normal, parallel },
    statement: `Um bloco de ${mass} kg parte do repouso no topo de uma rampa sem atrito. Sua ${givenHeight ? "altura" : "base horizontal"} mede ${length} m e a rampa faz ${angle}° com a ${vertical ? "vertical" : "horizontal"}. Use g = 10 m/s². Adote o eixo paralelo positivo rampa abaixo e o perpendicular positivo para fora.`,
    items: [
      item("Qual é o ângulo entre a rampa e a horizontal?", [numeric("α", alpha / rad, "°")], "Localize o arco e o ângulo reto.", "O ângulo da rampa com a vertical complementa o ângulo em relação à horizontal."),
      item("Calcule o peso paralelo, o peso perpendicular e a normal com seus sinais.", [numeric("P paralelo", parallel, "N"), numeric("P perpendicular", -normal, "N"), numeric("N perpendicular", normal, "N")],
        "A normal aponta para fora da superfície. O peso aponta verticalmente para baixo.", "Projete o peso nos eixos. A aceleração perpendicular é zero, então N equilibra a componente perpendicular."),
      item("Determine a aceleração paralela à rampa.", [numeric("a paralelo", parallel / mass, "m/s²")], "Some as forças paralelas.", "Só o peso paralelo contribui. Divida essa componente pela massa."),
      item("Calcule os trabalhos do peso e da normal até a base.", [numeric("W peso", mass * g * height, "J"), numeric("W normal", 0, "J")],
        "O trabalho do peso depende da queda vertical.", "Se foi dada a base, H = base · tan α. O peso realiza +mgH. A normal faz 90° com o deslocamento e realiza trabalho zero."),
      item("Com U = 0 na base, determine a energia mecânica e a rapidez final.", [numeric("E mecânica", mass * g * height, "J"), numeric("Rapidez", Math.sqrt(2 * g * height), "m/s")],
        "Compare o topo e a base usando a conservação da energia.", "No topo E = mgH. Na base, E = mv²/2. Cancele a massa e extraia a raiz positiva."),
    ],
  };
}

function systems(family: "painter" | "chain", seed: number, pick: (n: number) => number): P1Problem {
  const m1 = 1 + pick(4);
  const m2 = 1 + pick(4);
  const m3 = 1 + pick(4);
  const a = (1 + pick(4)) / 2;
  const effective = g + a;
  if (family === "painter") {
    const painter = 60 + 5 * m1;
    const platform = 20 + 5 * m2;
    const t = (painter + platform) * effective / 2;
    const normal = painter * effective - t;
    return {
      family, seed, parameters: { painter, platform, a, t, normal },
      statement: `Um pintor de ${painter} kg sobre uma plataforma de ${platform} kg puxa a extremidade livre de uma corda ideal. A outra ponta está presa à plataforma e a roldana está fixa no teto. Ambos sobem com a = ${a} m/s². Use g = 10 m/s² e sentido positivo para cima.`,
      items: [
        item("Quantos ramos da corda exercem força externa para cima no conjunto?", [numeric("Ramos", 2, "")], "Um ramo puxa a mão. Observe onde o outro termina.", "A corda exerce tração na mão e no ponto de fixação da plataforma."),
        item("Escreva as componentes verticais dos dois pesos.", [numeric("P pintor", -painter * g, "N"), numeric("P plataforma", -platform * g, "N")], "O peso tem sentido oposto ao eixo positivo.", "Multiplique cada massa por g e aplique o sinal negativo."),
        item("Determine a tração comum aos dois ramos.", [numeric("T", t, "N")], "Some as equações de Newton do pintor e da plataforma.", "Somando T + N − mₚg = mₚa e T − N − mₗg = mₗa resulta 2T = (mₚ + mₗ)(g + a)."),
        item("Qual é a componente vertical da força da plataforma no pintor?", [numeric("N no pintor", normal, "N")], "Isole o pintor.", "Use N = mₚ(g + a) − T. A normal que a plataforma aplica ao pintor aponta para cima."),
        item("Qual é a componente vertical da força do pintor na plataforma?", [numeric("N na plataforma", -normal, "N")], "Compare o par de interação entre plataforma e pintor.", "A terceira lei de Newton dá o mesmo módulo e o sentido oposto no outro corpo."),
      ],
    };
  }
  const force = (m1 + m2 + m3) * effective;
  return {
    family, seed, parameters: { m1, m2, m3, a, force },
    statement: `Três elos de ${m1}, ${m2} e ${m3} kg, na ordem de cima para baixo, estão ligados em linha vertical. Uma força de ${force} N puxa o primeiro elo para cima. Use g = 10 m/s² e sentido positivo para cima.`,
    items: [
      item("Qual é a componente vertical do peso total?", [numeric("P total", -(m1 + m2 + m3) * g, "N")], "Some primeiro as massas.", "O peso total aponta para baixo e vale −(m₁ + m₂ + m₃)g."),
      item("Qual é a componente da força resultante externa sobre a corrente?", [numeric("ΣF externa", (m1 + m2 + m3) * a, "N")], "Trate os três elos como um corpo.", "Some a força aplicada com o peso total. As forças entre elos se cancelam no conjunto."),
      item("Determine a aceleração da corrente.", [numeric("a", a, "m/s²")], "Divida a força resultante pela massa total.", "Use ΣF externa = (m₁ + m₂ + m₃)a."),
      item("Qual é a força que o elo inferior exerce sobre o elo do meio?", [numeric("F₃ sobre ₂", -m3 * effective, "N")], "Isole o elo inferior e use o par ação e reação.", "O elo do meio puxa o inferior para cima com m₃(g + a). O elo inferior exerce a força oposta sobre o do meio."),
      item("Qual é a força que o elo superior exerce sobre o elo do meio?", [numeric("F₁ sobre ₂", (m2 + m3) * effective, "N")], "Isole os dois elos abaixo do ponto de contato.", "O elo superior precisa acelerar a massa m₂ + m₃ e equilibrar seu peso."),
    ],
  };
}

function circular(family: "pendulum" | "dome" | "loop" | "bowl", seed: number, pick: (n: number) => number): P1Problem {
  const radius = 2 + pick(7);
  const mass = 1 + pick(5);
  const angle = 20 + pick(25);
  const horizontal = pick(2) === 1;
  const cos = Math.cos(angle * rad);
  const sin = Math.sin(angle * rad);
  const height = (family === "dome" ? cos : family === "loop" ? 1 + cos : 1 - cos) * radius;
  const startHeight = family === "loop" ? radius * (2.6 + pick(3) * 0.2) : radius;
  const speedSquared = 2 * g * (startHeight - height);
  const aRad = speedSquared / radius;
  const centerForce = mass * (family === "dome" || family === "loop" ? g * cos : -g * cos);
  const support = family === "dome" ? centerForce - mass * aRad : mass * aRad - centerForce;
  const force = family === "pendulum" ? "Tração" : "Normal";
  const setup = {
    pendulum: "Uma bolinha é solta com o fio ideal na horizontal. Tome o ponto mais baixo como nível zero.",
    dome: "Um cubo parte do repouso de um ponto arbitrariamente próximo ao topo de uma semiesfera externa. Tome o centro como nível zero.",
    loop: `Um bloco parte do repouso a ${startHeight.toFixed(2)} m do fundo de um loop. Avalie A no quadrante superior.`,
    bowl: "Um bloco parte do repouso na borda de uma vasilha semiesférica. Tome o fundo como nível zero.",
  };
  const verticalAxis = family === "dome" || family === "loop" ? "vertical para cima" : "vertical para baixo";
  const angleText = horizontal ? `${90 - angle}° com a horizontal` : `${angle}° com a ${verticalAxis}`;
  const contactAngle = Math.acos(2 / 3) / rad;
  return {
    family, seed, parameters: { radius, mass, angle, horizontal: +horizontal, startHeight, height, support },
    statement: `${setup[family]} A massa mede ${mass} kg e o raio ou comprimento mede ${radius} m. O raio que passa por A faz ${angleText}. Use g = 10 m/s², despreze atritos e tome o sentido radial para o centro.`,
    items: [
      item("Calcule a altura de A em relação ao nível zero.", [numeric("h em A", height, "m")],
        "Faça a projeção vertical do raio, tomando cuidado com a origem.",
        family === "dome" ? "O centro é o nível zero. Use R cos θ, com θ medido desde a vertical." : family === "loop"
          ? "O centro já está R acima do fundo. Some a ele a projeção vertical R cos θ."
          : "O ponto mais baixo é o nível zero. Subtraia de R a projeção vertical R cos θ."),
      item("Calcule a energia mecânica e a rapidez em A.", [numeric("E mecânica", mass * g * startHeight, "J"), numeric("Rapidez em A", Math.sqrt(speedSquared), "m/s")],
        "A normal ou a tração perpendicular à trajetória ideal tem trabalho zero.",
        "Da conservação mgh₀ = mv²/2 + mgh vem v = √(2g(h₀ − h))."),
      item("Calcule os módulos das componentes centrípeta e tangencial em A.", [numeric("a centrípeta", aRad, "m/s²"), numeric("|a tangencial|", g * sin, "m/s²")],
        "A componente radial depende da rapidez. A tangencial é dada pela projeção do peso.",
        "Use v²/R na direção radial. Na tangente apenas o peso tem componente, de módulo mg sen θ."),
      item(`Determine o módulo da força de vínculo em A (${force.toLowerCase()}).`, [numeric(force, support, "N")],
        "Projete cada força no eixo que aponta para o centro e aplique a segunda lei.",
        family === "dome" ? "mg cos θ − N = mv²/R. A normal aponta para fora da semiesfera."
          : family === "loop" ? "N + mg cos θ = mv²/R no quadrante superior."
          : `${force} − mg cos θ = mv²/R. A força de vínculo aponta para o centro.`),
      family === "dome" ? item("Em qual ângulo medido da vertical para cima o cubo perde o contato?", [numeric("θ de desprendimento", contactAngle, "°")],
        "No limite, a normal chega a zero.", "Combine mg cos θ = mv²/R com v² = 2gR(1 − cos θ). Daí cos θ = 2/3.")
        : family === "loop" ? item("Para H = 2R, ache o ângulo de perda de contato a partir da vertical para cima. Ache também a altura mínima para completar o loop.", [numeric("θ de desprendimento", contactAngle, "°"), numeric("H mínima", 2.5 * radius, "m")],
          "Imponha N = 0 no desprendimento. Para completar, examine o topo.", "Para H = 2R, v² = 2gR(1 − cos θ) e N = 0 dá cos θ = 2/3. No topo, v² mínima = gR e H mínima = 2R + R/2.")
        : item("Calcule a rapidez e a força de vínculo no fundo.", [numeric("Rapidez no fundo", Math.sqrt(2 * g * radius), "m/s"), numeric(force, 3 * mass * g, "N")],
          "No fundo, a projeção radial do peso é −mg.", "A queda de altura R dá v² = 2gR. A força de vínculo vale mg + mv²/R = 3mg."),
    ],
  };
}

export function generateP1Problem(family: P1Family, seed: number): P1Problem {
  let state = (seed >>> 0) ^ ((Object.keys(P1_FAMILIES).indexOf(family) + 1) * 0x9e3779b9);
  const pick = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 2 ** 32 * n);
  };
  if (family === "kinematics") return kinematics(seed, pick);
  if (family === "ramp") return ramp(seed, pick);
  if (family === "painter" || family === "chain") return systems(family, seed, pick);
  return circular(family, seed, pick);
}

const CIRCULAR = ["pendulum", "dome", "loop", "bowl"] as const;

export function generateP1Exam(seed: number): P1Problem[] {
  const variant = seed >>> 0;
  return [
    generateP1Problem("kinematics", variant),
    generateP1Problem(CIRCULAR[variant % CIRCULAR.length], variant),
    generateP1Problem(Math.floor(variant / CIRCULAR.length) % 2 === 0 ? "painter" : "chain", variant),
    generateP1Problem("ramp", variant),
  ];
}

export function p1VariantKey(problem: P1Problem) {
  let hash = 2166136261;
  for (const character of problem.statement) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function formatP1Value(expected: P1Field["expected"]): string {
  return typeof expected === "number"
    ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4, useGrouping: false }).format(expected)
    : formatPolyUnicode(expected);
}
