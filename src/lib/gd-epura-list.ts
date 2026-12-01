import type { GDPoint } from "./gd-math";
import type { VideoSound } from "./video-effects";

export interface GdEpuraListPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  blockId: "b1" | "b2" | "b3";
  regionAnswer: string;
  shortAnswer: string;
  pvRule: string;
  phRule: string;
  paperTip: string;
}

export interface GdEpuraBlockScene {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
  subtitle: string;
  focusPointLabel: string;
  soundCue?: VideoSound;
  script: string;
}

export interface GdEpuraBlock {
  id: "b1" | "b2" | "b3";
  episodeId: string;
  presetId: string;
  number: string;
  title: string;
  subtitle: string;
  audioSrc: string;
  durationHint: string;
  themeAccent: string;
  showBisectors?: boolean;
  columnTitle: "Diedro" | "Posição";
  points: GdEpuraListPoint[];
  scenes: GdEpuraBlockScene[];
}

export interface GdListTimingsMap {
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

export const GD_EPURA_BLOCKS: GdEpuraBlock[] = [
  {
    id: "b1",
    episodeId: "gd-list-b1",
    presetId: "lista-epura-bloco1",
    number: "BLOCO 1",
    title: "Lista de Épura · Bloco 1: Pontos (A), (B), (C) e (D)",
    subtitle: "Um ponto em cada um dos 4 diedros na mesma origem O (1 unidade = 1 cm na folha A4)",
    audioSrc: "/audio/gd-list/gd-list-b1.mp3",
    durationHint: "2:25",
    themeAccent: "#38BDF8",
    columnTitle: "Diedro",
    points: [
      {
        id: "la",
        label: "A",
        x: -4,
        y: 2,
        z: 5,
        blockId: "b1",
        regionAnswer: "1º Diedro (+; +)",
        shortAnswer: "1º Diedro",
        pvRule: "A' fica 5 cm ACIMA da LT (cota +5)",
        phRule: "A fica 2 cm ABAIXO da LT (afast. +2 desce)",
        paperTip: "Meça 4 cm à esquerda da origem O na LT para traçar a linha de chamada.",
      },
      {
        id: "lb",
        label: "B",
        x: -2,
        y: -3,
        z: 2,
        blockId: "b1",
        regionAnswer: "2º Diedro (−; +)",
        shortAnswer: "2º Diedro",
        pvRule: "B' fica 2 cm ACIMA da LT (cota +2)",
        phRule: "B fica 3 cm ACIMA da LT (afast. −3 sobe!)",
        paperTip: "Ambas as projeções ficam ACIMA da LT (B acima de B'!) na abscissa −2 cm.",
      },
      {
        id: "lc",
        label: "C",
        x: 0,
        y: -4,
        z: -1,
        blockId: "b1",
        regionAnswer: "3º Diedro (−; −)",
        shortAnswer: "3º Diedro",
        pvRule: "C' fica 1 cm ABAIXO da LT (cota −1)",
        phRule: "C fica 4 cm ACIMA da LT (afast. −4 sobe)",
        paperTip: "Abscissa = 0: a linha de chamada passa EXATAMENTE pela origem O!",
      },
      {
        id: "ld",
        label: "D",
        x: 2,
        y: 5,
        z: -3,
        blockId: "b1",
        regionAnswer: "4º Diedro (+; −)",
        shortAnswer: "4º Diedro",
        pvRule: "D' fica 3 cm ABAIXO da LT (cota −3)",
        phRule: "D fica 5 cm ABAIXO da LT (afast. +5 desce)",
        paperTip: "Ambas as projeções ficam ABAIXO da LT (D abaixo de D') em +2 cm à direita de O.",
      },
    ],
    scenes: [
      {
        id: "b1-pt-a",
        startSec: 0,
        endSec: 38,
        label: "(A)(−4; +2; +5) · 1º Diedro",
        subtitle: "Em x = −4 cm (esquerda de O): cota +5 cm SOBE para A'; afastamento +2 cm DESCE para A!",
        focusPointLabel: "A",
        soundCue: "rulerSlide",
        script:
          "Fala pessoal! Vamos resolver passo a passo o Bloco Um da Lista de Épura do professor André Castro! Comece traçando uma Linha de Terra horizontal bem no meio da sua folha A4 e marque a origem O no centro, na escala de um centímetro por unidade! Vamos ao ponto A de coordenadas menos quatro, mais dois e mais cinco. Primeiro olhe os sinais do afastamento e da cota: mais dois e mais cinco, portanto A está no Primeiro Diedro! Na épura, ande quatro centímetros para a esquerda de O e passe a linha de chamada vertical com traço fino dois H. Suba cinco centímetros acima da LT para marcar A linha, e desça dois centímetros abaixo da LT para marcar A!",
      },
      {
        id: "b1-pt-b",
        startSec: 38,
        endSec: 74,
        label: "(B)(−2; −3; +2) · 2º Diedro",
        subtitle: "Em x = −2 cm: B' sobe +2 cm e B também SOBE 3 cm (afastamento negativo rebate para cima!).",
        focusPointLabel: "B",
        soundCue: "pencil",
        script:
          "Agora o ponto B: menos dois, menos três e mais dois. Afastamento negativo e cota positiva colocam B no Segundo Diedro! Na mesma folha e usando a MESMA origem O, ande dois centímetros à esquerda de O para a linha de chamada. Como a cota é mais dois, suba dois centímetros acima da LT para marcar B linha. Já o afastamento é menos três — e o piso traseiro rebate para CIMA! Então meça três centímetros acima da LT e marque B! As duas projeções ficam acima da Linha de Terra!",
      },
      {
        id: "b1-pt-c",
        startSec: 74,
        endSec: 110,
        label: "(C)(0; −4; −1) · 3º Diedro na Origem O",
        subtitle: "Abscissa ZERO = linha de chamada sobre a própria origem O! C sobe 4 cm e C' desce 1 cm.",
        focusPointLabel: "C",
        soundCue: "compassPin",
        script:
          "Olha o ponto C: zero, menos quatro e menos um! Sinais menos e menos indicam Terceiro Diedro — exatamente o oposto do primeiro! E atenção à abscissa zero: você não vai nem para a esquerda nem para a direita — a linha de chamada passa exatamente em cima da marcação da origem O! Suba quatro centímetros acima da LT para marcar C, pois o afastamento é menos quatro; e desça um centímetro abaixo da LT para marcar C linha, pois a cota é menos um!",
      },
      {
        id: "b1-pt-d",
        startSec: 110,
        endSec: 145,
        label: "(D)(+2; +5; −3) · 4º Diedro",
        subtitle: "Em x = +2 cm à direita de O: D' desce 3 cm (cota −3) e D desce 5 cm (afastamento +5).",
        focusPointLabel: "D",
        soundCue: "resolve",
        script:
          "Para fechar o Bloco Um, temos o ponto D: mais dois, mais cinco e menos três. Afastamento positivo e cota negativa definem o Quarto Diedro! Ande dois centímetros para a direita da origem O na Linha de Terra. Aqui tudo desce: desça três centímetros para marcar D linha e desça cinco centímetros para marcar D! Pronto: você completou na mesma folha A4 um representante de cada um dos quatro diedros!",
      },
    ],
  },
  {
    id: "b2",
    episodeId: "gd-list-b2",
    presetId: "lista-epura-bloco2",
    number: "BLOCO 2",
    title: "Lista de Épura · Bloco 2: Pontos (E), (F), (G) e (H)",
    subtitle: "Nova origem O: todos os 4 diedros + ponto (E) simétrico sobre o 1º Bissetor (β₁₃)",
    audioSrc: "/audio/gd-list/gd-list-b2.mp3",
    durationHint: "2:20",
    themeAccent: "#10B981",
    showBisectors: true,
    columnTitle: "Diedro",
    points: [
      {
        id: "le",
        label: "E",
        x: 4,
        y: 3,
        z: 3,
        blockId: "b2",
        regionAnswer: "1º Diedro (+; +) · 1º Bissetor β₁₃",
        shortAnswer: "1º Diedro (β₁₃)",
        pvRule: "E' fica 3 cm ACIMA da LT",
        phRule: "E fica 3 cm ABAIXO da LT (simétrico!)",
        paperTip: "Como afastamento = cota = +3, E e E' ficam à mesma distância (3 cm) da LT!",
      },
      {
        id: "lf",
        label: "F",
        x: -1,
        y: -2,
        z: -5,
        blockId: "b2",
        regionAnswer: "3º Diedro (−; −)",
        shortAnswer: "3º Diedro",
        pvRule: "F' fica 5 cm ABAIXO da LT",
        phRule: "F fica 2 cm ACIMA da LT",
        paperTip: "Em x = −1 cm à esquerda de O: cota −5 desce bastante (5 cm) e afastamento −2 sobe 2 cm.",
      },
      {
        id: "lg",
        label: "G",
        x: 3,
        y: -1,
        z: 4,
        blockId: "b2",
        regionAnswer: "2º Diedro (−; +)",
        shortAnswer: "2º Diedro",
        pvRule: "G' fica 4 cm ACIMA da LT",
        phRule: "G fica 1 cm ACIMA da LT",
        paperTip: "Ambas acima da LT em x = +3 cm: G a 1 cm e G' a 4 cm acima.",
      },
      {
        id: "lh",
        label: "H",
        x: 5,
        y: 1,
        z: -2,
        blockId: "b2",
        regionAnswer: "4º Diedro (+; −)",
        shortAnswer: "4º Diedro",
        pvRule: "H' fica 2 cm ABAIXO da LT",
        phRule: "H fica 1 cm ABAIXO da LT",
        paperTip: "Ambas abaixo da LT em x = +5 cm: H a 1 cm e H' a 2 cm abaixo.",
      },
    ],
    scenes: [
      {
        id: "b2-pt-e",
        startSec: 0,
        endSec: 36,
        label: "(E)(+4; +3; +3) · 1º Diedro & β₁₃!",
        subtitle: "Em x = +4 cm: E' sobe 3 cm e E desce 3 cm — simétricos em relação à LT (1º Bissetor)!",
        focusPointLabel: "E",
        soundCue: "mirrorGlass",
        script:
          "Agora o Bloco Dois! Trace uma nova Linha de Terra com uma nova origem O para este bloco. O ponto E tem coordenadas mais quatro, mais três e mais três. Afastamento positivo e cota positiva: Primeiro Diedro! E olha o bônus genial: como afastamento e cota são iguais a mais três, o ponto E pertence ao Primeiro Bissetor! Na épura, em quatro centímetros à direita de O, suba três centímetros para E linha e desça exatamente os mesmos três centímetros para E — simetria perfeita!",
      },
      {
        id: "b2-pt-f",
        startSec: 36,
        endSec: 70,
        label: "(F)(−1; −2; −5) · 3º Diedro",
        subtitle: "Em x = −1 cm: F sobe 2 cm acima da LT (afast. −2) e F' desce 5 cm abaixo (cota −5).",
        focusPointLabel: "F",
        soundCue: "pencil",
        script:
          "O ponto F vale menos um, menos dois e menos cinco. Ambos negativos: Terceiro Diedro! Ande apenas um centímetro para a esquerda de O. O afastamento menos dois sobe dois centímetros acima da LT para marcar F; já a cota menos cinco desce cinco centímetros bem abaixo da LT para marcar F linha!",
      },
      {
        id: "b2-pt-g",
        startSec: 70,
        endSec: 105,
        label: "(G)(+3; −1; +4) · 2º Diedro",
        subtitle: "Em x = +3 cm: G' sobe 4 cm e G sobe 1 cm — ambas acima da LT!",
        focusPointLabel: "G",
        soundCue: "squareClick",
        script:
          "O ponto G é mais três, menos um e mais quatro. Afastamento negativo e cota positiva significam Segundo Diedro! Vá três centímetros à direita de O. Como ambos sobem no Segundo Diedro, marque G um centímetro acima da LT e marque G linha quatro centímetros acima da LT na mesma linha de chamada!",
      },
      {
        id: "b2-pt-h",
        startSec: 105,
        endSec: 140,
        label: "(H)(+5; +1; −2) · 4º Diedro",
        subtitle: "Em x = +5 cm: H desce 1 cm e H' desce 2 cm — ambas abaixo da LT!",
        focusPointLabel: "H",
        soundCue: "resolve",
        script:
          "Para concluir o Bloco Dois, o ponto H: mais cinco, mais um e menos dois. Afastamento positivo e cota negativa indicam Quarto Diedro! Meça cinco centímetros à direita de O. As duas projeções caem abaixo da LT: desça um centímetro para H e desça dois centímetros para H linha!",
      },
    ],
  },
  {
    id: "b3",
    episodeId: "gd-list-b3",
    presetId: "lista-epura-bloco3",
    number: "BLOCO 3",
    title: "Lista de Épura · Bloco 3: Posições Especiais (I, J, K, L)",
    subtitle: "Quando cota ou afastamento vale zero: pontos sobre os semiplanos πA, πP, π'S e sobre a LT!",
    audioSrc: "/audio/gd-list/gd-list-b3.mp3",
    durationHint: "2:25",
    themeAccent: "#A855F7",
    columnTitle: "Posição",
    points: [
      {
        id: "li",
        label: "I",
        x: -3,
        y: 4,
        z: 0,
        blockId: "b3",
        regionAnswer: "Semiplano Horizontal Anterior (πA)",
        shortAnswer: "Sobre πA",
        pvRule: "I' fica NA LT (cota = 0)",
        phRule: "I desce 4 cm abaixo da LT",
        paperTip: "Não pertence a diedro: repousa sobre o piso frontal (πA) em x = −3 cm.",
      },
      {
        id: "lj",
        label: "J",
        x: 1,
        y: 0,
        z: 3,
        blockId: "b3",
        regionAnswer: "Semiplano Vertical Superior (π'S)",
        shortAnswer: "Sobre π'S",
        pvRule: "J' sobe 3 cm acima da LT",
        phRule: "J fica NA LT (afast. = 0)",
        paperTip: "Encostado na parede superior (π'S) em x = +1 cm.",
      },
      {
        id: "lk",
        label: "K",
        x: 3,
        y: -2,
        z: 0,
        blockId: "b3",
        regionAnswer: "Semiplano Horizontal Posterior (πP)",
        shortAnswer: "Sobre πP",
        pvRule: "K' fica NA LT (cota = 0)",
        phRule: "K sobe 2 cm acima da LT",
        paperTip: "Repousa no piso traseiro (πP) em x = +3 cm.",
      },
      {
        id: "ll",
        label: "L",
        x: -2,
        y: 0,
        z: 0,
        blockId: "b3",
        regionAnswer: "Sobre a Linha de Terra (LT)",
        shortAnswer: "Sobre a LT",
        pvRule: "L' fica NA LT (cota = 0)",
        phRule: "L fica NA LT (afast. = 0) ⇒ L ≡ L'",
        paperTip: "Marque L ≡ L' diretamente sobre a LT, 2 cm à esquerda de O.",
      },
    ],
    scenes: [
      {
        id: "b3-pt-i",
        startSec: 0,
        endSec: 36,
        label: "(I)(−3; +4; 0) · Sobre πA (Cota = 0)",
        subtitle: "Cota zero significa que I está no chão frontal πA: I' cai direto na LT e I desce 4 cm!",
        focusPointLabel: "I",
        soundCue: "compassPin",
        script:
          "Chegamos ao Bloco Três, onde a tabela troca 'Diedro' por 'Posição'! Por quê? Porque quando uma coordenada vale zero, o ponto não está dentro de nenhum diedro — ele está encostado em um dos planos de projeção! Comece pelo ponto I: menos três, mais quatro e zero. Como a cota é zero e o afastamento é positivo, I repousa no Semiplano Horizontal Anterior, pi A! Na épura, três centímetros à esquerda de O, marque I linha bem em cima da Linha de Terra e desça quatro centímetros para marcar I!",
      },
      {
        id: "b3-pt-j",
        startSec: 36,
        endSec: 72,
        label: "(J)(+1; 0; +3) · Sobre π'S (Afastamento = 0)",
        subtitle: "Afastamento zero significa que J encosta na parede π'S: J fica na LT e J' sobe 3 cm!",
        focusPointLabel: "J",
        soundCue: "pencil",
        script:
          "Agora o ponto J: mais um, zero e mais três. Aqui o afastamento é zero e a cota é positiva, então J está colado no Semiplano Vertical Superior, pi linha S! Um centímetro à direita da origem O, marque J direto sobre a Linha de Terra e suba três centímetros acima dela para marcar J linha!",
      },
      {
        id: "b3-pt-k",
        startSec: 72,
        endSec: 108,
        label: "(K)(+3; −2; 0) · Sobre πP (Cota = 0)",
        subtitle: "Cota zero e afastamento negativo (−2): repousa no piso traseiro πP! K' na LT e K sobe 2 cm.",
        focusPointLabel: "K",
        soundCue: "squareClick",
        script:
          "O ponto K é mais três, menos dois e zero. De novo a cota vale zero, mas agora o afastamento é negativo! Logo K está apoiado no Semiplano Horizontal Posterior, pi P! Três centímetros à direita de O, marque K linha sobre a própria Linha de Terra e suba dois centímetros acima da LT para marcar K!",
      },
      {
        id: "b3-pt-l",
        startSec: 108,
        endSec: 145,
        label: "(L)(−2; 0; 0) · Sobre a Linha de Terra (L ≡ L')",
        subtitle: "Afastamento = 0 e Cota = 0: o ponto L mora na própria LT! Suas duas projeções coincidem na LT!",
        focusPointLabel: "L",
        soundCue: "resolve",
        script:
          "Por fim, o ponto L: menos dois, zero e zero! Quando tanto o afastamento quanto a cota são zero, o ponto está exatamente sobre a dobradiça dos planos — a própria Linha de Terra! Dois centímetros à esquerda de O, não sobe nem desce nada: marque um único ponto sobre a LT e escreva L coincide com L linha! Lista inteira gabaritada com perfeição!",
      },
    ],
  },
];

export const ALL_GD_LIST_POINTS: GdEpuraListPoint[] = GD_EPURA_BLOCKS.flatMap(
  (b) => b.points
);

export function blockPointsToGDPoints(block: GdEpuraBlock): GDPoint[] {
  const palette = ["#1E56A0", "#0F766E", "#C94032", "#B45309"];
  return block.points.map((p, i) => ({
    id: p.id,
    label: p.label,
    x: p.x,
    y: p.y,
    z: p.z,
    color: palette[i % palette.length],
  }));
}
