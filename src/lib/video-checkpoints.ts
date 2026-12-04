export interface CheckpointOption {
  id: string;
  label: string;
  correct?: boolean;
}

export type CheckpointTriggerKind = "rhetorical_question" | "common_doubt";

export const DEFAULT_CHECKPOINT_COUNTDOWN_SEC = 18;

export interface LessonCheckpoint {
  id: string;
  episodeId: string;
  sceneId: string;
  /** Why this pause belongs here: only rhetorical questions or genuine student doubts */
  triggerKind: CheckpointTriggerKind;
  /** Exact spoken phrase in the audio right AFTER which the pause must trigger (before the answer) */
  anchorPhrase: string;
  /** Exact timestamp (seconds) inside the final MP3/WAV if calibrated, overrides triggerSceneRatio */
  triggerSec?: number;
  /** Fallback normalized position 0..1 inside `sceneId` when triggerSec is omitted */
  triggerSceneRatio: number;
  /** Countdown seconds before answer reveal & auto-resume (default: 18) */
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
    id: "cp-fis-p1-distance",
    episodeId: "fis-p1-decifrando",
    sceneId: "displacement",
    triggerKind: "common_doubt",
    anchorPhrase: "Já a distância percorrida mede todo o trajeto.",
    triggerSec: 71.45,
    triggerSceneRatio: 0.846,
    countdownSec: DEFAULT_CHECKPOINT_COUNTDOWN_SEC,
    professorCue: "Distância e deslocamento",
    prompt: "Se a partícula der uma volta antes de chegar a B, o que acontece com o deslocamento de A a B?",
    options: [
      { id: "a", label: "Aumenta na mesma proporção que a distância." },
      { id: "b", label: "Permanece igual, pois as posições inicial e final são as mesmas.", correct: true },
      { id: "c", label: "Passa a ser zero por causa da volta." },
    ],
    explanation: "O deslocamento é a diferença entre posição final e posição inicial. Uma volta pode aumentar a distância percorrida com os mesmos extremos.",
    xpReward: 10,
  },
  {
    id: "cp-fis01-ref",
    episodeId: "fis-ep01",
    sceneId: "ref-frame",
    triggerKind: "rhetorical_question",
    anchorPhrase: "Você está parado ou em movimento?",
    triggerSec: 14.1,
    triggerSceneRatio: 0.42,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Referencial",
    prompt: "Você está sentado dentro de um ônibus andando numa avenida reta. Você está parado ou em movimento?",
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
    id: "cp-fis02-bolt20",
    episodeId: "fis-ep02",
    sceneId: "bolt-start-20m",
    triggerKind: "rhetorical_question",
    anchorPhrase: "Mas se a gente der play na corrida e pausar lá nos primeiros vinte metros, o que acontece?",
    triggerSec: 28.7,
    triggerSceneRatio: 0.68,
    countdownSec: 18,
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
    id: "cp-fis03-slice",
    episodeId: "fis-ep03",
    sceneId: "slice-time",
    triggerKind: "rhetorical_question",
    anchorPhrase: "se toda medição precisa de dois instantes, antes e depois?",
    triggerSec: 8.8,
    triggerSceneRatio: 0.25,
    countdownSec: 18,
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
    triggerKind: "common_doubt",
    anchorPhrase: "por que eu não coloco logo delta t igual a zero na fórmula e pronto?",
    triggerSec: 83.1,
    triggerSceneRatio: 0.31,
    countdownSec: 18,
    professorCue: "Dúvida Clássica · 0/0 na P1",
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
    triggerKind: "rhetorical_question",
    anchorPhrase: "E o segundo termo?",
    triggerSec: 27.8,
    triggerSceneRatio: 0.58,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Binômio de Newton",
    prompt: "Na expansão de (t + Δt)ⁿ, quem é SEMPRE o coeficiente do 2º termo (em Δt¹)?",
    options: [
      { id: "a", label: "Sempre vale 1" },
      { id: "b", label: "Sempre é o próprio expoente n (n·tⁿ⁻¹·Δt)!", correct: true },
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
    triggerKind: "common_doubt",
    anchorPhrase: "Olha o exemplo exato da Foto Dois da lousa: x igual a três t à quarta.",
    triggerSec: 71.1,
    triggerSceneRatio: 0.41,
    countdownSec: 18,
    professorCue: "Dúvida Clássica · Constante Multiplicando",
    prompt: "Aplicando a regra do tombo em x(t) = 3t⁴ (sem zerar o 3!), qual é a velocidade v(t)?",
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
    triggerKind: "common_doubt",
    anchorPhrase: "o menos dois tomba na frente, e atenção ao subtrair um:",
    triggerSec: 165.2,
    triggerSceneRatio: 0.51,
    countdownSec: 18,
    professorCue: "Armadilha Clássica · Expoente Negativo",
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
    triggerKind: "rhetorical_question",
    anchorPhrase: "se v é igual a t elevado a dez, quanto vale a aceleração?",
    triggerSec: 45.3,
    triggerSceneRatio: 0.25,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Foto 4 da Lousa",
    prompt: "Se a velocidade é v(t) = t¹⁰, quanto vale a aceleração instantânea a(t) = dv/dt?",
    options: [
      { id: "a", label: "a(t) = 10t⁹", correct: true },
      { id: "b", label: "a(t) = 90t⁸" },
      { id: "c", label: "a(t) = t⁹" },
    ],
    explanation:
      "Derivando v(t) = t¹⁰ uma vez: o expoente 10 tomba na frente e 10 − 1 vira 9, resultando em a(t) = 10t⁹!",
    xpReward: 15,
  },
  {
    id: "cp-fis07-2d",
    episodeId: "fis-ep07",
    sceneId: "v-tangent",
    triggerKind: "rhetorical_question",
    anchorPhrase: "E para encontrar o vetor velocidade instantânea no plano?",
    triggerSec: 131.8,
    triggerSceneRatio: 0.1,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Movimento 2D",
    prompt: "Para achar o vetor velocidade instantânea v⃗(t) a partir de r⃗(t) = (x(t), y(t)), o que fazemos?",
    options: [
      { id: "a", label: "Derivamos x(t) e y(t) separadamente: (dx/dt, dy/dt)", correct: true },
      { id: "b", label: "Somamos x(t) + y(t) antes de derivar" },
      { id: "c", label: "Multiplicamos r⃗(t) por Δt" },
    ],
    explanation:
      "Cada eixo é derivado de forma independente: dx/dt dá a componente horizontal vₓ e dy/dt dá a vertical v_y!",
    xpReward: 15,
  },
  {
    id: "cp-fis08-top10",
    episodeId: "fis-ep08",
    sceneId: "top10-ymax-solo",
    triggerKind: "rhetorical_question",
    anchorPhrase: "em que instante t maior que zero a partícula alcança a altura máxima?",
    triggerSec: 137.9,
    triggerSceneRatio: 0.18,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Top 10 (P1)",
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
    triggerKind: "rhetorical_question",
    anchorPhrase: "dá menos trinta e dois sobre vinte e sete metros — um valor NEGATIVO! Por quê?",
    triggerSec: 122.9,
    triggerSceneRatio: 0.55,
    countdownSec: 18,
    professorCue: "Pegadinha da Lista P1 (Q15)",
    prompt: "Em r⃗(t) = (t, t³ − 2t²), achamos v_y = 0 em t = 4/3 s, mas y dá NEGATIVO. Por que NÃO é altura máxima?",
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
    id: "cp-gd-b3-pos",
    episodeId: "gd-list-b3",
    sceneId: "b3-pt-i",
    triggerKind: "rhetorical_question",
    anchorPhrase: "Chegamos ao Bloco Três, onde a tabela troca 'Diedro' por 'Posição'! Por quê?",
    triggerSec: 5.9,
    triggerSceneRatio: 0.18,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Bloco 3",
    prompt: "Por que no Bloco 3 da Lista de Épura a tabela troca a coluna 'Diedro' por 'Posição'?",
    options: [
      { id: "a", label: "Quando cota ou afastamento vale 0, o ponto está sobre um plano ou na LT (fora dos diedros)", correct: true },
      { id: "b", label: "Porque pontos com abscissa negativa não têm diedro" },
      { id: "c", label: "Porque no Bloco 3 usamos apenas o 1º Bissetor" },
    ],
    explanation:
      "Sempre que y = 0 ou z = 0, o ponto repousa sobre um semiplano de projeção (πA, πP, π'S, π'I) ou sobre a própria LT!",
    xpReward: 15,
  },
  {
    id: "cp-gd-ep02",
    episodeId: "ep02-coordenadas",
    sceneId: "intro",
    triggerKind: "rhetorical_question",
    anchorPhrase: "o que significa cada número?",
    triggerSec: 14.35,
    triggerSceneRatio: 0.59,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Coordenadas UERJ",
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
  {
    id: "cp-gd-ep04-fold",
    episodeId: "ep04-rebatimento",
    sceneId: "intro",
    triggerKind: "rhetorical_question",
    anchorPhrase: "Como Monge colocou os dois planos sobre a mesma folha sem perder nenhuma medida?",
    triggerSec: 23.45,
    triggerSceneRatio: 0.98,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Rebatimento",
    prompt: "Como Monge colocou o plano horizontal (π) e o vertical (π') na mesma folha plana sem distorcer medidas?",
    options: [
      { id: "a", label: "Girando o Plano Horizontal (π) em 90° no sentido horário em torno da Linha de Terra", correct: true },
      { id: "b", label: "Desenhando os dois planos em folhas separadas fora de escala" },
      { id: "c", label: "Inclinar π' em 45° para coincidir com o 1º Bissetor" },
    ],
    explanation:
      "O rebatimento gira π em 90° no sentido horário usando a LT como dobradiça, preservando todas as cotas e afastamentos!",
    xpReward: 15,
  },
  {
    id: "cp-gd-ep07-zup",
    episodeId: "ep07-yup-zup",
    sceneId: "intro",
    triggerKind: "rhetorical_question",
    anchorPhrase: "a altura, chamada de Cota, mudou para o eixo Z! Por que isso acontece?",
    triggerSec: 22,
    triggerSceneRatio: 0.98,
    countdownSec: 18,
    professorCue: "Dúvida Clássica · Z-Up vs Y-Up",
    prompt: "Por que na Geometria Descritiva (e CAD) a altura (Cota) é o eixo Z, enquanto em jogos 3D costuma ser Y?",
    options: [
      { id: "a", label: "Na Engenharia o papel no chão já usa X e Y (planta baixa), então Z sobe em altura!", correct: true },
      { id: "b", label: "Porque jogos 3D não possuem eixo Z de profundidade" },
      { id: "c", label: "Porque em GD os eixos X e Y são sempre verticais" },
    ],
    explanation:
      "Na prancheta/CAD, o plano do chão é XY e a elevação sobe em Z (Z-Up); em monitores/jogos, a tela é XY e a profundidade vai em Z (Y-Up).",
    xpReward: 15,
  },

  /* ==================== CÁLCULO 1 & LISTA 1 ==================== */
  {
    id: "cp-calc-ep03-dom",
    episodeId: "calc-ep03-funcoes",
    sceneId: "dom-rat",
    triggerKind: "rhetorical_question",
    anchorPhrase: "Qual é o único número que quebra essa fração?",
    triggerSec: 78.9,
    triggerSceneRatio: 0.34,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Domínio Natural",
    prompt: "Em f(x) = 1 / (x − 1), qual é o único valor real de x que NÃO pode entrar no domínio?",
    options: [
      { id: "a", label: "x = 1, pois zera o denominador (1 − 1 = 0)", correct: true },
      { id: "b", label: "x = 0, pois zero nunca entra no domínio de frações" },
      { id: "c", label: "x = −1, porque deixa a fração negativa" },
    ],
    explanation:
      "Nunca podemos dividir por zero! Como x − 1 = 0 quando x = 1, o domínio natural é ℝ \\ {1}.",
    xpReward: 15,
  },
  {
    id: "cp-calc-q01",
    episodeId: "list-q01",
    sceneId: "items-ab",
    triggerKind: "common_doubt",
    anchorPhrase: "Muita gente vê duas raízes feias e acha que é irracional!",
    triggerSec: 60.9,
    triggerSceneRatio: 0.77,
    countdownSec: 18,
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
    id: "cp-calc-q02-nomin",
    episodeId: "list-q02",
    sceneId: "no-min",
    triggerKind: "rhetorical_question",
    anchorPhrase: "possui menor elemento? Possui maior elemento? Justifique!",
    triggerSec: 163.1,
    triggerSceneRatio: 0.21,
    countdownSec: 18,
    professorCue: "Pegadinha Conceitual · Q02 (Intervalo Aberto)",
    prompt: "O intervalo aberto A ∩ B = (1, 3) possui um menor elemento real?",
    options: [
      { id: "a", label: "Sim, é 1,0001 (o primeiro número depois de 1)" },
      { id: "b", label: "Não! Entre 1 e qualquer candidato m > 1 sempre existe (1 + m)/2 menor ainda", correct: true },
      { id: "c", label: "Sim, o próprio número 1" },
    ],
    explanation:
      "Em ℝ não existe 'próximo número' depois do 1: a média (1 + m)/2 sempre fabrica um número estritamente menor dentro de (1, 3)!",
    xpReward: 15,
  },
  {
    id: "cp-calc-q03",
    episodeId: "list-q03",
    sceneId: "item-b-trap",
    triggerKind: "rhetorical_question",
    anchorPhrase: "qual é o cuidado necessário ao multiplicar a desigualdade por x mais dois?",
    triggerSec: 153.1,
    triggerSceneRatio: 0.11,
    countdownSec: 18,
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
    id: "cp-calc-q06-graph",
    episodeId: "list-q06",
    sceneId: "graphs-diff",
    triggerKind: "rhetorical_question",
    anchorPhrase: "No item B vem a pergunta decisiva: as duas funções têm o mesmo gráfico?",
    triggerSec: 74.1,
    triggerSceneRatio: 0.09,
    countdownSec: 18,
    professorCue: "Pergunta Decisiva · Q06(b)",
    prompt: "f(x) = (x² − 1)/(x − 1) e g(x) = x + 1 têm exatamente o mesmo gráfico?",
    options: [
      { id: "a", label: "Sim, porque simplificando dá x + 1 em todo ℝ" },
      { id: "b", label: "Não! f(x) tem um buraco (bolinha aberta) em (1, 2) pois x = 1 não está no domínio", correct: true },
      { id: "c", label: "Não, porque f(x) é uma parábola e g(x) é uma reta" },
    ],
    explanation:
      "Funções iguais precisam ter a mesma regra E o mesmo domínio! Em x = 1, f(x) dá 0/0 (descontinuidade removível).",
    xpReward: 15,
  },
  {
    id: "cp-calc-q07-img",
    episodeId: "list-q07",
    sceneId: "image-h",
    triggerKind: "rhetorical_question",
    anchorPhrase: "escreve imagem igual a de um até quatro — ERRADO! Por que está errado?",
    triggerSec: 94.8,
    triggerSceneRatio: 0.35,
    countdownSec: 18,
    professorCue: "Armadilha Clássica · Q07 (Parábola)",
    prompt: "Para h(x) = x² em [−2, 1], por que usar só as pontas e responder Im(h) = [1, 4] está ERRADO?",
    options: [
      { id: "a", label: "Porque o vértice (0, 0) está dentro de [−2, 1], então a imagem vai até 0: [0, 4]!", correct: true },
      { id: "b", label: "Porque (−2)² dá −4" },
      { id: "c", label: "Porque a imagem de toda parábola é sempre ℝ" },
    ],
    explanation:
      "Como h(x) = x² desce de (−2, 4) até o vértice (0, 0) e depois sobe até (1, 1), a imagem completa é [0, 4]!",
    xpReward: 15,
  },
  {
    id: "cp-calc-q17-asymp",
    episodeId: "list-q17",
    sceneId: "solve-4-2",
    triggerKind: "rhetorical_question",
    anchorPhrase: "é possível obter EXATAMENTE dois gramas por litro com um volume finito?",
    triggerSec: 219.5,
    triggerSceneRatio: 0.62,
    countdownSec: 18,
    professorCue: "Pergunta do Professor · Q17 (Assíntota)",
    prompt: "Em C(v) = 2 + 8/(1 + v), é possível obter EXATAMENTE 2 g/L adicionando um volume finito v?",
    options: [
      { id: "a", label: "Não! 8/(1 + v) nunca zera para v finito (chegaríamos ao absurdo 8 = 0)", correct: true },
      { id: "b", label: "Sim, basta colocar v = 8 litros" },
      { id: "c", label: "Sim, quando v = 0 litros" },
    ],
    explanation:
      "C(v) se aproxima de 2 g/L conforme v → +∞, mas nunca toca 2 exatamente porque os 8 g extras de sal sempre ficam diluídos.",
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
  const sc = scenes.find((s) => s.id === cp.sceneId);
  if (typeof cp.triggerSec === "number" && Number.isFinite(cp.triggerSec)) {
    if (!sc || (cp.triggerSec >= sc.startSec && cp.triggerSec <= sc.endSec)) {
      return cp.triggerSec;
    }
  }
  if (!sc) return 0;
  const span = Math.max(0.5, sc.endSec - sc.startSec);
  const clamped = Math.max(0.05, Math.min(0.98, cp.triggerSceneRatio));
  return Number((sc.startSec + span * clamped).toFixed(2));
}
