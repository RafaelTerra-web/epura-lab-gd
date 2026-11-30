import { runEpisodeTtsBuild } from "./lib/tts-episode-builder.mjs";

runEpisodeTtsBuild({
  tsFilePath: "src/lib/physics-video-episodes.ts",
  exportName: "PHYSICS_VIDEO_EPISODES",
  idField: "id",
  outSubdir: "physics",
  audioBaseUrl: "/audio/physics",
  bannerTitle: "Física Teórica 1 · Aulas 1–3 + Especial P1 (9 Episódios)",
}).catch((err) => {
  console.error("Erro:", err);
  process.exitCode = 1;
});
