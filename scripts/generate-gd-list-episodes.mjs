import { runEpisodeTtsBuild } from "./lib/tts-episode-builder.mjs";

runEpisodeTtsBuild({
  tsFilePath: "src/lib/gd-epura-list.ts",
  exportName: "GD_EPURA_BLOCKS",
  idField: "episodeId",
  outSubdir: "gd-list",
  audioBaseUrl: "/audio/gd-list",
  bannerTitle: "Geometria Descritiva · Lista de Épura (Blocos 1–3)",
}).catch((err) => {
  console.error("Erro:", err);
  process.exitCode = 1;
});
