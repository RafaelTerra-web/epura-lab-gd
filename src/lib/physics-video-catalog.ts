import { PHYSICS_VIDEO_EPISODES } from "./physics-video-episodes";
import { PHYSICS_P1_VIDEO_EPISODES } from "./physics-p1-video-episodes";
import { physicsTimings } from "./physics-video-timings";

const precedence = ["decifrando", "reading", "projections", "rates", "principles"].map((id) => `fis-p1-${id}`);
const rank = (id: string) => precedence.includes(id) ? precedence.indexOf(id) : precedence.length;
const practicePack = PHYSICS_P1_VIDEO_EPISODES.filter(({ id }) => id in physicsTimings)
  .sort((a, b) => rank(a.id) - rank(b.id)).map((episode) => {
  const timing = physicsTimings[episode.id];
  return {
    ...episode,
    durationHint: `${Math.floor(timing.duration / 60)}:${Math.floor(timing.duration % 60).toString().padStart(2, "0")}`,
    scenes: episode.scenes.map((scene) => ({
      ...scene,
      ...timing.scenes.find((entry) => entry.id === scene.id),
    })),
  };
});

export const PHYSICS_VIDEO_CATALOG = [...practicePack, ...PHYSICS_VIDEO_EPISODES];
