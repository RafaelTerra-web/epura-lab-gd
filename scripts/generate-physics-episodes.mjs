import { runEpisodeTtsBuild } from "./lib/tts-episode-builder.mjs";

const p1 = process.argv.includes("--p1");

runEpisodeTtsBuild({
  tsFilePath: p1 ? "src/lib/physics-p1-video-episodes.ts" : "src/lib/physics-video-episodes.ts",
  exportName: p1 ? "PHYSICS_P1_VIDEO_EPISODES" : "PHYSICS_VIDEO_EPISODES",
  idField: "id",
  outSubdir: "physics",
  audioBaseUrl: "/audio/physics",
  bannerTitle: p1 ? "Física do Zero à Prova" : "Física Teórica 1 · Aulas 1–3 + Especial P1",
  useSegmentCache: p1,
}).catch((err) => {
  console.error("Erro:", err);
  process.exitCode = 1;
});
