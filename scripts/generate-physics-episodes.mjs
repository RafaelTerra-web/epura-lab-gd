import { runEpisodeTtsBuild } from "./lib/tts-episode-builder.mjs";

runEpisodeTtsBuild({
  tsFilePath: "src/lib/physics-video-episodes.ts",
  exportName: "PHYSICS_VIDEO_EPISODES",
  idField: "id",
  outSubdir: "physics",
  audioBaseUrl: "/audio/physics",
  bannerTitle: "Física Teórica 1 · Aulas 1–3 + Especial P1 (9 Episódios)",
  promptStyle:
    "Leia em português do Brasil com voz masculina jovem, didática, calma, entusiasmada e super clara de professor universitário de Física Teórica I da UERJ explicando movimento, Usain Bolt, derivação passo a passo, aceleração e movimento em duas dimensões, com pausas naturais de raciocínio:",
}).catch((err) => {
  console.error("Erro:", err);
  process.exitCode = 1;
});
