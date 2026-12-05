import data from "../../public/audio/physics/timings.json" with { type: "json" };
import type { PhysicsTimingsMap } from "./physics-video-episodes";

export const physicsTimings: PhysicsTimingsMap = data;
export const PHYSICS_VIDEO_IDS = Object.keys(physicsTimings);
export function physicsSceneStart(episode: string, scene: string) {
  return physicsTimings[episode]?.scenes.find((entry) => entry.id === scene)?.startSec;
}
