import { DEFAULT_PHYSICS_LAB_STATE, type PhysicsLabState } from "./physics-math";
import type { VideoSound } from "./video-effects";

export interface PhysicsVideoSceneCue {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  subtitle: string;
  keyFormula: string;
  soundCue?: VideoSound;
  script: string;
  labState?: PhysicsLabState;
}

export interface PhysicsVideoEpisode {
  id: string;
  number: string;
  tag: string;
  title: string;
  subtitle: string;
  audioSrc: string;
  durationHint: string;
  themeAccent: string;
  boardRef: string;
  takeaways: string[];
  scenes: PhysicsVideoSceneCue[];
  defaultLabState: PhysicsLabState;
}

export interface PhysicsTimingsMap {
  [episodeId: string]: {
    audioSrc: string;
    duration: number;
    scenes: Array<{
      id: string;
      label: string;
      subtitle: string;
      startSec: number;
      endSec: number;
    }>;
  };
}

export const PHYSICS_VIDEO_EPISODES: PhysicsVideoEpisode[] = [
  /* ===================== EP 01 ===================== */
  {
    id: "fis-ep01",
    number: "EP. 01",
    tag: "Aula 1 · Fundamento",
    title: "Movimento, Referencial, Posição x(t) e Velocidade Média",
    subtitle: "Como a Física traduz um movimento do mundo real em números, gráficos e taxas de variação",
    audioSrc: "/audio/physics/fis-ep01.mp3",
    durationHint: "2:50",
    themeAccent: "#F97316",
    boardRef: "Aula 1 · Conceitos Iniciais de Cinemática",
    takeaways: [
      "Movimento é relativo: sempre exige um referencial (origem 0 e sentido positivo).",
      "x(t) é uma função que entrega a posição em cada instante t; Δx = x_final − x_inicial é o deslocamento.",
      "No gráfico x × t, a velocidade média v_méd = Δx / Δt é exatamente a inclinação da reta secante!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "bolt",
      boltTime: 2.0,
      boltDt: 6.0,
    },
    scenes: [
      {
        id: "ref-frame",
        startSec: 0,
        endSec: 42,
        label: "1. Movimento Depende do Referencial",
        subtitle: "Você sentado no ônibus está parado para o motorista, mas a 60 km/h para quem está no ponto!",
        keyFormula: "Movimento = Δposição no tempo em relação a um Referencial",
        soundCue: "whoosh",
        script:
          "Fala pessoal da Engenharia da UERJ! Bem-vindos à nossa primeira aula de Física Teórica Um! Antes de falar qualquer fórmula, pense numa pergunta simples: você está sentado dentro de um ônibus andando numa avenida reta. Você está parado ou em movimento? A resposta da Física é: depende do referencial! Para o motorista ao seu lado, sua posição não muda com o tempo, então você está em repouso. Já para quem está na calçada vendo o ônibus passar, sua posição dispara junto com o veículo! Por isso, na Física, o primeiro passo sempre é cravar um ponto zero e um eixo orientado: esse é o nosso referencial!",
      },
      {
        id: "axis-dx",
        startSec: 42,
        endSec: 84,
        label: "2. Eixo Orientado, Posição x(t) e Deslocamento Δx",
        subtitle: "A posição x(t) marca onde o corpo está no instante t. O deslocamento Δx = x₂ − x₁ mede a mudança líquida!",
        keyFormula: "Δx = x(t₂) − x(t₁)   ·   Δt = t₂ − t₁",
        soundCue: "rulerSlide",
        script:
          "Com o referencial cravado na reta, cada lugar ganha uma coordenada chamada posição, que chamamos de x de t. Note que x pode ser positivo à direita do zero, ou negativo à esquerda! E quando o objeto sai de uma posição inicial x um, no instante t um, até uma posição final x dois, no instante t dois, definimos duas variações fundamentais: o deslocamento delta x, que é x dois menos x um, e o intervalo de tempo delta t, que é t dois menos t um. Atenção: delta sempre significa final menos inicial! Se você foi da marca de vinte metros até a marca de oitenta metros, seu deslocamento delta x foi de sessenta metros.",
      },
      {
        id: "xt-graph",
        startSec: 84,
        endSec: 126,
        label: "3. O Gráfico x(t): Transformando Movimento em Filme",
        subtitle: "O gráfico x por t não é a estrada curva — é a história de cada instante registrada no papel!",
        keyFormula: "t (horizontal)  ↦  posição x(t) (vertical)",
        soundCue: "pencil",
        script:
          "Agora vem uma virada de chave que o professor insiste desde a Aula Um: o gráfico de posição por tempo! Muita gente confunde o gráfico com o formato da pista. Não! Mesmo num movimento cem por cento em linha reta, colocamos o tempo t na horizontal e a posição x na vertical. Se o carro anda mais devagar no começo e dispara depois, os pontos sobem suavemente e depois ficam mais empinados formando uma curva! Cada pontinho do gráfico guarda um par perfeito: em tal segundo, o corpo estava em tal metro.",
      },
      {
        id: "vmed-secant",
        startSec: 126,
        endSec: 170,
        label: "4. Velocidade Média = Inclinação da Reta Secante",
        subtitle: "v_méd = Δx / Δt mede o passo médio no intervalo, ligando dois pontos por uma reta secante.",
        keyFormula: "v_méd = Δx / Δt = (x₂ − x₁) / (t₂ − t₁)",
        soundCue: "resolve",
        script:
          "E como medimos a rapidez de mudança? Dividindo o deslocamento delta x pelo tempo gasto delta t! Nasce assim a velocidade média: v méd igual a delta x sobre delta t, cuja unidade no Sistema Internacional é metros por segundo! Olhando para o gráfico x por t, quando você liga o ponto inicial ao ponto final com uma régua, forma uma reta que corta a curva em dois lugares — em matemática chamamos de reta secante! A velocidade média é exatamente a inclinação dessa reta secante! Mas será que essa média conta o que realmente aconteceu durante o trajeto? É o que Usain Bolt vai destruir no próximo episódio!",
      },
    ],
  },

  /* ===================== EP 02 ===================== */
  {
    id: "fis-ep02",
    number: "EP. 02",
    tag: "Aula 1 · Caso Real",
    title: "Usain Bolt nos 100m: Por que a Velocidade Média Engana!",
    subtitle: "Atrás nos primeiros 20m, pico de 44,2 km/h após 60–80m e o duelo contra o 'Bolt Fantasma'",
    audioSrc: "/audio/physics/fis-ep02.mp3",
    durationHint: "3:05",
    themeAccent: "#F59E0B",
    boardRef: "Aula 1 · Motivação Real para Velocidade Instantânea",
    takeaways: [
      "Nos 100m em 9,58 s, a velocidade média de Usain Bolt foi 10,44 m/s (37,6 km/h).",
      "Nos primeiros 20 m (2,88 s), Bolt ainda acelera do repouso e fica ATRÁS de largadores mais explosivos!",
      "Entre 60 m e 80 m atinge ~12,27 m/s (44,2 km/h) e passa todos — mostrando que v_méd apaga a física real da prova!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "bolt",
      boltTime: 2.88,
      boltDt: 1.5,
    },
    scenes: [
      {
        id: "bolt-start-20m",
        startSec: 0,
        endSec: 46,
        label: "1. Largada & Primeiros 20m: Bolt Estava Atrás!",
        subtitle: "Com 1,95m de altura, Bolt demora mais para embalar: em t = 2,88 s (20 m) sua média parcial ainda é 6,9 m/s!",
        keyFormula: "0 → 20 m em 2,88 s  ⇒  velocidade ainda subindo!",
        soundCue: "stampAlert",
        labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 2.88, boltDt: 1.0 },
        script:
          "Imagine a final histórica dos cem metros rasos em Berlim, dois mil e nove, quando Usain Bolt quebrou o recorde mundial em nove vírgula cinquenta e oito segundos! Se você olhar apenas para o resultado final e dividir cem metros por nove vírgula cinquenta e oito segundos, vai achar dez vírgula quarenta e quatro metros por segundo, cerca de trinta e sete vírgula seis quilômetros por hora. Mas se a gente der play na corrida e pausar lá nos primeiros vinte metros, o que acontece? Com um metro e noventa e cinco de altura, Bolt sai mais pesado do bloco de partida! Ele larga do repouso, zero metros por segundo, e até a marca dos vinte metros está atrás de adversários menores que arrancam mais rápido!",
      },
      {
        id: "bolt-surge-80m",
        startSec: 46,
        endSec: 94,
        label: "2. Entre 60m e 80m: O Pico de 44,2 km/h Passando Todos!",
        subtitle: "Na metade final da pista, Bolt embala para ~12,3 m/s (44,2 km/h), engole o pelotão e dispara isolado!",
        keyFormula: "Pico real (60–80 m): v ≈ 12,3 m/s (44,2 km/h)!",
        soundCue: "lightRay",
        labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 7.5, boltDt: 0.5 },
        script:
          "Agora observe a mágica entre os sessenta e os oitenta metros! Enquanto o largador explosivo já atingiu o teto e começa a perder fôlego, Usain Bolt continua ganhando passada e acelera até passar de doze vírgula dois metros por segundo — mais de quarenta e quatro quilômetros por hora! Nos oitenta metros ele já ultrapassou todo mundo e abre vantagem até cruzar a linha de chegada em nove vírgula cinquenta e oito segundos!",
      },
      {
        id: "bolt-vs-ghost",
        startSec: 94,
        endSec: 142,
        label: "3. Duelo: Bolt Real vs. 'Bolt Fantasma' (10,44 m/s)",
        subtitle: "Um corredor fantasma a v_méd constante de 10,44 m/s cruza os 100m junto, mas está 10 metros na frente aos 2,88s!",
        keyFormula: "v_méd = 10,44 m/s constante ≠ corrida real!",
        soundCue: "rulerSlide",
        labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 4.64, boltDt: 2.0 },
        script:
          "Olha na tela esse duelo incrível contra o que chamamos de Bolt Fantasma: um robô que corresse do início ao fim exatamente na velocidade média da prova, dez vírgula quarenta e quatro metros por segundo constantes! Em t igual a dois vírgula oitenta e oito segundos, quando Bolt real acabou de bater vinte metros, o fantasma já está lá nos trinta metros, dez metros na frente! No final dos cem metros eles empatam no cronômetro em nove vírgula cinquenta e oito segundos, mas as duas corridas foram completamente diferentes!",
      },
      {
        id: "bolt-question",
        startSec: 142,
        endSec: 185,
        label: "4. Por que v_méd Não É Confiável & O que Falta?",
        subtitle: "Velocidade média apaga arrancada, pico e desaceleração. Precisamos da velocidade em CADA instante!",
        keyFormula: "v(t) = velocidade instantânea (o velocímetro do segundo t)",
        soundCue: "resolve",
        labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 6.8, boltDt: 0.2 },
        script:
          "É exatamente por isso que o professor mostrou na Aula Um que a velocidade média não é confiável para descrever um movimento real: ela mistura a largada lenta de zero metros por segundo com o foguete de quarenta e quatro quilômetros por hora nos setenta metros dentro de uma única média preguiçosa! Se um policial de trânsito quer saber se você passou no radar agora, ou se um engenheiro quer projetar o freio de um foguete, a média da viagem inteira não serve! Precisamos do velocímetro exato em cada instante t: a velocidade instantânea!",
      },
    ],
  },

  /* ===================== EP 03 ===================== */
  {
    id: "fis-ep03",
    number: "EP. 03",
    tag: "Aula 2 · Limite Δt → 0",
    title: "Encolhendo Δt → 0: Nasce a Velocidade Instantânea",
    subtitle: "Da secante à tangente, o enigma do 0/0 e a resolução passo a passo de x = t³ na lousa",
    audioSrc: "/audio/physics/fis-ep03.mp3",
    durationHint: "3:15",
    themeAccent: "#38BDF8",
    boardRef: "Aulas 2 e 3 · Definição v = lim Δx/Δt e exemplo x = t³",
    takeaways: [
      "Quanto menor a janela Δt ao redor do instante t, mais a velocidade média se aproxima da instantânea.",
      "Não podemos substituir Δt = 0 antes da hora (dá 0/0 indefinido!): primeiro simplificamos Δt!",
      "Para x = t³: v_méd = 3t² | + 3tΔt + Δt²  ⇒  fazendo Δt → 0, resta v(t) = 3t².",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "derivative",
      polyTerms: [{ coef: 1, exp: 3 }],
      derivT: 1.5,
      derivDt: 0.8,
    },
    scenes: [
      {
        id: "slice-time",
        startSec: 0,
        endSec: 46,
        label: "1. Fatiando o Tempo (10s → 1s → 0,1s → 0,001s)",
        subtitle: "Quanto menor a janela de medição Δt ao redor de t, menos a velocidade muda lá dentro!",
        keyFormula: "v(t) = lim (Δt → 0) [ x(t + Δt) − x(t) ] / Δt",
        soundCue: "compassPin",
        labState: { ...DEFAULT_PHYSICS_LAB_STATE, subMode: "bolt", boltTime: 6.31, boltDt: 0.25 },
        script:
          "Como então medir a velocidade exatamente no segundo seis vírgula cinco da corrida do Bolt, se toda medição precisa de dois instantes, antes e depois? A ideia genial que levou à criação do Cálculo é simples: fatiar o tempo! Em vez de medir a média nos cem metros inteiros, meça entre seis vírgula cinco e sete vírgula cinco segundos. Melhorou! Agora encolha a janela para zero vírgula um segundo. Melhor ainda! Encolha para um milésimo de segundo! Nesse piscar de olhos, o corpo quase não teve tempo de acelerar nem frear, então a média na janelinha converge para a velocidade instantânea v de t!",
      },
      {
        id: "secant-to-tangent",
        startSec: 46,
        endSec: 94,
        label: "2. Zoom Geométrico: Reta Secante → Reta Tangente",
        subtitle: "Quando Δt encolhe, o segundo ponto desliza pela curva até beijar o primeiro ponto na tangente!",
        keyFormula: "Inclinação da Secante (Δt > 0)  ⟶  Inclinação da Tangente (Δt → 0)",
        soundCue: "rulerSlide",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 3 }],
          derivT: 1.5,
          derivDt: 0.35,
        },
        script:
          "Olha no gráfico o que acontece geometricamente! Temos o ponto fixo no instante t e o segundo ponto em t mais delta t, ligados pela reta secante. Conforme puxamos o controle de delta t rumo ao zero, o segundo ponto vem escorregando ao longo da curva em direção ao primeiro! Os dois pontos quase se fundem, e a reta secante gira suavemente até apenas encostar na curva num único toque: ela vira a reta tangente! Por isso, a velocidade instantânea v de t é exatamente a inclinação da reta tangente ao gráfico x por t!",
      },
      {
        id: "zero-over-zero",
        startSec: 94,
        endSec: 138,
        label: "3. O Enigma do 0/0: Por que Não Jogar Δt = 0 Direto?",
        subtitle: "Se trocarmos Δt = 0 antes de fatorar, dá (x(t)−x(t))/0 = 0/0! O truque é cortar Δt em cima e embaixo!",
        keyFormula: "Δt ≠ 0 antes do corte  ⇒  simplifica  ⇒  depois Δt → 0",
        soundCue: "stampAlert",
        script:
          "Aqui mora uma dúvida clássica que trava muito aluno na primeira prova: professor, se delta t tende a zero, por que eu não coloco logo delta t igual a zero na fórmula e pronto? Experimente! No numerador fica x de t mais zero menos x de t, que dá zero; e embaixo fica zero! Zero dividido por zero não tem valor definido! O segredo da álgebra é manter delta t diferente de zero enquanto fazemos a conta, fatorar um delta t em evidência no numerador, cortar com o delta t do denominador, e só depois que o denominador sumiu, deixar o resto com delta t ir para zero!",
      },
      {
        id: "cubic-board",
        startSec: 138,
        endSec: 192,
        label: "4. Na Lousa: x = t³  ⇒  v_méd = 3t² | + 3tΔt + Δt² → 3t²",
        subtitle: "Exatamente como na Foto 2 do quadro: separamos com uma barra vertical quem fica e quem morre no limite!",
        keyFormula: "x = t³  ⇒  v_méd = 3t² + 3tΔt + Δt²  ⇒  lim(Δt→0) = 3t²",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 3 }],
          derivT: 1.5,
          derivDt: 0.05,
        },
        script:
          "Veja exatamente o que o professor escreveu no alto da lousa da Aula Três para x igual a t ao cubo! Expandindo t mais delta t ao cubo menos t ao cubo, o t ao cubo corta fora e sobram três termos com delta t: três t ao quadrado vezes delta t, mais três t vezes delta t ao quadrado, mais delta t ao cubo. Dividindo tudo por delta t, encontramos v méd igual a três t ao quadrado — barra vertical na lousa! — mais três t delta t mais delta t ao quadrado! Agora sim fazemos delta t tender a zero: tudo depois da barra vertical tem delta t multiplicando e desaparece! Resultado cravado: v igual a três t ao quadrado!",
      },
    ],
  },

  /* ===================== EP 04 ===================== */
  {
    id: "fis-ep04",
    number: "EP. 04",
    tag: "Aula 3 · Prova na Lousa",
    title: "Triângulo de Pascal & Prova da Regra x = tⁿ → v = n·tⁿ⁻¹",
    subtitle: "Da escada (t + Δt)⁰ até (t + Δt)⁶ no quadro à derivação de z = w³ e regra geral",
    audioSrc: "/audio/physics/fis-ep04.mp3",
    durationHint: "3:10",
    themeAccent: "#A855F7",
    boardRef: "Aula 3 · Fotos 1 e 2 da Lousa",
    takeaways: [
      "Na expansão de (t + Δt)ⁿ, o 1º termo tⁿ cancela e o 2º termo é SEMPRE n·tⁿ⁻¹·Δt!",
      "Todos os termos seguintes trazem (Δt)², (Δt)³... então após dividir por Δt eles ainda têm Δt e zeram no limite.",
      "Derivação vale para QUALQUER letra: se z = w³, lim(Δw→0) Δz/Δw = 3w²!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "derivative",
      polyTerms: [{ coef: 1, exp: 4 }],
      derivT: 1.2,
      derivDt: 0.1,
    },
    scenes: [
      {
        id: "pascal-ladder",
        startSec: 0,
        endSec: 52,
        label: "1. A Escada do Binômio de Newton na Lousa (n = 0 até 6)",
        subtitle: "Olhando a Foto 1 da lousa: o coeficiente do 2º termo em (t + Δt)ⁿ é SEMPRE o próprio expoente n!",
        keyFormula: "(t + Δt)ⁿ = tⁿ + n·tⁿ⁻¹·Δt + [termos com (Δt)² ou mais]",
        soundCue: "pencil",
        script:
          "Agora olhe a primeira foto do quadro da Aula Três! Por que o professor escreveu aquela escada inteira de potências de t mais delta t elevado a zero, um, dois, três, quatro, cinco e até seis? Para você enxergar um padrão visual impossível de esquecer! Em todas as linhas, sem exceção: o primeiro termo é um vezes t elevado a n, que vai se cancelar quando subtrairmos t elevado a n. E o segundo termo? Olhe o número na frente de delta t elevado a um: na linha dois é dois t; na linha três é três t ao quadrado; na linha quatro é quatro t ao cubo; na linha cinco é cinco t à quarta; na linha seis é seis t à quinta! O segundo termo é sempre n vezes t elevado a n menos um vezes delta t!",
      },
      {
        id: "cancel-t4",
        startSec: 52,
        endSec: 98,
        label: "2. Provando com x = t⁴: Cortando Δt na Lousa!",
        subtitle: "v_méd = [(t + Δt)⁴ − t⁴] / Δt = Δt(4t³ + ...) / Δt = 4t³ + ...  ⇒  v = 4t³!",
        keyFormula: "v_méd = [Δt · (4t³ + ...)] / Δt  ⟶  4t³",
        soundCue: "squareClick",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 4 }],
          derivT: 1.2,
          derivDt: 0.05,
        },
        script:
          "Na segunda foto do quadro, o professor testou esse truque com x igual a t à quarta! Veja como fica limpo: t mais delta t à quarta menos t à quarta sobre delta t. O t à quarta morre com menos t à quarta. Do que sobrou, o primeiro pedaço é quatro t ao cubo delta t, e todo o resto tem delta t ao quadrado, ao cubo ou à quarta. Colocando um delta t em evidência e riscando com o delta t de baixo, v méd vira quatro t ao cubo mais reticências — onde cada reticência ainda carrega pelo menos um delta t! Quando delta t tende a zero, as reticências somem e sobra v igual a quatro t ao cubo!",
      },
      {
        id: "power-rule-box",
        startSec: 98,
        endSec: 142,
        label: "3. O Retângulo Mágico: x = tⁿ  →  v = n · tⁿ⁻¹",
        subtitle: "Não precisamos expandir binômio toda vida! Descobrimos a lei universal: tomba n e reduz o expoente em 1!",
        keyFormula: "x = tⁿ   ⟹   v = dx/dt = n · tⁿ⁻¹",
        soundCue: "compassPin",
        script:
          "E aí vem a recompensa que o professor circulou num retângulo bem no meio do quadro! Você não precisa fazer Binômio de Newton cada vez que aparecer um t elevado a dez ou t elevado a cem! Como em qualquer potência n o único sobrevivente após cortar delta t e zerar o restante é o segundo termo da escada de Pascal, vale sempre a regra geral: se x é igual a t elevado a n, então v é igual a n vezes t elevado a n menos um! O expoente n desce multiplicando na frente e o novo expoente perde uma unidade.",
      },
      {
        id: "any-variable",
        startSec: 142,
        endSec: 190,
        label: "4. 'Derivação' Não Depende das Letras (z = w³)",
        subtitle: "No cantinho direito da Foto 1: z = w³ ⇒ lim (Δz / Δw) = 3w². É uma operação matemática pura!",
        keyFormula: "z = w³  ⟹  lim(Δw→0) Δz/Δw = 3w²  (Derivação)",
        soundCue: "resolve",
        script:
          "E atenção a um detalhe brilhante no cantinho direito da primeira foto da lousa! O professor trocou x por z e trocou o tempo t por w: escreveu z igual a w ao cubo, calculou delta z sobre delta w igual a três w ao quadrado mais três w delta w mais delta w ao quadrado, circulou limite de delta z sobre delta w igual a três w ao quadrado e puxou uma setinha escrevendo: derivação! Ele fez isso de propósito para mostrar que derivar não é exclusividade da velocidade ou do tempo! Derivada é a taxa de variação instantânea entre quaisquer duas variáveis!",
      },
    ],
  },

  /* ===================== EP 05 ===================== */
  {
    id: "fis-ep05",
    number: "EP. 05",
    tag: "Aula 3 · Guia Mastigado",
    title: "Como Derivar Funções 'Bem Mastigado' (Manual Completo)",
    subtitle: "Tombo do expoente, constantes, multiplicadores (3t⁴), regra da soma, frações 1/t², raízes √t e pegadinhas",
    audioSrc: "/audio/physics/fis-ep05.mp3",
    durationHint: "3:35",
    themeAccent: "#10B981",
    boardRef: "Aula 3 · Foto 2 + Guia Completo de Derivação",
    takeaways: [
      "Constante sozinha (x = c) tem derivada ZERO (corpo parado!). Linear (y = t) tem derivada 1.",
      "Constante multiplicando espera quieta na frente: x = 3t⁴ ⇒ v = 3 · (4t³) = 12t³.",
      "Regra da soma: derive cada termo separado! Frações e raízes viram potências (1/t² = t⁻², √t = t¹⁄²).",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "derivative",
      polyTerms: [
        { coef: 3, exp: 4 },
        { coef: -5, exp: 2 },
        { coef: 30, exp: 1 },
        { coef: 7, exp: 0 },
      ],
      derivT: 1.0,
      derivDt: 0.25,
    },
    scenes: [
      {
        id: "exponent-drop",
        startSec: 0,
        endSec: 54,
        label: "1. O 'Tombo do Expoente' + Casos c e t",
        subtitle: "Expoente desce multiplicando e perde 1. Constante c = c·t⁰ ⇒ 0·c = 0! Reta y = t = 1·t¹ ⇒ 1·t⁰ = 1!",
        keyFormula: "(c)' = 0   ·   (t)' = 1   ·   (tⁿ)' = n · tⁿ⁻¹",
        soundCue: "squareClick",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 1 }, { coef: 5, exp: 0 }],
          derivT: 1.5,
          derivDt: 0.2,
        },
        script:
          "Agora vamos deixar a derivação bem mastigada, passo a passo, para você nunca mais travar em nenhum exercício! Pense no movimento físico do tombo do expoente: pegue o expoente lá em cima, derrube ele multiplicando na frente da letra, e diminua um lá no alto! Vamos testar os dois casos mais simples que costumam dar branco na prova. Primeiro: x igual a uma constante, por exemplo cinco. Ora, se x vale sempre cinco, o objeto está parado! Derivada de constante isolada é sempre zero! Segundo caso, que apareceu na Foto Sete da lousa: y igual a t. Lembre que t é t elevado a um! O um tomba na frente e fica t elevado a um menos um, que é t elevado a zero, igual a um! Portanto, derivada de t é sempre um!",
      },
      {
        id: "constant-mult",
        startSec: 54,
        endSec: 108,
        label: "2. Número na Frente Multiplica: x = 3t⁴  ⇒  v = 12t³",
        subtitle: "Direto da Foto 2 da lousa: a constante na frente NÃO zera quando multiplica t⁴ — ela espera e multiplica o tombo!",
        keyFormula: "x = c · tⁿ   ⟹   v = (c · n) · tⁿ⁻¹",
        soundCue: "pencil",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 3, exp: 4 }],
          derivT: 1.0,
          derivDt: 0.15,
        },
        script:
          "Erro número um que você nunca vai cometer: achar que constante multiplicando zera! Não! Constante SOZINHA dá zero; constante multiplicando uma potência apenas espera quieta e multiplica o resultado! Olha o exemplo exato da Foto Dois da lousa: x igual a três t à quarta. O três fica esperando na frente; o quatro do expoente tomba multiplicando o três, e lá em cima quatro menos um vira três. Resultado: v igual a três vezes quatro vezes t ao cubo, que dá doze t ao cubo! Quer outro? Menos cinco t ao quadrado: o dois tomba multiplicando menos cinco, dá menos dez t elevado a um, ou seja, menos dez t! E quarenta t vira apenas quarenta!",
      },
      {
        id: "sum-rule",
        startSec: 108,
        endSec: 160,
        label: "3. Regra da Soma: Derive Pedaço por Pedaço!",
        subtitle: "x = f(t) + g(t) ⇒ v = df/dt + dg/dt. Exemplo da lousa: x = t² + t³ ⇒ v = 2t + 3t²!",
        keyFormula: "d/dt [ f(t) + g(t) ] = df/dt + dg/dt",
        soundCue: "compassPin",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 2 }, { coef: 1, exp: 3 }],
          derivT: 1.2,
          derivDt: 0.15,
        },
        script:
          "E quando aparecem vários termos somados ou subtraídos? Veja o que o professor provou na Foto Dois da lousa: se x é igual a f de t mais g de t, pelo limite da soma você simplesmente deriva cada termo separado e soma as derivadas: d f d t mais d g d t! Ele escreveu o exemplo x igual a t ao quadrado mais t ao cubo. Derivando o primeiro pedaço, t ao quadrado vira dois t; derivando o segundo pedaço, t ao cubo vira três t ao quadrado. Logo, v igual a dois t mais três t ao quadrado! Você acabou de ganhar o superpoder de derivar qualquer polinômio inteiro num piscar de olhos!",
      },
      {
        id: "neg-roots-traps",
        startSec: 160,
        endSec: 215,
        label: "4. Frações, Raízes (t⁻², t¹⁄²) e os 4 Erros Clássicos",
        subtitle: "Reescreva como potência antes de tombar! Cuidado com sinal negativo no expoente: −2 − 1 = −3!",
        keyFormula: "(t⁻²)' = −2t⁻³   ·   (√t)' = (t¹⁄²)' = ½·t⁻¹⁄² = 1/(2√t)",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: -2 }, { coef: 2, exp: 0.5 }],
          derivT: 2.0,
          derivDt: 0.2,
        },
        script:
          "Bônus de ouro para garantir nota máxima: e se aparecer t no denominador, como um sobre t ao quadrado, ou dentro de uma raiz, como raiz de t? O segredo é reescrever como potência antes de aplicar o tombo! Um sobre t ao quadrado é t elevado a menos dois. Agora aplique a mesma receita: o menos dois tomba na frente, e atenção ao subtrair um: menos dois menos um é menos três! Fica menos dois t elevado a menos três! Já raiz quadrada de t é t elevado a meio: o meio tomba na frente e meio menos um dá menos meio, ou seja, um sobre dois raiz de t! Guarde esses cuidados e você deriva qualquer função potência sem medo!",
      },
    ],
  },

  /* ===================== EP 06 ===================== */
  {
    id: "fis-ep06",
    number: "EP. 06",
    tag: "Aula 3 · Foto 4",
    title: "Aceleração Instantânea (a = dv/dt) & Cascata x → v → a",
    subtitle: "Como a velocidade muda no tempo: exemplos t¹⁰ da lousa, sinais de aceleração vs. frenagem e origem do MRUV",
    audioSrc: "/audio/physics/fis-ep06.mp3",
    durationHint: "2:55",
    themeAccent: "#EF4444",
    boardRef: "Aula 3 · Foto 4 da Lousa",
    takeaways: [
      "Aceleração instantânea é a derivada da velocidade: a ≡ lim(Δt→0) Δv/Δt = dv/dt.",
      "Cascata da Foto 4: x = t¹⁰  →  v = 10t⁹  →  a = 90t⁸!",
      "Aceleração negativa NÃO significa sempre 'frear': freia quando v e a têm SINAIS OPOSTOS!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "derivative",
      polyTerms: [{ coef: 1, exp: 10 }],
      derivT: 1.0,
      derivDt: 0.1,
    },
    scenes: [
      {
        id: "acc-def",
        startSec: 0,
        endSec: 44,
        label: "1. Definição na Lousa: a ≡ lim (Δv / Δt) = dv/dt",
        subtitle: "Velocidade mede quão rápido x muda; aceleração mede quão rápido a própria velocidade v muda!",
        keyFormula: "a(t) ≡ lim(Δt→0) (Δv / Δt) = dv/dt = d²x/dt²",
        soundCue: "axisGyro",
        script:
          "Agora olhe a Foto Quatro da lousa! O que acontece quando a própria velocidade está mudando a cada instante, como na largada do Usain Bolt ou num carro pisando no acelerador? Definimos exatamente do mesmo jeito a aceleração instantânea: a é idêntico ao limite quando delta t tende a zero de delta v sobre delta t, isto é, d v d t! Repare na simetria perfeita: a velocidade é a derivada da posição em relação ao tempo; a aceleração é a derivada da velocidade em relação ao tempo — ou seja, a derivada segunda da posição!",
      },
      {
        id: "t10-cascade",
        startSec: 44,
        endSec: 90,
        label: "2. A Cascata da Foto 4: x = t¹⁰  →  v = 10t⁹  →  a = 90t⁸",
        subtitle: "Derivando duas vezes seguidas: 10 tomba primeiro, depois o 9 tomba e multiplica o 10 (10 · 9 = 90)!",
        keyFormula: "x = t¹⁰   ⇒   v = 10t⁹   ⇒   a = 90t⁸",
        soundCue: "squareClick",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [{ coef: 1, exp: 10 }],
          derivT: 1.0,
          derivDt: 0.08,
        },
        script:
          "Veja os dois quadrinhos clássicos da Foto Quatro! Primeiro o professor escreveu: se v é igual a t elevado a dez, quanto vale a aceleração? O dez tomba multiplicando e cai para nove: a igual a dez t à nona! Depois, logo ao lado, ele começou lá da posição: x igual a t elevado a dez! Derivamos a primeira vez para achar a velocidade: dez t à nona. E derivamos a velocidade mais uma vez para achar a aceleração: o nove tomba multiplicando o dez que já estava lá na frente, e nove menos um vira oito! Fica noventa t à oitava! Simples, limpo e direto!",
      },
      {
        id: "sign-speedup-brake",
        startSec: 90,
        endSec: 132,
        label: "3. Pegadinha dos Sinais: Acelerar vs. Frear!",
        subtitle: "v e a com MESMO sinal = módulo da velocidade cresce. SINAIS OPOSTOS = o corpo está freando!",
        keyFormula: "v·a > 0 (acelera)   |   v·a < 0 (freia)",
        soundCue: "stampAlert",
        script:
          "Cuidado com uma armadilha famosa de Física Um! Muita gente pensa que aceleração negativa significa sempre o carro freando. Falso! Imagine que você está dando ré, indo para o lado negativo do eixo, com velocidade menos dez metros por segundo, e continua pisando fundo na ré com aceleração menos dois metros por segundo ao quadrado. Sua velocidade vai para menos doze, menos quatorze — você está ganhando rapidez para trás! A regra real é: se velocidade e aceleração têm o MESMO sinal, o movimento acelera; se têm sinais OPOSTOS, como uma bola subindo com v positivo e gravidade menos dez para baixo, o corpo está freando!",
      },
      {
        id: "mruv-origin",
        startSec: 132,
        endSec: 175,
        label: "4. De Onde Vem o 'Sorvetão' do Ensino Médio!",
        subtitle: "Derivando x(t) = x₀ + v₀t + ½at² nasce v(t) = v₀ + at e depois a constante a!",
        keyFormula: "x = x₀ + v₀t + ½at²  →  v = v₀ + at  →  a = cte",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "derivative",
          polyTerms: [
            { coef: -5, exp: 2 },
            { coef: 30, exp: 1 },
          ],
          derivT: 1.5,
          derivDt: 0.1,
        },
        script:
          "Olha que bonito como tudo que você decorou no colégio nasce em cinco segundos com a regra da derivação! Pegue o famoso sorvetão com aceleração constante: x igual a x zero mais v zero t mais meio de a t ao quadrado. Vamos derivar! O x zero é constante e morre virando zero. O v zero t tem t elevado a um, sobra só v zero! E no meio de a t ao quadrado, o dois do t ao quadrado tomba e corta com o meio, ficando apenas a t! Nasceu v igual a v zero mais a t! Derive mais uma vez: v zero morre e a t vira apenas a! Todo o MRUV cabe em duas tombadas de expoente!",
      },
    ],
  },

  /* ===================== EP 07 ===================== */
  {
    id: "fis-ep07",
    number: "EP. 07",
    tag: "Aula 3 · Fotos 3 e 5",
    title: "Movimento Plano (2D): Sombras, Vetor Posição r⃗(t) e v⃗",
    subtitle: "Como duas lanternas quebram qualquer curva 2D em dois problemas 1D: r⃗ = (x, y) e v⃗ = (dx/dt, dy/dt)",
    audioSrc: "/audio/physics/fis-ep07.mp3",
    durationHint: "3:10",
    themeAccent: "#0EA5E9",
    boardRef: "Aula 3 · Fotos 3 e 5 da Lousa",
    takeaways: [
      "As sombras projetadas nos eixos X e Y transformam qualquer trajetória 2D em dois movimentos 1D independentes!",
      "Posição r⃗ = (x, y) sai da origem (0,0) até o ponto; deslocamento Δr⃗ = r⃗_f − r⃗_i liga dois instantes.",
      "Na lousa: rᵢ=(1,3), r₂=(3,4), r_f=(5,2) ⇒ Δr⃗ = (4,−1) e v⃗(t) = (dx/dt, dy/dt) tangencia a trajetória!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "board-curve",
      planarT: 2,
      planarT1: 1,
      planarT2: 3,
      showShadows: true,
    },
    scenes: [
      {
        id: "two-lamps",
        startSec: 0,
        endSec: 48,
        label: "1. As Lanternas & Sombras: Decompondo o Movimento 2D",
        subtitle: "Fotos 3 e 5 à esquerda: uma barra de luz em cima projeta a sombra em X; outra na lateral projeta a sombra em Y!",
        keyFormula: "Movimento no Plano 2D = ( x(t)  ,  y(t) )",
        soundCue: "lightRay",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "board-curve",
          planarT: 1.8,
          planarT1: 1,
          planarT2: 3,
          showShadows: true,
        },
        script:
          "Agora damos um salto gigante da reta para o plano! Olhe para o desenho à esquerda das Fotos Três e Cinco da lousa: o professor desenhou uma trajetória toda cheia de curva com um loop, e colocou fileiras de setinhas em cima e do lado, como se fossem lâmpadas iluminando o movimento! Pense na sombra que uma bolinha andando nessa curva faz no chão horizontal: essa sombra só vai para a esquerda e para a direita ao longo do eixo x! Enquanto isso, a sombra na parede vertical só sobe e desce no eixo y! Pronto: um movimento bidimensional complicado virou simplesmente dois movimentos unidimensionais acontecendo ao mesmo tempo!",
      },
      {
        id: "pos-vectors",
        startSec: 48,
        endSec: 94,
        label: "2. Vetor Posição na Lousa: r⃗ᵢ = (1, 3), r⃗₂ = (3, 4), r⃗_f = (5, 2)",
        subtitle: "Direita das Fotos 3 e 5: r⃗ = (x, y) é uma flecha que nasce na origem (0,0) e aponta para onde a partícula está!",
        keyFormula: "r⃗ = (x, y)   ·   tᵢ=1 → (1,3) · t₂ → (3,4) · t_f=3 → (5,2)",
        soundCue: "compassPin",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "board-curve",
          planarT: 1.0,
          planarT1: 1,
          planarT2: 3,
          showShadows: true,
        },
        script:
          "Ao lado das lanternas, o professor colocou três instantes num plano cartesiano x y! No instante inicial t i igual a um, a partícula passa pelo ponto um vírgula três; então desenhamos uma flecha saindo da origem zero zero até lá: é o vetor posição r i igual a um vírgula três! No instante t dois, ela passa pelo topo em três vírgula quatro: vetor r dois igual a três vírgula quatro! E no instante final t f igual a três, ela desce até cinco vírgula dois: vetor r f igual a cinco vírgula dois! Cada par ordenado agora representa o vetor posição r de t igual a x de t vírgula y de t!",
      },
      {
        id: "disp-vmed",
        startSec: 94,
        endSec: 142,
        label: "3. Deslocamento Δr⃗ e Velocidade Média Vetorial",
        subtitle: "Δr⃗ liga o ponto inicial (1,3) ao final (5,2). Dividindo por Δt = 2 s, sai v⃗_méd = (Δx/Δt, Δy/Δt)!",
        keyFormula: "v⃗_méd = Δr⃗ / Δt = (Δx/Δt , Δy/Δt) = ( (5−1)/2 , (2−3)/2 ) = (2, −0,5)",
        soundCue: "rulerSlide",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "board-curve",
          planarT: 3.0,
          planarT1: 1,
          planarT2: 3,
          showShadows: true,
        },
        script:
          "Veja agora a seta grossa atravessando a curva na lousa: ela sai de r i e aponta para r f! Esse é o vetor deslocamento delta r, que é final menos inicial: cinco menos um dá quatro em x, e dois menos três dá menos um em y! Para achar o vetor velocidade média entre t igual a um e t igual a três — onde delta t vale três menos um, igual a dois segundos — basta dividir cada coordenada por delta t! Nasce na lousa: v méd igual a delta x sobre delta t vírgula delta y sobre delta t! Com os números da lousa dá quatro sobre dois e menos um sobre dois, ou seja, dois vírgula menos zero vírgula cinco!",
      },
      {
        id: "v-tangent",
        startSec: 142,
        endSec: 190,
        label: "4. Velocidade Instantânea 2D: v⃗ = (dx/dt, dy/dt)",
        subtitle: "Quando Δt → 0, cada componente vira uma derivada 1D normal, e o vetor v⃗ aponta tangente à trajetória!",
        keyFormula: "v⃗(t) = ( dx/dt , dy/dt ) = ( v_x , v_y )",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "board-curve",
          planarT: 2.0,
          planarT1: 1,
          planarT2: 3,
          showShadows: true,
        },
        script:
          "E para encontrar o vetor velocidade instantânea no plano? Exatamente a mesma receita que acabamos de provar! Quando encolhemos delta t até zero, delta x sobre delta t vira a derivada d x d t — que é v x — e delta y sobre delta t vira d y d t — que é v y! Portanto, para derivar um vetor posição no plano, basta derivar a coordenada x de um lado da vírgula e derivar a coordenada y do outro lado da vírgula! Geometricamente, a ponta da flecha velocidade v nunca fica secante: ela sempre aponta tangente à trajetória para onde a partícula está indo naquele segundo!",
      },
    ],
  },

  /* ===================== EP 08 ===================== */
  {
    id: "fis-ep08",
    number: "EP. 08",
    tag: "Aula 3 · Exercício Top 10 / P1 Q11",
    title: "Exercício 'Top 10' da Lousa: r⃗(t) = (40t, −5t² + 30t)",
    subtitle: "Resolução completa do quadro (Fotos 6 e 7) + os itens de prova da Lista P1 (Q11: v_méd, altura máx e solo)",
    audioSrc: "/audio/physics/fis-ep08.mp3",
    durationHint: "3:25",
    themeAccent: "#F97316",
    boardRef: "Aula 3 · Fotos 6 e 7 ('Top 10') + Lista P1 Q11",
    takeaways: [
      "Derivando termo a termo: v⃗(t) = (40, −10t + 30)  e  a⃗(t) = (0, −10) (queda livre no eixo Y!).",
      "De 0→1 s (lousa): v⃗_méd = (40, 25). De 0→2 s (Lista P1 Q11): v⃗_méd = (40, 20). Já a⃗_méd = (0, −10) = a⃗(t) sempre!",
      "Altura máxima (t > 0): v_y = 0 ⇒ t = 3 s e y_máx = 45 m! Bate no solo (y = 0): t = 6 s!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q11",
      planarT: 1.5,
      planarT1: 0,
      planarT2: 1,
      showShadows: true,
    },
    scenes: [
      {
        id: "top10-setup",
        startSec: 0,
        endSec: 46,
        label: "1. O 'Top 10' da Lousa (e Questão 11 da Lista P1!)",
        subtitle: "r⃗(t) = (40t, −5t² + 30t) descreve um projétil: sombra em X anda uniforme (40t); sombra em Y sobe e cai (−5t² + 30t)!",
        keyFormula: "r⃗(t) = ( x(t) , y(t) ) = ( 40t , −5t² + 30t )",
        soundCue: "whoosh",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q11",
          planarT: 1.0,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Chegamos no famoso exercício Top Dez que o professor escreveu no cantinho da Foto Seis e Sete da lousa — e olha o spoiler: ele caiu IGUALZINHO como a Questão Onze da Lista P Uno que você recebeu! O enunciado dá o vetor posição r de t igual a quarenta t vírgula menos cinco t ao quadrado mais trinta t! Antes de fazer qualquer conta, entenda a física: no eixo x temos quarenta t, então a sombra horizontal desliza com velocidade constante para a direita; no eixo y temos menos cinco t ao quadrado mais trinta t, o famoso lançamento vertical sob ação da gravidade de dez metros por segundo ao quadrado para baixo!",
      },
      {
        id: "top10-item-a",
        startSec: 46,
        endSec: 98,
        label: "2. Item (a): Derivando v⃗(t) = (40, −10t + 30) e a⃗(t) = (0, −10)",
        subtitle: "Aplicando a regra do tombo em cada coordenada duas vezes seguidas — sem mistura entre X e Y!",
        keyFormula: "v⃗(t) = (40, −10t + 30) m/s   ·   a⃗(t) = (0, −10) m/s²",
        soundCue: "pencil",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q11",
          planarT: 2.0,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Vamos resolver o item A: calcule v e a em função do tempo! Derivando x igual a quarenta t: o expoente um tomba, fica quarenta! Derivando y igual a menos cinco t ao quadrado mais trinta t: no menos cinco t ao quadrado o dois tomba dando menos dez t; no trinta t o um tomba dando trinta! Então v de t é igual a quarenta vírgula menos dez t mais trinta! Agora derivamos v para achar a aceleração a! Derivada de quarenta é constante, dá zero! Em menos dez t mais trinta, menos dez t vira menos dez e o trinta constante morre virando zero! Logo, a de t é zero vírgula menos dez — aceleração cem por cento vertical apontando para baixo!",
      },
      {
        id: "top10-vmed-amed",
        startSec: 98,
        endSec: 152,
        label: "3. Item (b): v⃗_méd e a⃗_méd (t = 0→1 s da Lousa e 0→2 s da P1)",
        subtitle: "Na lousa (0→1 s): v⃗_méd = (40, 25). Na P1 Q11 (0→2 s): v⃗_méd = (40, 20). Já a⃗_méd = (0, −10) nos dois!",
        keyFormula: "0→1s: v⃗_méd=(40,25) | 0→2s: v⃗_méd=(40,20) | a⃗_méd=(0,−10)",
        soundCue: "squareClick",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q11",
          planarT: 1.0,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Olha o item B na Foto Sete da lousa: o professor pediu v méd e a méd de t igual a zero até um segundo! Calculamos x de um menos x de zero, que é quarenta menos zero, dividido por um, dando quarenta. E y de um menos y de zero, que é vinte e cinco menos zero, dividido por um, dando vinte e cinco! Resultado da lousa: v méd igual a quarenta vírgula vinte e cinco! Repare que na Lista P Uno a única troca é o intervalo até t igual a dois segundos: aí y de dois vale menos cinco vezes quatro mais sessenta, igual a quarenta, dividido por dois dá vinte — v méd igual a quarenta vírgula vinte! Já para a aceleração média, como v y cai dez por segundo de forma constante, tanto em um segundo quanto em dois segundos ela vale exatamente zero vírgula menos dez, igualzinho ao vetor a de t!",
      },
      {
        id: "top10-ymax-solo",
        startSec: 152,
        endSec: 205,
        label: "4. Itens (c), (d), (e) da Prova: Altura Máxima e Solo!",
        subtitle: "No topo da trajetória a sombra vertical PARA de subir (v_y = 0)! E ao bater no solo, a altura y(t) zera!",
        keyFormula: "v_y = 0 ⇒ t_máx = 3s, y_máx = 45m  ·  y = 0 ⇒ t_solo = 6s",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q11",
          planarT: 3.0,
          planarT1: 0,
          planarT2: 2,
          showShadows: true,
        },
        script:
          "E para fechar os itens C, D e E da Lista P Uno no Top Dez! Item C: em que instante t maior que zero a partícula alcança a altura máxima? Cuidado: a partícula NÃO para no topo porque v x continua quarenta para a direita! Quem zera no ponto mais alto é a componente vertical v y! Igualamos menos dez t mais trinta igual a zero, e sai t igual a três segundos! Item D: qual a altura máxima y máx? Substitua t igual a três segundos lá no y da posição: menos cinco vezes nove mais trinta vezes três igual a quarenta e cinco metros! E item E: quando bate no solo? É quando a altura y volta a ser zero: menos cinco t ao quadrado mais trinta t igual a zero, fatora t em evidência: t igual a zero na largada e t igual a seis segundos na queda!",
      },
    ],
  },

  /* ===================== EP 09 ===================== */
  {
    id: "fis-ep09",
    number: "EP. 09",
    tag: "Lista P1 · Aula Bônus de Prova",
    title: "Especial P1 UERJ: Receita das 6 Questões de Cinemática 2D",
    subtitle: "Dominando Q01, Q05, Q09 (com aₓ = 6t!), Q11, Q14 e a pegadinha cúbica da Q15 (y = t³ − 2t²)",
    audioSrc: "/audio/physics/fis-ep09.mp3",
    durationHint: "3:05",
    themeAccent: "#EC4899",
    boardRef: "Lista P1 da Outra Turma · Questões 1, 5, 9, 11, 14 e 15",
    takeaways: [
      "Um terço inteiro da Lista P1 (6 de 18 questões!) usa EXATAMENTE o algoritmo do Top 10.",
      "Na Q09, r(t) = (t³, −5t² + 20t) tem aceleração horizontal VARIÁVEL aₓ(t) = 6t ≠ a_x,méd!",
      "Na Q15, r(t) = (t, t³ − 2t²): v_y = 0 em t = 4/3 s é um MÍNIMO local (y = −32/27 m), e y = 0 em t = 2 s!",
    ],
    defaultLabState: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: "planar2d",
      planarPresetId: "p1-q09",
      planarT: 2.0,
      planarT1: 0,
      planarT2: 2,
      showShadows: true,
    },
    scenes: [
      {
        id: "p1-5step-recipe",
        startSec: 0,
        endSec: 46,
        label: "1. Um Terço da Prova P1 Segue os Mesmos 5 Passos!",
        subtitle: "As questões Q01, Q05, Q09, Q11, Q14 e Q15 perguntam os MESMOS itens (a)–(e)! Basta dominar a receita!",
        keyFormula: "(a) Derivar 2×  ·  (b) Δr/Δt e Δv/Δt  ·  (c) v_y=0  ·  (d) y(t_c)  ·  (e) y=0",
        soundCue: "quadrantChime",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q01",
          planarT: 5.0,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Se você olhar a Lista da P Uno que a outra turma recebeu, vai levar um susto bom: nada menos que seis das dezoito questões — Um, Cinco, Nove, Onze, Quatorze e Quinze — pedem exatamente os mesmos cinco passos do Top Dez! Passo A: derive x e y uma vez para achar v de t, e mais uma vez para achar a de t. Passo B: use final menos inicial dividido por delta t para v méd e a méd. Passo C: iguale v y a zero para o instante crítico. Passo D: jogue esse instante em y para achar y máximo. Passo E: iguale y a zero para achar quando bate no solo! Por exemplo, na Q Uno, vinte t vírgula menos dois t ao quadrado mais vinte t dá altura máxima cinquenta metros em cinco segundos e solo em dez segundos!",
      },
      {
        id: "p1-q09-cubic-x",
        startSec: 46,
        endSec: 94,
        label: "2. Alerta na Q09: r⃗(t) = (t³, −5t² + 20t) · aₓ Varia!",
        subtitle: "Aqui x = t³ ⇒ vₓ = 3t² ⇒ aₓ = 6t! Então a_méd(0→2 s) = (6, −10), mas a(t) = (6t, −10) muda a cada segundo!",
        keyFormula: "v⃗ = (3t², −10t + 20)  ·  a⃗ = (6t, −10)  ·  a⃗_méd(0→2) = (6, −10)",
        soundCue: "stampAlert",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q09",
          planarT: 2.0,
          planarT1: 0,
          planarT2: 2,
          showShadows: true,
        },
        script:
          "Mas atenção a duas pegadinhas geniais que o professor colocou nessa lista! A primeira está na Questão Nove: r de t igual a t ao cubo vírgula menos cinco t ao quadrado mais vinte t. Em y é tudo normal: y máximo vinte metros em dois segundos e solo em quatro segundos. Mas olhe para o eixo x: t ao cubo! Derivando uma vez, v x é três t ao quadrado; derivando de novo, a x é seis t! Pela primeira vez na lista, a aceleração horizontal NÃO é zero nem constante — ela cresce com o tempo! Por isso, de zero a dois segundos, a velocidade média dá quatro vírgula dez, e a aceleração média dá seis vírgula menos dez, diferente da aceleração instantânea seis t vírgula menos dez!",
      },
      {
        id: "p1-q15-trap",
        startSec: 94,
        endSec: 142,
        label: "3. A Grande Pegadinha da Q15: r⃗(t) = (t, t³ − 2t²)",
        subtitle: "v_y = 3t² − 4t = 0 em t = 4/3 s é um VALE MÍNIMO (y = −32/27 m)! A curva desce abaixo do solo e só zera em t = 2 s!",
        keyFormula: "v_y = 3t² − 4t = 0 ⇒ t = 4/3s (mínimo y = −32/27) · y = 0 ⇒ t = 2s",
        soundCue: "mirrorGlass",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q15",
          planarT: 1.33,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Agora a pegadinha campeã da Questão Quinze: r de t igual a t vírgula t ao cubo menos dois t ao quadrado! Quem faz no piloto automático deriva y e iguala a zero: três t ao quadrado menos quatro t igual a zero, encontrando t igual a quatro terços de segundo. Mas olha o valor de y nesse ponto: dá menos trinta e dois sobre vinte e sete metros — um valor NEGATIVO! Por quê? Porque t ao cubo menos dois t ao quadrado primeiro desce abaixo do eixo, atinge um vale MÍNIMO em quatro terços de segundo, e depois sobe para sempre, cruzando o solo y igual a zero em t igual a dois segundos! Na prova, sempre comente que em t igual a quatro terços ocorre um mínimo local abaixo da origem!",
      },
      {
        id: "p1-checklist-master",
        startSec: 142,
        endSec: 185,
        label: "4. Seu Checklist Invencível para a P1",
        subtitle: "Confira todas as 18 questões na aba Listas P1 & P2 e teste cada uma no Lab Interativo 2D!",
        keyFormula: "Derivação afiada + Olho nos sinais + Teste no Lab 2D = P1 garantida!",
        soundCue: "resolve",
        labState: {
          ...DEFAULT_PHYSICS_LAB_STATE,
          subMode: "planar2d",
          planarPresetId: "p1-q14",
          planarT: 16.0,
          planarT1: 0,
          planarT2: 1,
          showShadows: true,
        },
        script:
          "Resumindo o mapa da mina: domine primeiro a regra da derivação, pratique bastante as seis questões de cinemática no plano usando nosso Laboratório Dois D, e depois avance para os blocos de Leis de Newton, Conservação de Energia e Trabalho na aba Listas P Uno e P Dois logo ali em cima! Cada questão já está resolvida passo a passo com diagrama para você gabaritar a prova da UERJ!",
      },
    ],
  },
];
