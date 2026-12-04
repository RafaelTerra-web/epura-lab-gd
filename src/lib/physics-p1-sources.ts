export const PHYSICS_PLAYLIST_ID = "PLbDMSY9C702hJj0gqOEo_0ErenMei7peA";
export const PHYSICS_PLAYLIST = [
  ["kmllChIi4Os", "1:34:44", "Física 1 - Aula1 - Movimento (parte 1)"],
  ["9f5HU4HvW8U", "2:39:55", "Física 1 - Aula 2 - Movimento (parte 2)"],
  ["UH07AzFxvQQ", "1:40:45", "Física 1 - Aula 3: Movimento (parte 3)"],
  ["V07hDWXO-JU", "2:50:32", "Física 1 - Aula 4: Movimento (parte4)"],
  ["orB7fw-UWas", "1:45:05", "Aula 5 - Física 1 - Movimento (parte 5)"],
  ["VS4B1Ym1Gww", "2:15:46", "Aula 6 - Física 1 - Galileo e Newton - Quantidade de Movimento"],
  ["ae_Flwd8NYU", "1:58:33", "Física 1 - Aula 7 - Galileo e Newton (Leis de Newton)"],
  ["eWG2F8IFBJo", "1:51:17", "Física 1 - Aula 8 - Galileo e Newton (Leis de Newton - Parte 2)"],
  ["Ih_afa3GvJ4", "1:58:37", "Aula 9 - Física 1 - As Três Leis - parte II"],
  ["zfYow4O8D4A", "2:31:53", "Aula 10 - Física 1 - O Sistema de Newton"],
  ["Cy8hEC-4xms", "2:01:21", "Aula 11 - Física 1 - O Sistema de Newton - parte 3"],
  ["usbNnFFu0dM", "1:54:59", "Aula 11 - Outra Segunda Lei (???!!) - Trabalho e Energia (parte 1)"],
  ["iudeAZ-QYZ0", "2:32:03", "Aula 12 - Uma outra segunda Lei? (parte 2)"],
  ["nOJvt4joERw", "1:50:03", "Aula 14 - Energia Mecânica - parte 1"],
  ["FlD7ckpcvAE", "1:08:59", "Aula Exercícios 2"],
  ["HfYWNdzY9yU", "1:52:55", "Aula 15 - Energia Potencial e Movimento Circular (que raio essas duas coisas têm em comum?)"],
  ["iIVeuiCwY6M", "1:51:09", "Aula 16 - Energia Potencial e Movimento Circular (que raio essas duas coisas têm em comum?) 2"],
  ["aurEPXbsBVs", "2:17:53", "Aula 17 - Trabalho, Energia e Movimento Circular (!!!?!?!???!!)"],
  ["wOj1cUqjncw", "1:17:07", "Aula 22 - Centro de Massa e Colisões - parte 1"],
  ["orwxZ20iqrE", "3:15:55", "Aula 22 - continuação"],
] as const;

export function physicsPlaylistUrl(position: number) {
  const entry = PHYSICS_PLAYLIST[position - 1];
  return entry ? `https://www.youtube.com/watch?v=${entry[0]}&list=${PHYSICS_PLAYLIST_ID}&index=${position}` : null;
}

export const P1_FAMILIES = {
  kinematics: { title: "Cinemática vetorial", question: 1 },
  pendulum: { title: "Pêndulo", question: 2 },
  dome: { title: "Semiesfera externa", question: 2 },
  loop: { title: "Loop circular", question: 2 },
  bowl: { title: "Vasilha semiesférica", question: 2 },
  painter: { title: "Pintor e plataforma", question: 3 },
  chain: { title: "Corrente de três elos", question: 3 },
  ramp: { title: "Plano inclinado", question: 4 },
} as const;

export type P1Family = keyof typeof P1_FAMILIES;

type Axis = "horizontal" | "vertical";
interface HistoricalVersion {
  page: number;
  kinematics: readonly [xCoefficient: number, xPower: number, yCubic: number, yQuadratic: number, yLinear: number, from: number, to: number];
  circular: readonly [family: "pendulum" | "dome" | "loop" | "bowl", angleAxis: Axis, symbol: "θ"];
  system: readonly ["painter" | "chain", firstMass: number, secondMass: number, accelerationOrThirdMass: number, force?: number];
  ramp: readonly [given: "H" | "D" | "C", angleAxis: Axis, symbol: "θ" | "β"];
}

export const P1_HISTORICAL: readonly HistoricalVersion[] = [
  { page: 1, kinematics: [1,1,-1/4,1,0,1,2], circular: ["pendulum","vertical","θ"], system: ["painter",80,40,1/2], ramp: ["H","horizontal","θ"] },
  { page: 2, kinematics: [2,1,-1,4,0,0,1], circular: ["dome","vertical","θ"], system: ["chain",1,2,1,52], ramp: ["D","horizontal","β"] },
  { page: 3, kinematics: [3,1,0,-1,4,0,1], circular: ["loop","horizontal","θ"], system: ["chain",1,2,1,52], ramp: ["H","vertical","θ"] },
  { page: 4, kinematics: [1,1,-1/2,4,0,0,1], circular: ["bowl","vertical","θ"], system: ["painter",90,60,1/3], ramp: ["C","vertical","β"] },
  { page: 5, kinematics: [1,2,-1,6,0,1,2], circular: ["pendulum","horizontal","θ"], system: ["painter",100,40,1/2], ramp: ["H","horizontal","θ"] },
  { page: 6, kinematics: [2,2,-1,8,0,0,1], circular: ["dome","horizontal","θ"], system: ["chain",1,2,3,72], ramp: ["D","horizontal","β"] },
  { page: 7, kinematics: [3,1,0,-2,6,0,1], circular: ["loop","vertical","θ"], system: ["chain",3,2,1,72], ramp: ["H","vertical","θ"] },
  { page: 8, kinematics: [1,3,-1/3,4,0,0,1], circular: ["bowl","vertical","θ"], system: ["painter",90,45,1/3], ramp: ["C","vertical","β"] },
  { page: 9, kinematics: [2,1,-1/2,1,0,1,2], circular: ["pendulum","vertical","θ"], system: ["painter",80,40,1/4], ramp: ["H","horizontal","θ"] },
  { page: 10, kinematics: [4,1,-2,4,0,0,1], circular: ["dome","vertical","θ"], system: ["chain",2,1,1,52], ramp: ["D","horizontal","β"] },
  { page: 11, kinematics: [3,1,0,-1,8,0,1], circular: ["loop","horizontal","θ"], system: ["chain",2,2,1,60], ramp: ["H","vertical","θ"] },
  { page: 12, kinematics: [2,1,-1/4,4,0,0,1], circular: ["bowl","vertical","θ"], system: ["painter",60,20,1/2], ramp: ["C","vertical","β"] },
  { page: 13, kinematics: [2,2,-1/2,6,0,1,2], circular: ["pendulum","horizontal","θ"], system: ["painter",60,40,1/2], ramp: ["H","horizontal","θ"] },
  { page: 14, kinematics: [2,2,-1,12,0,0,1], circular: ["dome","horizontal","θ"], system: ["chain",1,3,2,72], ramp: ["D","horizontal","β"] },
  { page: 15, kinematics: [3,1,0,-2,6,0,1], circular: ["loop","vertical","θ"], system: ["chain",3,1,2,72], ramp: ["H","vertical","θ"] },
  { page: 16, kinematics: [2,3,-1/3,2,0,0,1], circular: ["bowl","vertical","θ"], system: ["painter",90,45,1/5], ramp: ["C","vertical","β"] },
];

const ITEM_OBJECTIVES: Record<P1Family, readonly string[]> = {
  kinematics: ["Funções v⃗(t) e a⃗(t)", "Velocidade média e aceleração média", "Instante de altura máxima", "Altura máxima", "Instante e posição do impacto"],
  pendulum: ["Forças em A e referencial", "Equações de Newton e energias", "Rapidez e aceleração centrípeta em A", "Tração em A", "Rapidez e tração no ponto B"],
  dome: ["Forças em A e referencial", "Equações de Newton e energias", "Rapidez e aceleração centrípeta em A", "Normal em A", "Ângulo de desprendimento"],
  loop: ["Forças em A, referencial e Newton", "Energias e rapidez em A", "Acelerações e normal em A", "Perda de contato a partir de H = 2R", "Altura mínima para completar o loop"],
  bowl: ["Forças em A e referencial", "Equações de Newton e energias", "Rapidez e aceleração centrípeta em A", "Normal em A", "Rapidez e normal no fundo"],
  painter: ["Diagramas e referencial", "Forças no referencial", "Equações de Newton separadas", "Forças no pintor", "Forças na plataforma"],
  chain: ["Diagramas de cada elo", "Referencial e forças", "Equações de Newton", "Aceleração", "Forças em cada elo"],
  ramp: ["Referencial e diagrama", "Forças", "Aceleração", "Trabalhos individuais", "Energia mecânica e rapidez final"],
};

export const P1_OCCURRENCES = P1_HISTORICAL.flatMap((version) =>
  (["kinematics", version.circular[0], version.system[0], "ramp"] as const).map((family) => ({
    page: version.page,
    family,
    question: P1_FAMILIES[family].question,
    items: ITEM_OBJECTIVES[family].map((objective, index) => ({
      letter: "abcde"[index], objective,
    })),
  })),
);

export const P1_TOP_TEN = {
  title: "Lançamento oblíquo da lousa",
  notation: "r⃗(t) = (40t; −5t² + 30t)",
  origin: "Lousa da Aula 3, registro fotográfico",
  playlistPosition: 3,
  episodeId: "fis-ep08",
  family: "kinematics",
  comparison: "A Q1 das 16 versões usa os mesmos tipos de pedido. As variantes cúbicas exigem conferir a aceleração variável. A numeração oficial e o trecho exato do vídeo seguem sem confirmação.",
} as const;
