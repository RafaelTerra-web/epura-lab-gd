import { runEpisodeTtsBuild } from "./lib/tts-episode-builder.mjs";

runEpisodeTtsBuild({
  tsFilePath: "src/lib/gd-epura-list.ts",
  exportName: "GD_EPURA_BLOCKS",
  idField: "episodeId",
  outSubdir: "gd-list",
  audioBaseUrl: "/audio/gd-list",
  bannerTitle: "Geometria Descritiva · Lista de Épura (Blocos 1–3)",
  promptStyle:
    "Leia em português do Brasil com voz masculina jovem, didática, calma, entusiasmada e muito clara de professor universitário de Geometria Descritiva da UERJ orientando o aluno a desenhar pontos em épura na folha A4 (linha de terra, cota, afastamento e diedros), com pausas naturais de raciocínio:",
}).catch((err) => {
  console.error("Erro:", err);
  process.exitCode = 1;
});
