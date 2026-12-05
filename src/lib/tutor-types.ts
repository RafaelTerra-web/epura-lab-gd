import type { SubjectKey, VideoPlayerId } from "./storage";
import type { TutorDirectorCommand } from "./director";
import type { CalcLabState } from "./calc-math";
import type { PhysicsLabState } from "./physics-math";

export interface TutorSceneSummary {
  id: string;
  startSec: number;
  endSec: number;
  label: string;
}

export interface ActiveVideoContext {
  playerId: VideoPlayerId;
  episodeId: string;
  episodeTitle: string;
  currentTimeSec: number;
  durationSec: number;
  isPlaying: boolean;
  activeSceneId: string;
  activeSceneLabel: string;
  sceneIndex: number;
  episodeScenes: TutorSceneSummary[];
  pausedCheckpointId?: string;
}

export interface ActiveExerciseContext {
  source:
    | "gd_practice"
    | "gd_uerj_sheet"
    | "gd_epura_list"
    | "calc_practice"
    | "fis_practice"
    | "fis_p1"
    | "fis_exam_list";
  itemId: string;
  topicKey: string;
  prompt: string;
  hint?: string;
  status: "unanswered" | "correct" | "incorrect" | "viewing_solution";
  studentAttempt?: string;
  diagnosticFeedback?: string;
  expectedSolution?: string;
  exam?: boolean;
}

export interface TutorContextPacket {
  subject: SubjectKey;
  section: string;
  subTab?: string;
  notation?: "uerj" | "iso";
  video?: ActiveVideoContext;
  lab?: {
    gd?: {
      activePresetId: string | null;
      points: Array<{ label: string; x: number; y: number; z: number }>;
      hasLine: boolean;
      foldAngle: number;
      showBisectors: boolean;
      showXYZ: boolean;
      showLateralPlane?: boolean;
    };
    calc1?: CalcLabState;
    fis1?: PhysicsLabState;
  };
  exercise?: ActiveExerciseContext;
  fisRoadmap?: { node?: string; mastered: string[]; next?: string };
  reading?: {
    chapterId: string;
    title?: string;
  };
  studentProfile?: {
    xp: number;
    streak: number;
    weakTopics: Array<{ topicKey: string; correct: number; attempts: number }>;
    recentMistakes?: Array<{ topicKey: string; itemId: string; summary: string }>;
  };
}

export type TutorAction =
  | {
      type: "jump_video_time";
      playerId: VideoPlayerId;
      episodeId: string;
      timeSec: number;
      label: string;
    }
  | {
      type: "open_gd_lab";
      label: string;
      command: TutorDirectorCommand;
    }
  | {
      type: "open_calc_lab";
      label: string;
      presetId?: string;
      state?: Partial<CalcLabState>;
    }
  | {
      type: "open_physics_lab";
      label: string;
      state: Partial<PhysicsLabState>;
    };

export interface TutorChatMessage {
  id: string;
  role: "user" | "tutor";
  professor: "monge" | "epura";
  text: string;
  createdAt: string;
  contextBadge?: string;
  director?: TutorDirectorCommand;
  actions?: TutorAction[];
  source?: string;
  failedQuestion?: string;
  streaming?: boolean;
}

export interface VideoSeekCommand {
  playerId: VideoPlayerId;
  episodeId: string;
  timeSec: number;
  autoPlay?: boolean;
  seq: number;
}
