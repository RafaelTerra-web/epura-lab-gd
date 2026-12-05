import type { GDPoint, NotationMode } from "./gd-math";
import type { TtsModelTier } from "./voice";
import { mergeP1Attempts, normalizeP1Attempts, type P1Attempt } from "./physics-roadmap";

export type SubjectKey = "gd" | "calc1" | "fis1";

export type VideoPlayerId =
  | "gd_motion"
  | "gd_list"
  | "calc_motion"
  | "calc_list"
  | "fis_motion";

export interface LastVisitInfo {
  subject: SubjectKey;
  section: string;
  label: string;
  updatedAt: string;
}

export interface VideoEpisodeProgress {
  currentTimeSec: number;
  durationSec: number;
  maxReachedSec: number;
  percentWatched: number;
  completed: boolean;
  updatedAt: string;
}

export interface LastWatchedInfo {
  subject: SubjectKey;
  section: string;
  subTab?: string;
  playerId: VideoPlayerId;
  episodeId: string;
  title: string;
  timestampSec: number;
  durationSec: number;
  percentWatched: number;
  updatedAt: string;
}

export interface CompletedCheckpointEntry {
  answeredAt: string;
  correct: boolean;
  xpAwarded: boolean;
}

export interface RecentMistake {
  subject: SubjectKey;
  topicKey: string;
  itemId: string;
  summary: string;
  at: string;
}

export interface UserProgress {
  schemaVersion?: number;
  xp: number;
  streak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  completedLessons: string[];
  watchedEpisodes: string[];
  gdListWatchedEpisodes: string[];
  gdEpuraChecklist: Record<string, boolean>;
  uerjChecklist: Record<string, boolean>;
  calcCompletedLessons: string[];
  calcWatchedEpisodes: string[];
  calcChecklist: Record<string, boolean>;
  fisCompletedLessons: string[];
  fisWatchedEpisodes: string[];
  fisChecklist: Record<string, boolean>;
  fisExamChecklist: Record<string, boolean>;
  fisP1Attempts?: Record<string, P1Attempt>;
  lastVisit?: LastVisitInfo;
  lastWatched?: LastWatchedInfo;
  videoProgress: Record<string, VideoEpisodeProgress>;
  completedCheckpoints: Record<string, CompletedCheckpointEntry>;
  rewardedItems: Record<string, boolean>;
  recentMistakes: RecentMistake[];
  topicStats: Record<
    string,
    {
      attempts: number;
      correct: number;
    }
  >;
  savedSnapshots: Array<{
    id: string;
    name: string;
    createdAt: string;
    points: GDPoint[];
  }>;
  preferences: {
    notation: NotationMode;
    showXYZ: boolean;
    theme: "atelier" | "blueprint";
    /** true once the student picked a theme manually (default is dark/blueprint) */
    themeUserSet?: boolean;
    voiceRate: number;
    ttsModelTier: TtsModelTier;
    soundEffects: boolean;
    videoPlaybackRate: number;
    showCaptions: boolean;
    videoVolume: number;
    videoMuted: boolean;
    autoAdvanceNext: boolean;
    checkpointsEnabled: boolean;
    professorAutoVoice: boolean;
    dismissedIntroTip?: boolean;
  };
  updatedAt: string;
}

const LEGACY_STORAGE_KEY = "epuralab_uerj_progress_v1";

function getStorageKey(userId?: string | null): string {
  return userId ? `exataslab_progress_${userId}` : LEGACY_STORAGE_KEY;
}

export function getCopilotStorageKey(userId?: string | null): string {
  return userId ? `exataslab_copilot_${userId}` : "exataslab_copilot_guest";
}

export const DEFAULT_PROGRESS: UserProgress = {
  schemaVersion: 2,
  xp: 0,
  streak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  completedLessons: [],
  watchedEpisodes: [],
  gdListWatchedEpisodes: [],
  gdEpuraChecklist: {},
  uerjChecklist: {},
  calcCompletedLessons: [],
  calcWatchedEpisodes: [],
  calcChecklist: {},
  fisCompletedLessons: [],
  fisWatchedEpisodes: [],
  fisChecklist: {},
  fisExamChecklist: {},
  fisP1Attempts: {},
  videoProgress: {},
  completedCheckpoints: {},
  rewardedItems: {},
  recentMistakes: [],
  topicStats: {
    diedros: { attempts: 0, correct: 0 },
    desenhar_epura: { attempts: 0, correct: 0 },
    ler_epura: { attempts: 0, correct: 0 },
    bissetores_planos: { attempts: 0, correct: 0 },
    ordem_xyz: { attempts: 0, correct: 0 },
    gd_lista_epura: { attempts: 0, correct: 0 },
    precalc_sets: { attempts: 0, correct: 0 },
    precalc_func: { attempts: 0, correct: 0 },
    calc_limits: { attempts: 0, correct: 0 },
    calc_derivatives: { attempts: 0, correct: 0 },
    calc_integrals: { attempts: 0, correct: 0 },
    fis_cinematica: { attempts: 0, correct: 0 },
    fis_derivadas: { attempts: 0, correct: 0 },
    fis_aceleracao: { attempts: 0, correct: 0 },
    fis_vetores2d: { attempts: 0, correct: 0 },
    fis_p1_simulado: { attempts: 0, correct: 0 },
  },
  savedSnapshots: [],
  preferences: {
    notation: "uerj",
    showXYZ: true,
    theme: "blueprint",
    voiceRate: 1.0,
    ttsModelTier: "gemini-3.8-flash-tts",
    soundEffects: true,
    videoPlaybackRate: 1.0,
    showCaptions: true,
    videoVolume: 0.9,
    videoMuted: false,
    autoAdvanceNext: true,
    checkpointsEnabled: true,
    professorAutoVoice: true,
  },
  updatedAt: "",
};

/** Dark ("blueprint") is the default; light only sticks if the student chose it. */
export function withDefaultTheme(p: UserProgress): UserProgress {
  if (p.preferences?.themeUserSet) return p;
  if (p.preferences?.theme === "blueprint") return p;
  return { ...p, preferences: { ...p.preferences, theme: "blueprint" } };
}

/** Strips legacy/sensitive credential fields before persisting to localStorage, DB, or JSON export. */
export function stripSensitiveFields<T extends UserProgress>(p: T): T {
  const rawPrefs = p.preferences as Record<string, unknown> | undefined;
  if (!rawPrefs || !("customGeminiKey" in rawPrefs)) return p;
  const { customGeminiKey: _omitted, ...safePrefs } = rawPrefs;
  void _omitted;
  return {
    ...p,
    preferences: safePrefs as T["preferences"],
  };
}

function normalizeProgress(parsed: Partial<UserProgress>): UserProgress {
  const safeObj = <T extends Record<string, unknown>>(val: unknown): T =>
    val && typeof val === "object" && !Array.isArray(val) ? (val as T) : ({} as T);

  const safeStrArr = (val: unknown): string[] =>
    Array.isArray(val) ? val.filter((v): v is string => typeof v === "string") : [];

  const mergedPrefs = {
    ...DEFAULT_PROGRESS.preferences,
    ...safeObj<Record<string, unknown>>(parsed.preferences),
  } as UserProgress["preferences"] & Record<string, unknown>;
  delete mergedPrefs.customGeminiKey;

  return withDefaultTheme({
    ...DEFAULT_PROGRESS,
    ...parsed,
    schemaVersion: 2,
    xp: typeof parsed.xp === "number" && Number.isFinite(parsed.xp) ? parsed.xp : 0,
    streak: typeof parsed.streak === "number" && Number.isFinite(parsed.streak) ? parsed.streak : 0,
    bestStreak:
      typeof parsed.bestStreak === "number" && Number.isFinite(parsed.bestStreak)
        ? parsed.bestStreak
        : 0,
    totalAnswered:
      typeof parsed.totalAnswered === "number" && Number.isFinite(parsed.totalAnswered)
        ? parsed.totalAnswered
        : 0,
    totalCorrect:
      typeof parsed.totalCorrect === "number" && Number.isFinite(parsed.totalCorrect)
        ? parsed.totalCorrect
        : 0,
    completedLessons: safeStrArr(parsed.completedLessons),
    watchedEpisodes: safeStrArr(parsed.watchedEpisodes),
    gdListWatchedEpisodes: safeStrArr(parsed.gdListWatchedEpisodes),
    gdEpuraChecklist: safeObj<Record<string, boolean>>(parsed.gdEpuraChecklist),
    uerjChecklist: safeObj<Record<string, boolean>>(parsed.uerjChecklist),
    calcCompletedLessons: safeStrArr(parsed.calcCompletedLessons),
    calcWatchedEpisodes: safeStrArr(parsed.calcWatchedEpisodes),
    calcChecklist: safeObj<Record<string, boolean>>(parsed.calcChecklist),
    fisCompletedLessons: safeStrArr(parsed.fisCompletedLessons),
    fisWatchedEpisodes: safeStrArr(parsed.fisWatchedEpisodes),
    fisChecklist: safeObj<Record<string, boolean>>(parsed.fisChecklist),
    fisExamChecklist: safeObj<Record<string, boolean>>(parsed.fisExamChecklist),
    fisP1Attempts: normalizeP1Attempts(parsed.fisP1Attempts),
    videoProgress: safeObj<Record<string, VideoEpisodeProgress>>(parsed.videoProgress),
    completedCheckpoints: safeObj<Record<string, CompletedCheckpointEntry>>(
      parsed.completedCheckpoints
    ),
    rewardedItems: safeObj<Record<string, boolean>>(parsed.rewardedItems),
    recentMistakes: Array.isArray(parsed.recentMistakes)
      ? parsed.recentMistakes.slice(0, 8)
      : [],
    savedSnapshots: Array.isArray(parsed.savedSnapshots)
      ? parsed.savedSnapshots.slice(0, 15)
      : [],
    lastVisit:
      parsed.lastVisit && typeof parsed.lastVisit === "object"
        ? parsed.lastVisit
        : undefined,
    lastWatched:
      parsed.lastWatched && typeof parsed.lastWatched === "object"
        ? parsed.lastWatched
        : undefined,
    topicStats: {
      ...DEFAULT_PROGRESS.topicStats,
      ...safeObj<UserProgress["topicStats"]>(parsed.topicStats),
    },
    preferences: mergedPrefs,
    updatedAt: typeof parsed.updatedAt === "string" && Number.isFinite(Date.parse(parsed.updatedAt))
      ? new Date(parsed.updatedAt).toISOString()
      : "",
  });
}

export function loadProgress(userId?: string | null): UserProgress {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const key = getStorageKey(userId);
    // Strict user isolation: authenticated users NEVER inherit LEGACY_STORAGE_KEY guest data
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const hadLegacyKey = Boolean(
      parsed?.preferences &&
        typeof parsed.preferences === "object" &&
        "customGeminiKey" in parsed.preferences
    );
    const normalized = normalizeProgress(parsed);
    if (hadLegacyKey) {
      try {
        window.localStorage.setItem(key, JSON.stringify(normalized));
      } catch {
        // ignore quota errors
      }
    }
    return normalized;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(next: UserProgress, userId?: string | null): void {
  if (typeof window === "undefined") return;
  const payload = stripSensitiveFields(next);
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function clearUserLocalData(userId?: string | null, keepProgress = false): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    if (!keepProgress) window.localStorage.removeItem(getStorageKey(userId));
    window.localStorage.removeItem(getCopilotStorageKey(userId));
  } catch {
    // ignore
  }
}

function unionStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

function unionBoolMap(
  a: Record<string, boolean>,
  b: Record<string, boolean>
): Record<string, boolean> {
  const out: Record<string, boolean> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = Boolean(out[k] || v);
  }
  return out;
}

function pickNewer<T extends { updatedAt?: string }>(
  a?: T,
  b?: T
): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return (b.updatedAt ?? "") >= (a.updatedAt ?? "") ? b : a;
}

function mergeRecentMistakes(
  a: RecentMistake[],
  b: RecentMistake[]
): RecentMistake[] {
  const seen = new Set<string>();
  const combined: RecentMistake[] = [];
  for (const item of [...a, ...b]) {
    if (!item || typeof item.itemId !== "string") continue;
    const k = `${item.itemId}|${item.at ?? ""}`;
    if (seen.has(k)) continue;
    seen.add(k);
    combined.push(item);
  }
  combined.sort((x, y) => (y.at ?? "").localeCompare(x.at ?? ""));
  return combined.slice(0, 8);
}

function mergeSavedSnapshots(
  a: UserProgress["savedSnapshots"],
  b: UserProgress["savedSnapshots"]
): UserProgress["savedSnapshots"] {
  const map = new Map<string, UserProgress["savedSnapshots"][number]>();
  for (const snap of [...a, ...b]) {
    if (!snap || typeof snap.id !== "string") continue;
    if (!map.has(snap.id)) map.set(snap.id, snap);
  }
  return Array.from(map.values())
    .sort((x, y) => (y.createdAt ?? "").localeCompare(x.createdAt ?? ""))
    .slice(0, 15);
}

/**
 * Union-merges local and server progress so neither device loses watched episodes,
 * checklists, timestamps, completed checkpoints, or XP.
 */
export function mergeUserProgress(
  localRaw: UserProgress,
  remoteRaw: Partial<UserProgress>
): UserProgress {
  const local = normalizeProgress(localRaw);
  const remote = normalizeProgress(remoteRaw);

  const videoProgress: Record<string, VideoEpisodeProgress> = { ...local.videoProgress };
  for (const [epId, rProg] of Object.entries(remote.videoProgress)) {
    const lProg = videoProgress[epId];
    if (!lProg) {
      videoProgress[epId] = rProg;
    } else {
      const newer = (rProg.updatedAt ?? "") >= (lProg.updatedAt ?? "") ? rProg : lProg;
      const maxReachedSec = Math.max(lProg.maxReachedSec || 0, rProg.maxReachedSec || 0);
      const durationSec = Math.max(lProg.durationSec || 0, rProg.durationSec || 0, 1);
      videoProgress[epId] = {
        ...newer,
        durationSec,
        maxReachedSec,
        percentWatched: Math.min(
          100,
          Math.max(
            lProg.percentWatched || 0,
            rProg.percentWatched || 0,
            Math.round((maxReachedSec / durationSec) * 100)
          )
        ),
        completed: Boolean(lProg.completed || rProg.completed),
      };
    }
  }

  const completedCheckpoints: Record<string, CompletedCheckpointEntry> = {
    ...local.completedCheckpoints,
  };
  for (const [cpId, rCp] of Object.entries(remote.completedCheckpoints)) {
    const lCp = completedCheckpoints[cpId];
    if (!lCp) {
      completedCheckpoints[cpId] = rCp;
    } else {
      completedCheckpoints[cpId] = {
        answeredAt: (rCp.answeredAt ?? "") >= (lCp.answeredAt ?? "") ? rCp.answeredAt : lCp.answeredAt,
        correct: Boolean(lCp.correct || rCp.correct),
        xpAwarded: Boolean((lCp.correct && lCp.xpAwarded) || (rCp.correct && rCp.xpAwarded)),
      };
    }
  }

  const topicStats: UserProgress["topicStats"] = { ...local.topicStats };
  for (const [k, rStat] of Object.entries(remote.topicStats)) {
    const lStat = topicStats[k];
    if (!lStat) {
      topicStats[k] = rStat;
    } else {
      topicStats[k] = {
        attempts: Math.max(lStat.attempts, rStat.attempts),
        correct: Math.max(lStat.correct, rStat.correct),
      };
    }
  }

  const remoteIsNewer = (remote.updatedAt ?? "") >= (local.updatedAt ?? "");
  const mergedPrefs = remoteIsNewer
    ? { ...local.preferences, ...remote.preferences }
    : { ...remote.preferences, ...local.preferences };

  return withDefaultTheme({
    ...DEFAULT_PROGRESS,
    xp: Math.max(local.xp, remote.xp),
    streak: remoteIsNewer ? remote.streak : local.streak,
    bestStreak: Math.max(local.bestStreak, remote.bestStreak),
    totalAnswered: Math.max(local.totalAnswered, remote.totalAnswered),
    totalCorrect: Math.max(local.totalCorrect, remote.totalCorrect),
    completedLessons: unionStrings(local.completedLessons, remote.completedLessons),
    watchedEpisodes: unionStrings(local.watchedEpisodes, remote.watchedEpisodes),
    gdListWatchedEpisodes: unionStrings(
      local.gdListWatchedEpisodes,
      remote.gdListWatchedEpisodes
    ),
    gdEpuraChecklist: unionBoolMap(local.gdEpuraChecklist, remote.gdEpuraChecklist),
    uerjChecklist: unionBoolMap(local.uerjChecklist, remote.uerjChecklist),
    calcCompletedLessons: unionStrings(
      local.calcCompletedLessons,
      remote.calcCompletedLessons
    ),
    calcWatchedEpisodes: unionStrings(
      local.calcWatchedEpisodes,
      remote.calcWatchedEpisodes
    ),
    calcChecklist: unionBoolMap(local.calcChecklist, remote.calcChecklist),
    fisCompletedLessons: unionStrings(
      local.fisCompletedLessons,
      remote.fisCompletedLessons
    ),
    fisWatchedEpisodes: unionStrings(
      local.fisWatchedEpisodes,
      remote.fisWatchedEpisodes
    ),
    fisChecklist: unionBoolMap(local.fisChecklist, remote.fisChecklist),
    fisExamChecklist: unionBoolMap(local.fisExamChecklist, remote.fisExamChecklist),
    fisP1Attempts: mergeP1Attempts(local.fisP1Attempts ?? {}, remote.fisP1Attempts ?? {}),
    videoProgress,
    completedCheckpoints,
    rewardedItems: unionBoolMap(local.rewardedItems, remote.rewardedItems),
    recentMistakes: mergeRecentMistakes(local.recentMistakes, remote.recentMistakes),
    lastVisit: pickNewer(local.lastVisit, remote.lastVisit),
    lastWatched: pickNewer(local.lastWatched, remote.lastWatched),
    topicStats,
    savedSnapshots: mergeSavedSnapshots(local.savedSnapshots, remote.savedSnapshots),
    preferences: mergedPrefs,
    updatedAt: remoteIsNewer ? remote.updatedAt : local.updatedAt,
  });
}

export function getMasteryRank(xp: number): {
  title: string;
  level: number;
  nextXp: number;
  percent: number;
} {
  const tiers = [
    { min: 0, max: 100, title: "Calouro de Exatas" },
    { min: 100, max: 250, title: "Explorador UERJ" },
    { min: 250, max: 500, title: "Analista de Funções, Épuras & Vetores" },
    { min: 500, max: 900, title: "Mestre do Cálculo, Física & Espaço" },
    { min: 900, max: 1500, title: "Monitor de Engenharia (UERJ)" },
  ];
  const idx = tiers.findIndex((t) => xp < t.max);
  const level = idx === -1 ? tiers.length : idx + 1;
  const tier = tiers[idx === -1 ? tiers.length - 1 : idx];
  const span = tier.max - tier.min;
  const percent =
    idx === -1 ? 100 : Math.min(100, Math.round(((xp - tier.min) / span) * 100));
  return { title: tier.title, level, nextXp: tier.max, percent };
}
