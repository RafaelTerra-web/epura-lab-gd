"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  GDPoint,
  GDSegment,
  POINT_COLORS,
  SCENE_PRESETS,
  ScenePreset,
} from "@/lib/gd-math";
import { LabSpotlight, TutorDirectorCommand } from "@/lib/director";
import { readSharedScene } from "@/lib/scene-link";
import {
  clearUserLocalData,
  DEFAULT_PROGRESS,
  getMasteryRank,
  loadProgress,
  mergeUserProgress,
  saveProgress,
  stripSensitiveFields,
  SubjectKey,
  UserProgress,
  VideoPlayerId,
} from "@/lib/storage";
import { useProfessorVoice } from "@/lib/voice";
import { audioCoordinator } from "@/lib/audio-coordinator";
import { professorSpeechQueue } from "@/lib/professor-speech-queue";
import type { AuthUser } from "@/lib/auth";
import { CALC_PRESETS, CalcLabState, DEFAULT_CALC_LAB_STATE } from "@/lib/calc-math";
import {
  DEFAULT_PHYSICS_LAB_STATE,
  PhysicsLabState,
} from "@/lib/physics-math";
import { PHYSICS_VIDEO_IDS, physicsSceneStart } from "@/lib/physics-video-timings";
import { evaluateRoadmap, mergeP1Attempts, P1_INTRO_EPISODE, p1AttemptKey, recommendPhysicsNode, ROADMAP_NODE_BY_ID, type P1Attempt } from "@/lib/physics-roadmap";
import { PhysicsGlossary } from "./physics/PhysicsGlossary";
import type {
  ActiveExerciseContext,
  ActiveVideoContext,
  TutorAction,
  TutorContextPacket,
  VideoSeekCommand,
} from "@/lib/tutor-types";
import type { SharedPlayerPrefsProps } from "@/components/video/useUnifiedVideoEngine";
import type { PracticeTab } from "./PracticeArena";
import type { LessonSubTab } from "./LessonsView";
import { sfx } from "@/lib/sfx";
import { ProfessorAvatar } from "./ProfessorAvatar";
import { ProfessorCopilot } from "./ProfessorCopilot";
import { SubjectPortal } from "./SubjectPortal";
import { ExatasLabMark } from "./ExatasLabMark";
import { LoginScreen } from "./auth/LoginScreen";
import { type SyncStatus, UserAccountMenu } from "./auth/UserAccountMenu";
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Compass,
  Film,
  FlaskConical,
  GraduationCap,
  LayoutGrid,
  Layers,
  Moon,
  Play,
  Ruler,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";

function ViewLoadingSkeleton({ label = "Carregando módulo..." }: { label?: string }) {
  return (
    <div className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50/80 dark:bg-blueprint-900/80 p-8 sm:p-12 flex flex-col items-center justify-center gap-3 min-h-[320px] animate-pulse">
      <div className="w-10 h-10 rounded-2xl bg-ph/15 dark:bg-sky-500/20" />
      <div className="text-xs font-mono font-bold text-ink-500 dark:text-slate-400">
        {label}
      </div>
    </div>
  );
}

const LabStudio = dynamic(
  () => import("./LabStudio").then((m) => m.LabStudio),
  { ssr: false, loading: () => <ViewLoadingSkeleton label="Carregando Lab 3D ↔ 2D..." /> }
);
const LessonsView = dynamic(
  () => import("./LessonsView").then((m) => m.LessonsView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Aulas de GD..." /> }
);
const GdEpuraListView = dynamic(
  () => import("./GdEpuraListView").then((m) => m.GdEpuraListView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Lista de Épura..." /> }
);
const PracticeArena = dynamic(
  () => import("./PracticeArena").then((m) => m.PracticeArena),
  { ssr: false, loading: () => <ViewLoadingSkeleton label="Carregando Arena de Prática..." /> }
);
const DrawingKitView = dynamic(
  () => import("./DrawingKitView").then((m) => m.DrawingKitView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Kit de Desenho..." /> }
);
const TutorDrawer = dynamic(
  () => import("./TutorDrawer").then((m) => m.TutorDrawer),
  { ssr: false }
);
const WhitelistManagerModal = dynamic(
  () => import("./auth/WhitelistManagerModal").then((m) => m.WhitelistManagerModal),
  { ssr: false }
);
const CalcLabStudio = dynamic(
  () => import("./calc/CalcLabStudio").then((m) => m.CalcLabStudio),
  { loading: () => <ViewLoadingSkeleton label="Carregando Lab de Funções..." /> }
);
const CalcListVideoPlayer = dynamic(
  () => import("./calc/CalcListVideoPlayer").then((m) => m.CalcListVideoPlayer),
  { loading: () => <ViewLoadingSkeleton label="Carregando Lista 1 de Cálculo..." /> }
);
const CalcLessonsView = dynamic(
  () => import("./calc/CalcLessonsView").then((m) => m.CalcLessonsView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Aulas de Cálculo..." /> }
);
const CalcPracticeArena = dynamic(
  () => import("./calc/CalcPracticeArena").then((m) => m.CalcPracticeArena),
  { loading: () => <ViewLoadingSkeleton label="Carregando Prática de Cálculo..." /> }
);
const CalcSyllabusView = dynamic(
  () => import("./calc/CalcSyllabusView").then((m) => m.CalcSyllabusView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Ementa de Cálculo..." /> }
);
const PhysicsMotionVideoPlayer = dynamic(
  () => import("./physics/PhysicsMotionVideoPlayer").then((m) => m.PhysicsMotionVideoPlayer),
  { loading: () => <ViewLoadingSkeleton label="Carregando Aulas de Física..." /> }
);
const PhysicsExamListsView = dynamic(
  () => import("./physics/PhysicsExamListsView").then((m) => m.PhysicsExamListsView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Listas P1 & P2..." /> }
);
const PhysicsLabStudio = dynamic(
  () => import("./physics/PhysicsLabStudio").then((m) => m.PhysicsLabStudio),
  { loading: () => <ViewLoadingSkeleton label="Carregando Lab de Física..." /> }
);
const PhysicsPracticeArena = dynamic(
  () => import("./physics/PhysicsPracticeArena").then((m) => m.PhysicsPracticeArena),
  { loading: () => <ViewLoadingSkeleton label="Carregando Prática de Física..." /> }
);
const PhysicsGuideView = dynamic(
  () => import("./physics/PhysicsGuideView").then((m) => m.PhysicsGuideView),
  { loading: () => <ViewLoadingSkeleton label="Carregando Guia de Física..." /> }
);
const PhysicsRoadmap = dynamic(
  () => import("./physics/PhysicsRoadmap").then((m) => m.PhysicsRoadmap),
  { loading: () => <ViewLoadingSkeleton label="Carregando a trilha de Física..." /> }
);

type SubjectId = "hub" | "gd" | "calc1" | "fis1";
type SectionId = "lab" | "epura_list" | "lessons" | "practice" | "kit";
type CalcSectionId = "list" | "lab" | "lessons" | "practice" | "syllabus";
type FisSectionId = "roadmap" | "videos" | "exam_lists" | "lab" | "practice" | "guide";

const GD_SECTIONS: SectionId[] = ["lab", "epura_list", "lessons", "practice", "kit"];
const CALC_SECTIONS: CalcSectionId[] = ["list", "lab", "lessons", "practice", "syllabus"];
const FIS_SECTIONS: FisSectionId[] = ["roadmap", "videos", "exam_lists", "lab", "practice", "guide"];

const SECTION_LABELS: Record<SubjectKey, Record<string, string>> = {
  gd: {
    lab: "Lab 3D ↔ 2D",
    epura_list: "Lista de Épura (12 Pontos · Blocos 1–3)",
    lessons: "Aulas Motion (Geometria Descritiva)",
    practice: "Praticar & Folha UERJ",
    kit: "Kit de Desenho Técnico",
  },
  calc1: {
    list: "Lista 1 Resolvida (Stewart Q01–Q18)",
    lab: "Lab de Funções (Gráficos & Limites)",
    lessons: "Aulas de Teoria & Apostila",
    practice: "Praticar Cálculo 1",
    syllabus: "Ementa & Critérios de Nota",
  },
  fis1: {
    roadmap: "Do zero à prova",
    videos: "Videoaulas de Física",
    exam_lists: "Listas P1 & P2 Resolvidas (33 Questões)",
    lab: "Lab Interativo (Bolt, Derivada & 2D)",
    practice: "Arena de Prática & Simulado P1",
    guide: "Guia de Bolso & Triângulo de Pascal",
  },
};

function playerMetaRoute(playerId: VideoPlayerId): {
  subject: SubjectKey;
  section: string;
  subTab?: string;
} {
  switch (playerId) {
    case "gd_motion":
      return { subject: "gd", section: "lessons", subTab: "video" };
    case "gd_list":
      return { subject: "gd", section: "epura_list" };
    case "calc_motion":
      return { subject: "calc1", section: "lessons", subTab: "videos" };
    case "calc_list":
      return { subject: "calc1", section: "list" };
    case "fis_motion":
      return { subject: "fis1", section: "videos" };
  }
}

export function EpuraLabApp() {
  const [activeSubject, setActiveSubject] = useState<SubjectId>("hub");
  const [section, setSection] = useState<SectionId>("lab");
  const [gdPracticeInitialTab, setGdPracticeInitialTab] =
    useState<PracticeTab>("uerj_sheet");
  const [gdLessonsInitialSubTab, setGdLessonsInitialSubTab] =
    useState<LessonSubTab | undefined>(undefined);
  const [gdMotionInitialEpId, setGdMotionInitialEpId] = useState<string | null>(null);
  const [gdListInitialEpId, setGdListInitialEpId] = useState<string | null>(null);

  const [calcSection, setCalcSection] = useState<CalcSectionId>("list");
  const [calcLessonsTab, setCalcLessonsTab] = useState<"videos" | "list" | "guide">("videos");
  const [calcListInitialEpId, setCalcListInitialEpId] = useState<string | null>(null);
  const [calcMotionInitialEpId, setCalcMotionInitialEpId] = useState<string | null>(null);
  const [calcLabState, setCalcLabState] = useState<CalcLabState>(DEFAULT_CALC_LAB_STATE);

  const [fisSection, setFisSection] = useState<FisSectionId>("roadmap");
  const [fisRoadmapNode, setFisRoadmapNode] = useState<string | null>(null);
  const [fisGlossaryOpen, setFisGlossaryOpen] = useState(false);
  const fisRoadmapScroll = useRef(0);
  const [fisLabState, setFisLabState] = useState<PhysicsLabState>(
    DEFAULT_PHYSICS_LAB_STATE
  );
  const [fisInitialEpisodeId, setFisInitialEpisodeId] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [dbProvider, setDbProvider] = useState<string>("sqlite");
  const [whitelistModalOpen, setWhitelistModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);

  const [activePresetId, setActivePresetId] = useState<string | null>("uerj-ex1");
  const [points, setPoints] = useState<GDPoint[]>(SCENE_PRESETS[0].points);
  const [segments, setSegments] = useState<GDSegment[]>(SCENE_PRESETS[0].segments);
  const [foldAngle, setFoldAngle] = useState<number>(0);
  const [showBisectors, setShowBisectors] = useState<boolean>(false);
  const [showLateralPlane, setShowLateralPlane] = useState<boolean>(false);
  const [mobileSubjectMenuOpen, setMobileSubjectMenuOpen] = useState<boolean>(false);
  const mobileSubjectMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileSubjectMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (
        mobileSubjectMenuRef.current &&
        !mobileSubjectMenuRef.current.contains(e.target as Node)
      ) {
        setMobileSubjectMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSubjectMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileSubjectMenuOpen]);

  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [spotlight, setSpotlight] = useState<LabSpotlight | null>(null);
  const [cameraCommand, setCameraCommand] = useState<{
    preset: "iso" | "profile" | "front" | "top";
    seq: number;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"profile" | "settings">("settings");

  // Live pedagogical context reported by active video, exercise, or reading chapter
  const [activeVideoContext, setActiveVideoContext] =
    useState<ActiveVideoContext | null>(null);
  const [activeExerciseContext, setActiveExerciseContext] =
    useState<ActiveExerciseContext | null>(null);
  const [activeReadingContext, setActiveReadingContext] = useState<{
    chapterId: string;
    title?: string;
  } | null>(null);
  const [videoSeekCommand, setVideoSeekCommand] =
    useState<VideoSeekCommand | null>(null);

  const [loadedProgressUser, setLoadedProgressUser] = useState<string | null>(null);
  const progressOwnerRef = useRef<string | null>(null);
  const progressLoadRef = useRef<AbortController | null>(null);
  const progressRevision = useRef<{ owner: string; value: string | null } | null>(null);
  const progressWrite = useRef<Promise<boolean> | null>(null);
  const [syncGeneration, setSyncGeneration] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const latestProgressRef = useRef(progress);
  latestProgressRef.current = progress;
  const mountedSubjectRef = useRef(false);

  const voice = useProfessorVoice();
  const voiceStopRef = useRef(voice.stop);
  voiceStopRef.current = voice.stop;

  // Bind global browser audio unlock on first gesture + online/offline sync status
  useEffect(() => {
    audioCoordinator.bindAutoUnlock();
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
    }
    const onOffline = () => setSyncStatus("offline");
    const onOnline = () => {
      setSyncStatus("syncing");
      setSyncGeneration((g) => g + 1);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Reset context before the new view reports its own context in passive effects.
  useLayoutEffect(() => {
    if (!mountedSubjectRef.current) {
      mountedSubjectRef.current = true;
      return;
    }
    audioCoordinator.stopAll("subject_change");
    setActiveVideoContext(null);
    setActiveExerciseContext(null);
    setActiveReadingContext(null);
  }, [activeSubject]);

  // Clear stale context & stop loose TTS on section change
  useLayoutEffect(() => {
    voiceStopRef.current();
    setActiveVideoContext(null);
    setActiveExerciseContext(null);
    setActiveReadingContext(null);
  }, [section, calcSection, fisSection]);

  // Hydrate user progress, URL deep-linking, and shared GD hash scene
  useEffect(() => {
    const openSharedScene = () => {
      const scene = readSharedScene(window.location.hash);
      if (!scene) return;
      setActiveSubject("gd");
      setSection("lab");
      setActivePresetId(null);
      setPoints(scene.points);
      setSegments(scene.segments);
      setFoldAngle(scene.foldAngle);
      setShowBisectors(scene.showBisectors);
      setShowLateralPlane(Boolean(scene.showLateralPlane));
      setSpotlight(null);
      setProgress((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          notation: scene.notation,
          showXYZ: scene.showXYZ,
        },
      }));
    };

    const params = new URLSearchParams(window.location.search);
    const subjectParam = params.get("disciplina");
    const tabParam = params.get("aba");

    if (subjectParam === "gd") {
      setActiveSubject("gd");
      if (tabParam && GD_SECTIONS.includes(tabParam as SectionId)) {
        setSection(tabParam as SectionId);
      }
    } else if (subjectParam === "calc1") {
      setActiveSubject("calc1");
      if (tabParam && CALC_SECTIONS.includes(tabParam as CalcSectionId)) {
        setCalcSection(tabParam as CalcSectionId);
      }
    } else if (subjectParam === "fis1") {
      setActiveSubject("fis1");
      if (tabParam && FIS_SECTIONS.includes(tabParam as FisSectionId)) {
        setFisSection(tabParam as FisSectionId);
      }
      const node = params.get("etapa");
      if (node && ROADMAP_NODE_BY_ID.has(node)) setFisRoadmapNode(node);
      const episode = params.get("aula");
      const scene = params.get("capitulo");
      if (tabParam === "videos" && episode && PHYSICS_VIDEO_IDS.includes(episode)) {
        setFisInitialEpisodeId(episode);
        const at = scene ? physicsSceneStart(episode, scene) : undefined;
        if (at !== undefined) setVideoSeekCommand({ playerId: "fis_motion", episodeId: episode, timeSec: at, seq: Date.now() });
      }
    }

    const authParam = params.get("auth");
    if (authParam) {
      params.delete("auth");
      const nextQuery = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + (nextQuery ? `?${nextQuery}` : "") + window.location.hash
      );
    }

    setProgress(loadProgress(null));
    openSharedScene();
    setHydrated(true);

    const sessionRequest = new AbortController();
    const hydrateSession = async () => {
      try {
        const r = await fetch("/api/auth/session", { signal: sessionRequest.signal });
        if (!r.ok) return;
        const data = (await r.json()) as {
          user: AuthUser | null;
          dbConfigured?: boolean;
          dbProvider?: string;
        };
        setDbConfigured(data.dbConfigured !== false);
        if (data.dbProvider) setDbProvider(data.dbProvider);
        if (sessionRequest.signal.aborted || progressOwnerRef.current) return;
        progressOwnerRef.current = data.user?.sub ?? null;
        if (data.user?.sub) setProgress(loadProgress(data.user.sub));
        setAuthUser(data.user ?? null);
      } catch {
        // leave authUser null -> LoginScreen renders safely
      } finally {
        if (!sessionRequest.signal.aborted) setAuthLoading(false);
      }
    };
    void hydrateSession();

    window.addEventListener("hashchange", openSharedScene);
    return () => {
      sessionRequest.abort();
      window.removeEventListener("hashchange", openSharedScene);
    };
  }, []);

  // A failed or stale read must never authorize a write for this account.
  useEffect(() => {
    const account = authUser;
    const sub = account?.sub;
    if (!account || !sub) return;
    const request = new AbortController();
    progressLoadRef.current = request;
    let retry: number | undefined;
    let delay = 2000;

    const hydrateProgress = async () => {
      try {
        const response = await fetch("/api/progress", { signal: request.signal });
        if (!response.ok) throw new Error("Falha ao ler progresso");
        const payload = await response.json() as {
          ok?: boolean;
          storageMode?: string;
          data?: Partial<UserProgress> | null;
          revision?: string | null;
        };
        if (!payload.ok || payload.storageMode === "guest" || payload.data === undefined) {
          throw new Error("Progresso indisponível");
        }
        if (request.signal.aborted || progressOwnerRef.current !== sub) return;
        if (payload.data && typeof payload.data === "object") {
          const remote = payload.data;
          setProgress((local) => mergeUserProgress(local, remote));
        }
        progressRevision.current = { owner: account.id, value: payload.revision ?? null };
        setLoadedProgressUser(sub);
        setSyncStatus("synced");
      } catch {
        if (request.signal.aborted) return;
        setSyncStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
        retry = window.setTimeout(() => void hydrateProgress(), delay);
        delay = Math.min(delay * 2, 30_000);
      }
    };

    void hydrateProgress();
    return () => {
      request.abort();
      window.clearTimeout(retry);
    };
  }, [authUser, syncGeneration]);

  useEffect(() => {
    if (hydrated && !authLoading && progressOwnerRef.current === (authUser?.sub ?? null)) {
      saveProgress(progress, authUser?.sub);
    }
  }, [authLoading, authUser?.sub, hydrated, progress]);

  const persistRemoteProgress = useCallback(async (
    user: AuthUser, snapshot: UserProgress, keepalive = false, signingOut = false
  ) => {
    while (progressWrite.current) {
      if (keepalive) return false;
      if (!await progressWrite.current) return false;
    }
    if ((!signingOut && progressOwnerRef.current !== user.sub) ||
        progressRevision.current?.owner !== user.id) return false;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return false;
    }
    setSyncStatus("syncing");
    const write = (async () => {
      try {
        const response = await fetch("/api/progress", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-progress-account": user.id,
            "x-progress-revision": progressRevision.current?.value ?? "new",
          },
          body: JSON.stringify(stripSensitiveFields(signingOut ? snapshot : latestProgressRef.current)),
          keepalive,
          signal: keepalive ? undefined : AbortSignal.timeout(8000),
        });
        if (response.status === 409 && progressOwnerRef.current === user.sub) {
          setLoadedProgressUser(null);
          setSyncGeneration((previous) => previous + 1);
        }
        if (!response.ok) {
          setSyncStatus("error");
          return false;
        }
        const payload = await response.json() as { syncedAt: string };
        if (progressRevision.current?.owner === user.id) {
          progressRevision.current.value = payload.syncedAt;
        }
        setSyncStatus("synced");
        return true;
      } catch {
        setSyncStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
        return false;
      }
    })();
    progressWrite.current = write;
    const saved = await write;
    if (progressWrite.current === write) progressWrite.current = null;
    return saved;
  }, []);

  // Debounce progress writes and keep all writes gated by the hydrated account.
  useEffect(() => {
    const user = authUser;
    const sub = user?.sub;
    if (!user || !sub || !hydrated || authLoading || loadedProgressUser !== sub) return;
    const flush = (keepalive: boolean) => {
      if (progressOwnerRef.current !== sub) return;
      void persistRemoteProgress(user, latestProgressRef.current, keepalive);
    };
    const timer = window.setTimeout(() => flush(false), 1100);
    const onPageHide = () => flush(true);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [authLoading, authUser, hydrated, loadedProgressUser, persistRemoteProgress, progress]);

  // Sync URL query params (?disciplina=...&aba=...) and persist lastVisit
  useEffect(() => {
    if (!hydrated || authLoading || typeof window === "undefined") return;

    const currentSection =
      activeSubject === "gd"
        ? section
        : activeSubject === "calc1"
          ? calcSection
          : activeSubject === "fis1"
            ? fisSection
            : null;

    const params = new URLSearchParams(window.location.search);
    if (activeSubject === "hub" || !currentSection) {
      params.delete("disciplina");
      params.delete("aba");
    } else {
      params.set("disciplina", activeSubject);
      params.set("aba", currentSection);
    }
    if (activeSubject === "fis1" && fisRoadmapNode) params.set("etapa", fisRoadmapNode);
    else params.delete("etapa");
    if (activeSubject !== "fis1" || fisSection !== "videos") {
      params.delete("aula");
      params.delete("capitulo");
    }
    const nextSearch = params.toString();
    const targetUrl =
      window.location.pathname + (nextSearch ? `?${nextSearch}` : "") + window.location.hash;
    const currentUrl =
      window.location.pathname + window.location.search + window.location.hash;
    if (targetUrl !== currentUrl) {
      window.history.replaceState(null, "", targetUrl);
    }

    if (activeSubject !== "hub" && currentSection) {
      const label = SECTION_LABELS[activeSubject][currentSection] ?? currentSection;
      setProgress((prev) => {
        if (
          prev.lastVisit?.subject === activeSubject &&
          prev.lastVisit?.section === currentSection &&
          prev.lastVisit?.label === label
        ) {
          return prev;
        }
        const next: UserProgress = {
          ...prev,
          lastVisit: {
            subject: activeSubject,
            section: currentSection,
            label,
            updatedAt: new Date().toISOString(),
          },
        };
        return next;
      });
    }
  }, [activeSubject, authLoading, authUser?.sub, calcSection, fisRoadmapNode, fisSection, hydrated, loadedProgressUser, section]);

  // Sync dark class & sound effects preference
  const dark = progress.preferences.theme === "blueprint";
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", dark);
    sfx.setEnabled(progress.preferences.soundEffects !== false);
  }, [dark, hydrated, progress.preferences.soundEffects]);

  // Persist progress changes
  const updateProgress = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        return next === prev ? prev : { ...next, updatedAt: new Date().toISOString() };
      });
    },
    []
  );

  const updatePrefs = useCallback(
    (patch: Partial<UserProgress["preferences"]>) => {
      updateProgress((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...patch,
          ...(patch.theme ? { themeUserSet: true } : {}),
        },
      }));
    },
    [updateProgress]
  );

  const handleLogout = async () => {
    const prevSub = authUser?.sub;
    progressLoadRef.current?.abort();
    progressOwnerRef.current = null;
    setLoadedProgressUser(null);
    audioCoordinator.stopAll("logout");
    professorSpeechQueue.stop();
    voice.stop();
    const snapshot = latestProgressRef.current;
    if (prevSub) saveProgress(snapshot, prevSub);
    const synced = Boolean(authUser && loadedProgressUser === prevSub &&
      await persistRemoteProgress(authUser, snapshot, false, true));
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    clearUserLocalData(prevSub, !synced);
    setWhitelistModalOpen(false);
    setDrawerOpen(false);
    setLiveChatOpen(false);
    setAuthUser(null);
    setActiveSubject("hub");
    setProgress(DEFAULT_PROGRESS);
    setAuthNotice(null);
  };

  const handleAuthenticated = (user: AuthUser) => {
    progressLoadRef.current?.abort();
    progressOwnerRef.current = user.sub;
    setLoadedProgressUser(null);
    setProgress(loadProgress(user.sub));
    setAuthUser(user);
  };

  /* ---- Cálculo 1 Handlers (XP Anti-Duplication via rewardedItems) ---- */
  const handleToggleCalcLesson = (id: string) => {
    updateProgress((prev) => {
      const exists = prev.calcCompletedLessons.includes(id);
      const rewardKey = `calc-lesson:${id}`;
      const shouldAward = !exists && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        calcCompletedLessons: exists
          ? prev.calcCompletedLessons.filter((l) => l !== id)
          : [...prev.calcCompletedLessons, id],
        xp: shouldAward ? prev.xp + 25 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleCalcTopic = (id: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.calcChecklist[id];
      const rewardKey = `calc-topic:${id}`;
      const shouldAward = nextVal && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        calcChecklist: { ...prev.calcChecklist, [id]: nextVal },
        xp: shouldAward ? prev.xp + 10 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleOpenInCalcLab = useCallback((nextState: CalcLabState) => {
    setCalcLabState({ ...nextState });
    setActiveSubject("calc1");
    setCalcSection("lab");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleCalcEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.calcWatchedEpisodes.includes(episodeId)) return prev;
      const rewardKey = `calc-ep:${episodeId}`;
      const shouldAward = !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        calcWatchedEpisodes: [...prev.calcWatchedEpisodes, episodeId],
        xp: shouldAward ? prev.xp + 30 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleCalcWatched = (episodeId: string) => {
    updateProgress((prev) => {
      const exists = prev.calcWatchedEpisodes.includes(episodeId);
      const rewardKey = `calc-ep:${episodeId}`;
      const shouldAward = !exists && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        calcWatchedEpisodes: exists
          ? prev.calcWatchedEpisodes.filter((id) => id !== episodeId)
          : [...prev.calcWatchedEpisodes, episodeId],
        xp: shouldAward ? prev.xp + 30 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  /* ---- Física Teórica 1 Handlers ---- */
  const handleFisEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.fisWatchedEpisodes.includes(episodeId)) return prev;
      const rewardKey = `fis-ep:${episodeId}`;
      const shouldAward = !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        fisWatchedEpisodes: [...prev.fisWatchedEpisodes, episodeId],
        xp: shouldAward ? prev.xp + 30 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleFisTopic = (id: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.fisChecklist[id];
      const rewardKey = `fis-topic:${id}`;
      const shouldAward = nextVal && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        fisChecklist: { ...prev.fisChecklist, [id]: nextVal },
        xp: shouldAward ? prev.xp + 10 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleFisExamQuestion = (qId: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.fisExamChecklist[qId];
      const rewardKey = `fis-exam:${qId}`;
      const shouldAward = nextVal && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        fisExamChecklist: { ...prev.fisExamChecklist, [qId]: nextVal },
        xp: shouldAward ? prev.xp + 20 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleOpenInPhysicsLab = useCallback((nextState: PhysicsLabState) => {
    setFisLabState({ ...nextState });
    setActiveSubject("fis1");
    setFisSection("lab");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleJumpToPhysicsEpisode = (episodeId: string, sceneId?: string) => {
    setFisInitialEpisodeId(episodeId);
    setActiveSubject("fis1");
    setFisSection("videos");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("disciplina", "fis1");
      url.searchParams.set("aba", "videos");
      url.searchParams.set("aula", episodeId);
      if (sceneId) url.searchParams.set("capitulo", sceneId);
      else url.searchParams.delete("capitulo");
      window.history.replaceState(null, "", url);
      const at = sceneId ? physicsSceneStart(episodeId, sceneId) : undefined;
      if (at !== undefined) setVideoSeekCommand({ playerId: "fis_motion", episodeId, timeSec: at, seq: Date.now() });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleP1Attempt = useCallback((attempts: P1Attempt[]) => {
    setProgress((previous) => ({
      ...previous,
      fisP1Attempts: mergeP1Attempts(previous.fisP1Attempts ?? {}, Object.fromEntries(attempts.map((attempt) => [p1AttemptKey(attempt), attempt]))),
    }));
  }, []);

  const openFisGlossaryChapter = (scene: string) => {
    setFisGlossaryOpen(false);
    if (fisSection === "roadmap") fisRoadmapScroll.current = window.scrollY;
    handleJumpToPhysicsEpisode(P1_INTRO_EPISODE, scene);
  };

  const returnToPhysicsRoadmap = () => {
    setFisSection("roadmap");
    window.requestAnimationFrame(() => window.scrollTo({ top: fisRoadmapScroll.current }));
  };

  const handleJumpToCalcQ05 = () => {
    setCalcListInitialEpId("list-q05");
    setActiveSubject("calc1");
    setCalcSection("list");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ---- Geometria Descritiva Handlers ---- */
  const handleLoadPreset = (preset: ScenePreset) => {
    sfx.click();
    setActivePresetId(preset.id);
    setPoints(preset.points.map((p) => ({ ...p })));
    setSegments(preset.segments.map((s) => ({ ...s })));
    setShowBisectors(Boolean(preset.showBisectors));
    setShowLateralPlane(Boolean(preset.showLateralPlane));
    setFoldAngle(0);
    setSpotlight(null);
  };

  const handleExecuteDirector = useCallback(
    (cmd: TutorDirectorCommand) => {
      setActiveSubject("gd");
      setSection("lab");

      if (cmd.presetId) {
        const preset = SCENE_PRESETS.find((p) => p.id === cmd.presetId);
        if (preset) {
          setActivePresetId(preset.id);
          setPoints(preset.points.map((p) => ({ ...p })));
          setSegments(preset.segments.map((s) => ({ ...s })));
          setShowBisectors(Boolean(preset.showBisectors));
          setShowLateralPlane(Boolean(preset.showLateralPlane));
        }
      } else if (cmd.points && cmd.points.length > 0) {
        setActivePresetId(null);
        const nextPts: GDPoint[] = cmd.points.slice(0, 5).map((p, idx) => ({
          id: `dir-${idx}-${p.label || idx}`,
          label: p.label || String.fromCharCode(65 + idx),
          x: Math.max(-5, Math.min(5, Number.isFinite(p.x) ? p.x : 0)),
          y: Math.max(-5, Math.min(5, Number.isFinite(p.y) ? p.y : 0)),
          z: Math.max(-5, Math.min(5, Number.isFinite(p.z) ? p.z : 0)),
          color: POINT_COLORS[idx % POINT_COLORS.length],
        }));
        setPoints(nextPts);
        if (cmd.connectLine && nextPts.length >= 2) {
          setSegments([
            {
              id: "dir-r",
              fromId: nextPts[0].id,
              toId: nextPts[1].id,
              label: "r",
              extendLine: true,
            },
          ]);
        } else {
          setSegments([]);
        }
      }

      if (typeof cmd.showBisectors === "boolean") {
        setShowBisectors(cmd.showBisectors);
      }
      if (typeof cmd.showLateralPlane === "boolean") {
        setShowLateralPlane(cmd.showLateralPlane);
      }
      if (typeof cmd.showXYZ === "boolean") {
        updatePrefs({ showXYZ: cmd.showXYZ });
      }
      if (typeof cmd.foldAngle === "number" && Number.isFinite(cmd.foldAngle)) {
        setFoldAngle(Math.max(0, Math.min(90, cmd.foldAngle)));
      }
      if (cmd.cameraPreset) {
        setCameraCommand((prev) => ({
          preset: cmd.cameraPreset!,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
      if (cmd.spotlight) {
        setSpotlight({ ...cmd.spotlight });
      }
    },
    [updatePrefs]
  );

  const handleOpenInLab = (payload: {
    points: GDPoint[];
    segments: GDSegment[];
    foldAngle: number;
    showBisectors?: boolean;
    showLateralPlane?: boolean;
    showXYZ?: boolean;
    cameraPreset?: "iso" | "profile" | "front" | "top";
    spotlight?: LabSpotlight | null;
  }) => {
    sfx.click();
    setActivePresetId(null);
    setPoints(payload.points.map((p) => ({ ...p })));
    setSegments(payload.segments.map((s) => ({ ...s })));
    setFoldAngle(payload.foldAngle);
    setShowBisectors(Boolean(payload.showBisectors));
    if (typeof payload.showLateralPlane === "boolean") {
      setShowLateralPlane(payload.showLateralPlane);
    }
    setSpotlight(payload.spotlight ? { ...payload.spotlight } : null);
    if (typeof payload.showXYZ === "boolean") {
      updatePrefs({ showXYZ: payload.showXYZ });
    }
    if (payload.cameraPreset) {
      setCameraCommand((prev) => ({
        preset: payload.cameraPreset!,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
    setActiveSubject("gd");
    setSection("lab");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleToggleLesson = (id: string) => {
    updateProgress((prev) => {
      const exists = prev.completedLessons.includes(id);
      const rewardKey = `gd-lesson:${id}`;
      const shouldAward = !exists && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((l) => l !== id)
          : [...prev.completedLessons, id],
        xp: shouldAward ? prev.xp + 25 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleEpisodeWatched = (id: string) => {
    updateProgress((prev) => {
      if (prev.watchedEpisodes.includes(id)) return prev;
      const rewardKey = `gd-ep:${id}`;
      const shouldAward = !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        watchedEpisodes: [...prev.watchedEpisodes, id],
        xp: shouldAward ? prev.xp + 25 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleGdListEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.gdListWatchedEpisodes.includes(episodeId)) return prev;
      const rewardKey = `gd-list-ep:${episodeId}`;
      const shouldAward = !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        gdListWatchedEpisodes: [...prev.gdListWatchedEpisodes, episodeId],
        xp: shouldAward ? prev.xp + 25 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleGdEpuraPoint = (ptId: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.gdEpuraChecklist[ptId];
      const rewardKey = `gd-epura:${ptId}`;
      const shouldAward = nextVal && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        gdEpuraChecklist: { ...prev.gdEpuraChecklist, [ptId]: nextVal },
        xp: shouldAward ? prev.xp + 15 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleToggleUerjItem = (key: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.uerjChecklist[key];
      const rewardKey = `gd-uerj:${key}`;
      const shouldAward = nextVal && !prev.rewardedItems[rewardKey];
      return {
        ...prev,
        uerjChecklist: { ...prev.uerjChecklist, [key]: nextVal },
        xp: shouldAward ? prev.xp + 15 : prev.xp,
        rewardedItems: shouldAward
          ? { ...prev.rewardedItems, [rewardKey]: true }
          : prev.rewardedItems,
      };
    });
  };

  const handleRecordAnswer = (
    topicKey: string,
    correct: boolean,
    xpEarned: number
  ) => {
    updateProgress((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      const prevStat = prev.topicStats[topicKey] || { attempts: 0, correct: 0 };
      const subj: SubjectKey = activeSubject === "hub" ? "gd" : activeSubject;
      const nextMistakes = !correct
        ? [
            {
              subject: subj,
              topicKey,
              itemId: activeExerciseContext?.itemId ?? topicKey,
              summary: (activeExerciseContext?.prompt ?? topicKey).slice(0, 120),
              at: new Date().toISOString(),
            },
            ...(prev.recentMistakes ?? []),
          ].slice(0, 8)
        : prev.recentMistakes;
      return {
        ...prev,
        xp: prev.xp + xpEarned,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (correct ? 1 : 0),
        recentMistakes: nextMistakes,
        topicStats: {
          ...prev.topicStats,
          [topicKey]: {
            attempts: prevStat.attempts + 1,
            correct: prevStat.correct + (correct ? 1 : 0),
          },
        },
      };
    });
  };

  // Checkpoint answers: deduplicated XP + preserves practice streak!
  const handleCheckpointXp = useCallback(
    (xpEarned: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => {
      updateProgress((prev) => {
        const alreadyRewarded = Boolean(
          checkpointId && prev.completedCheckpoints[checkpointId]?.correct &&
            prev.completedCheckpoints[checkpointId]?.xpAwarded
        );
        const awarded = alreadyRewarded || !isCorrect ? 0 : Math.max(0, xpEarned);
        const prevStat = prev.topicStats[topicKey] || { attempts: 0, correct: 0 };
        return {
          ...prev,
          xp: prev.xp + awarded,
          totalAnswered: prev.totalAnswered + 1,
          totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
          completedCheckpoints: checkpointId
            ? {
                ...prev.completedCheckpoints,
                [checkpointId]: {
                  answeredAt: new Date().toISOString(),
                  correct: Boolean(
                    isCorrect || prev.completedCheckpoints[checkpointId]?.correct
                  ),
                  xpAwarded: alreadyRewarded || awarded > 0,
                },
              }
            : prev.completedCheckpoints,
          topicStats: {
            ...prev.topicStats,
            [topicKey]: {
              attempts: prevStat.attempts + 1,
              correct: prevStat.correct + (isCorrect ? 1 : 0),
            },
          },
        };
      });
    },
    [updateProgress]
  );

  const handleVideoProgressSave = useCallback(
    (
      playerId: VideoPlayerId,
      episodeId: string,
      episodeTitle: string,
      currentTimeSec: number,
      durationSec: number,
      completed = false
    ) => {
      const safeDuration = Math.max(1, Number.isFinite(durationSec) ? durationSec : 1);
      const safeTime = Math.max(0, Math.min(safeDuration, currentTimeSec));
      const route = playerMetaRoute(playerId);
      const now = new Date().toISOString();

      updateProgress((prev) => {
        const existing = prev.videoProgress[episodeId];
        const maxReachedSec = Math.max(existing?.maxReachedSec ?? 0, safeTime);
        const percentWatched = Math.min(
          100,
          Math.max(
            existing?.percentWatched ?? 0,
            Math.round((maxReachedSec / safeDuration) * 100)
          )
        );
        const isCompleted = Boolean(completed || existing?.completed || percentWatched >= 92);

        return {
          ...prev,
          videoProgress: {
            ...prev.videoProgress,
            [episodeId]: {
              currentTimeSec: safeTime,
              durationSec: safeDuration,
              maxReachedSec,
              percentWatched,
              completed: isCompleted,
              updatedAt: now,
            },
          },
          lastWatched: {
            subject: route.subject,
            section: route.section,
            subTab: route.subTab,
            playerId,
            episodeId,
            title: episodeTitle,
            timestampSec: safeTime,
            durationSec: safeDuration,
            percentWatched,
            updatedAt: now,
          },
        };
      });
    },
    [updateProgress]
  );

  const handleExecuteAction = useCallback(
    (action: TutorAction) => {
      if (action.type === "jump_video_time") {
        if (action.playerId === "gd_motion") {
          setActiveSubject("gd");
          setSection("lessons");
          setGdLessonsInitialSubTab("video");
          setGdMotionInitialEpId(action.episodeId);
        } else if (action.playerId === "gd_list") {
          setActiveSubject("gd");
          setSection("epura_list");
          setGdListInitialEpId(action.episodeId);
        } else if (action.playerId === "calc_motion") {
          setActiveSubject("calc1");
          setCalcSection("lessons");
          setCalcLessonsTab("videos");
          setCalcMotionInitialEpId(action.episodeId);
        } else if (action.playerId === "calc_list") {
          setActiveSubject("calc1");
          setCalcSection("list");
          setCalcListInitialEpId(action.episodeId);
        } else if (action.playerId === "fis_motion") {
          setActiveSubject("fis1");
          setFisSection("videos");
          setFisInitialEpisodeId(action.episodeId);
        }
        setVideoSeekCommand({
          playerId: action.playerId,
          episodeId: action.episodeId,
          timeSec: Math.max(0, action.timeSec),
          autoPlay: true,
          seq: Date.now(),
        });
        return;
      }

      if (action.type === "open_gd_lab") {
        handleExecuteDirector(action.command);
        return;
      }

      if (action.type === "open_calc_lab") {
        const preset = CALC_PRESETS.find(({ id }) => id === action.presetId);
        handleOpenInCalcLab({
          ...(preset?.state ?? DEFAULT_CALC_LAB_STATE),
          ...(action.state ?? {}),
        });
        return;
      }

      if (action.type === "open_physics_lab") {
        handleOpenInPhysicsLab({
          ...DEFAULT_PHYSICS_LAB_STATE,
          ...action.state,
        });
      }
    },
    [handleExecuteDirector, handleOpenInCalcLab, handleOpenInPhysicsLab]
  );

  const handleSeekCommandConsumed = useCallback((seq: number) => {
    setVideoSeekCommand((prev) => (prev?.seq === seq ? null : prev));
  }, []);

  const sharedPlayerProps: SharedPlayerPrefsProps = useMemo(
    () => ({
      videoPrefs: progress.preferences,
      onUpdateVideoPrefs: updatePrefs,
      savedVideoProgress: progress.videoProgress,
      onVideoProgressSave: handleVideoProgressSave,
      completedCheckpoints: progress.completedCheckpoints,
      onPlaybackContextChange: setActiveVideoContext,
      seekCommand: videoSeekCommand,
      onSeekCommandConsumed: handleSeekCommandConsumed,
      onAskProfessorAboutMoment: () => setLiveChatOpen(true),
    }),
    [
      handleSeekCommandConsumed,
      handleVideoProgressSave,
      progress.completedCheckpoints,
      progress.preferences,
      progress.videoProgress,
      updatePrefs,
      videoSeekCommand,
    ]
  );

  const tutorContextPacket: TutorContextPacket = useMemo(() => {
    const subj: SubjectKey =
      activeSubject === "fis1" ? "fis1" : activeSubject === "calc1" ? "calc1" : "gd";
    const sec =
      activeSubject === "hub"
        ? "hub"
        : activeSubject === "gd"
          ? section
          : activeSubject === "calc1"
            ? calcSection
            : fisSection;

    const weakTopics = Object.entries(progress.topicStats)
      .filter(([, s]) => s.attempts >= 1 && s.correct / s.attempts < 0.7)
      .map(([topicKey, s]) => ({
        topicKey,
        correct: s.correct,
        attempts: s.attempts,
      }))
      .slice(0, 5);

    const recentMistakes = (progress.recentMistakes ?? [])
      .slice(0, 5)
      .map(({ topicKey, itemId, summary }) => ({ topicKey, itemId, summary }));
    const fisRoadmap = subj === "fis1" ? evaluateRoadmap(progress.fisP1Attempts ?? {}, progress.fisWatchedEpisodes, Date.now()) : [];
    const recommendation = recommendPhysicsNode(fisRoadmap);

    return {
      subject: subj,
      section: sec,
      notation: progress.preferences.notation,
      video: activeVideoContext ?? undefined,
      lab: {
        gd:
          subj === "gd"
            ? {
                activePresetId,
                points: points.map((p) => ({ label: p.label, x: p.x, y: p.y, z: p.z })),
                hasLine: segments.length > 0,
                foldAngle,
                showBisectors,
                showLateralPlane,
                showXYZ: progress.preferences.showXYZ,
              }
            : undefined,
        calc1: subj === "calc1" ? calcLabState : undefined,
        fis1: subj === "fis1" ? fisLabState : undefined,
      },
      exercise: activeExerciseContext ?? undefined,
      reading: activeReadingContext ?? undefined,
      fisRoadmap: subj === "fis1" ? {
        node: fisRoadmapNode ?? recommendation?.node.id,
        mastered: fisRoadmap.filter(({ state }) => state === "mastered").map(({ node }) => node.id),
        next: recommendation?.node.id,
      } : undefined,
      studentProfile: {
        xp: progress.xp,
        streak: progress.streak,
        weakTopics,
        recentMistakes,
      },
    };
  }, [
    activeExerciseContext,
    activePresetId,
    activeReadingContext,
    activeSubject,
    activeVideoContext,
    calcLabState,
    calcSection,
    fisLabState,
    fisRoadmapNode,
    fisSection,
    foldAngle,
    points,
    progress.preferences.notation,
    progress.preferences.showXYZ,
    progress.fisP1Attempts,
    progress.fisWatchedEpisodes,
    progress.recentMistakes,
    progress.streak,
    progress.topicStats,
    progress.xp,
    section,
    segments.length,
    showBisectors,
    showLateralPlane,
  ]);

  const handleSaveSnapshot = (name: string, pts: GDPoint[]) => {
    updateProgress((prev) => ({
      ...prev,
      savedSnapshots: [
        {
          id: `snap-${Date.now()}`,
          name,
          createdAt: new Date().toISOString(),
          points: pts.map((p) => ({ ...p })),
        },
        ...prev.savedSnapshots.slice(0, 14),
      ],
    }));
  };

  const handleDeleteSnapshot = (id: string) => {
    updateProgress((prev) => ({
      ...prev,
      savedSnapshots: prev.savedSnapshots.filter((s) => s.id !== id),
    }));
  };

  const handleResumeLastVisit = () => {
    const lw = progress.lastWatched;
    if (lw) {
      if (lw.playerId === "gd_motion") {
        setActiveSubject("gd");
        setSection("lessons");
        setGdLessonsInitialSubTab("video");
        setGdMotionInitialEpId(lw.episodeId);
      } else if (lw.playerId === "gd_list") {
        setActiveSubject("gd");
        setSection("epura_list");
        setGdListInitialEpId(lw.episodeId);
      } else if (lw.playerId === "calc_motion") {
        setActiveSubject("calc1");
        setCalcSection("lessons");
        setCalcLessonsTab("videos");
        setCalcMotionInitialEpId(lw.episodeId);
      } else if (lw.playerId === "calc_list") {
        setActiveSubject("calc1");
        setCalcSection("list");
        setCalcListInitialEpId(lw.episodeId);
      } else if (lw.playerId === "fis_motion") {
        setActiveSubject("fis1");
        setFisSection("videos");
        setFisInitialEpisodeId(lw.episodeId);
      }
      setVideoSeekCommand({
        playerId: lw.playerId,
        episodeId: lw.episodeId,
        timeSec: lw.timestampSec,
        autoPlay: false,
        seq: Date.now(),
      });
      return;
    }

    const lv = progress.lastVisit;
    if (!lv) return;
    if (lv.subject === "gd") {
      setActiveSubject("gd");
      if (GD_SECTIONS.includes(lv.section as SectionId)) {
        setSection(lv.section as SectionId);
      }
    } else if (lv.subject === "calc1") {
      setActiveSubject("calc1");
      if (CALC_SECTIONS.includes(lv.section as CalcSectionId)) {
        setCalcSection(lv.section as CalcSectionId);
      }
    } else if (lv.subject === "fis1") {
      setActiveSubject("fis1");
      if (FIS_SECTIONS.includes(lv.section as FisSectionId)) {
        setFisSection(lv.section as FisSectionId);
      }
    }
  };

  const openDrawer = (tab: "profile" | "settings") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const rank = getMasteryRank(progress.xp);
  const showIntroTip = !progress.preferences.dismissedIntroTip;

  const navItems: Array<{
    id: SectionId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "lab", label: "Lab 3D", shortLabel: "Lab 3D", icon: Compass },
    { id: "epura_list", label: "Lista de Épura", shortLabel: "Épura", icon: Ruler },
    { id: "lessons", label: "Aulas", shortLabel: "Aulas", icon: Film },
    { id: "practice", label: "Praticar", shortLabel: "Praticar", icon: GraduationCap },
    { id: "kit", label: "Kit", shortLabel: "Kit", icon: BookOpen },
  ];

  const calcNavItems: Array<{
    id: CalcSectionId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "list", label: "Lista 1 (18 Q)", shortLabel: "Lista 1", icon: ClipboardList },
    { id: "lab", label: "Lab Funções", shortLabel: "Funções", icon: TrendingUp },
    { id: "lessons", label: "Teoria", shortLabel: "Teoria", icon: BookOpen },
    { id: "practice", label: "Praticar", shortLabel: "Praticar", icon: GraduationCap },
    { id: "syllabus", label: "Ementa", shortLabel: "Ementa", icon: Calendar },
  ];

  const fisNavItems: Array<{
    id: FisSectionId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "roadmap", label: "Trilha P1", shortLabel: "Trilha", icon: Compass },
    { id: "videos", label: "Aulas Motion", shortLabel: "Aulas", icon: Film },
    { id: "exam_lists", label: "Listas P1 & P2", shortLabel: "Listas", icon: ClipboardList },
    { id: "lab", label: "Lab", shortLabel: "Lab", icon: FlaskConical },
    { id: "practice", label: "Praticar", shortLabel: "Praticar", icon: GraduationCap },
    { id: "guide", label: "Guia", shortLabel: "Guia", icon: BookOpen },
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen drafting-bg bg-paper-50 dark:bg-[#0B1324] flex items-center justify-center p-6">
        <div className="studio-glass-panel rounded-2xl border border-paper-300 dark:border-sky-400/25 px-6 py-5 flex items-center gap-3">
          <ExatasLabMark size={32} />
          <div>
            <div className="font-display text-sm font-bold text-ink-900 dark:text-white">
              ExatasLab
            </div>
            <div className="text-[11px] text-ink-500 dark:text-slate-400">
              Carregando...
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <LoginScreen
        dark={dark}
        onToggleTheme={() => updatePrefs({ theme: dark ? "atelier" : "blueprint" })}
        dbConfigured={dbConfigured}
        dbProvider={dbProvider}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const headerBadgeClass =
    activeSubject === "fis1"
      ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
      : activeSubject === "calc1"
        ? "bg-lt/15 text-lt dark:bg-teal-950 dark:text-teal-300"
        : "bg-ph-light text-ph dark:bg-sky-950 dark:text-sky-300";

  const copilotSubject: SubjectKey =
    activeSubject === "fis1" ? "fis1" : activeSubject === "calc1" ? "calc1" : "gd";

  return (
    <>
      {activeSubject === "hub" ? (
        <SubjectPortal
          dark={dark}
          onToggleTheme={() => updatePrefs({ theme: dark ? "atelier" : "blueprint" })}
          progress={progress}
          authUser={authUser}
          authNotice={authNotice}
          onDismissAuthNotice={() => setAuthNotice(null)}
          onOpenWhitelistModal={() => setWhitelistModalOpen(true)}
          onOpenProfile={() => openDrawer("profile")}
          onOpenSettings={() => openDrawer("settings")}
          onLogout={handleLogout}
          onResumeLastVisit={handleResumeLastVisit}
          onSelectGD={(sec = "lab") => {
            setActiveSubject("gd");
            setSection(sec);
          }}
          onSelectCalc1={(sec = "list", tab, listEpisodeId) => {
            setActiveSubject("calc1");
            setCalcSection(sec);
            if (tab) setCalcLessonsTab(tab);
            if (listEpisodeId) setCalcListInitialEpId(listEpisodeId);
          }}
          onSelectFis1={(sec = "roadmap", episodeId) => {
            setActiveSubject("fis1");
            setFisSection(sec);
            if (episodeId) setFisInitialEpisodeId(episodeId);
          }}
        />
      ) : (
        <div className="min-h-screen drafting-bg flex flex-col">
          {/* ---- TOP STUDIO HEADER (Single-row on Mobile & Desktop) ---- */}
          <header className="sticky top-0 z-30 border-b border-paper-300/90 dark:border-blueprint-800 bg-paper-50/90 dark:bg-blueprint-950/90 backdrop-blur-md">
            <div className="max-w-[1440px] mx-auto px-3 sm:px-4 2xl:px-6 h-12 md:h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-2.5">
              {/* Brand Emblem + Hub / Subject Switcher */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setActiveSubject("hub");
                  }}
                  className="flex items-center gap-2 text-left shrink-0"
                  title="Voltar ao Menu de Disciplinas"
                >
                  <ExatasLabMark />
                  <div className="shrink-0">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="font-display text-base sm:text-lg font-bold leading-none tracking-tight text-ink-900 dark:text-white">
                        ExatasLab
                      </span>
                      <span className={`hidden 2xl:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-mono font-extrabold ${headerBadgeClass}`}>
                        {activeSubject === "fis1"
                          ? "Física I"
                          : activeSubject === "calc1"
                            ? "Cálculo I"
                            : "GD · UERJ"}
                      </span>
                    </div>
                    <div className="hidden 2xl:block text-[11px] text-ink-500 dark:text-slate-400 leading-tight whitespace-nowrap">
                      {activeSubject === "fis1"
                        ? "Trilha P1 · Física do Zero à Prova"
                        : activeSubject === "calc1"
                          ? "Lista 1 · Funções · Derivadas"
                          : "Geometria Descritiva 3D ⇄ Épura 2D"}
                    </div>
                  </div>
                </button>

                {/* Unified Mobile Subject Pill Dropdown (replaces second header bar) */}
                <div ref={mobileSubjectMenuRef} className="relative md:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      setMobileSubjectMenuOpen((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold border transition ${
                      activeSubject === "fis1"
                        ? "bg-orange-500/15 border-orange-400/40 text-orange-600 dark:text-orange-300"
                        : activeSubject === "calc1"
                          ? "bg-lt/15 border-teal-400/40 text-lt dark:text-teal-300"
                          : "bg-ph/15 border-sky-400/40 text-ph dark:text-sky-300"
                    }`}
                    aria-expanded={mobileSubjectMenuOpen}
                    aria-label="Trocar disciplina"
                  >
                    <span>
                      {activeSubject === "fis1"
                        ? "Física 1"
                        : activeSubject === "calc1"
                          ? "Cálculo 1"
                          : "GD"}
                    </span>
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {mobileSubjectMenuOpen && (
                    <div
                      data-mobile-subject-menu
                      className="absolute left-0 top-full mt-1.5 w-52 rounded-2xl border border-paper-300 dark:border-sky-400/30 bg-paper-50/95 dark:bg-blueprint-950/95 backdrop-blur-xl p-1.5 shadow-2xl z-40 space-y-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setMobileSubjectMenuOpen(false);
                          setActiveSubject("hub");
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-ink-700 dark:text-slate-200 hover:bg-paper-200/70 dark:hover:bg-blueprint-800"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" /> Menu de Disciplinas
                      </button>
                      {(
                        [
                          { id: "gd" as const, label: "Geometria Descritiva" },
                          { id: "calc1" as const, label: "Cálculo 1" },
                          { id: "fis1" as const, label: "Física Teórica 1" },
                        ] as const
                      ).map((sub) => {
                        const active = activeSubject === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              sfx.click();
                              setMobileSubjectMenuOpen(false);
                              setActiveSubject(sub.id);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition ${
                              active
                                ? "bg-ph/15 dark:bg-sky-500/20 text-ph dark:text-sky-300"
                                : "text-ink-700 dark:text-slate-200 hover:bg-paper-200/70 dark:hover:bg-blueprint-800"
                            }`}
                          >
                            <span>{sub.label}</span>
                            {active && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quick Subject Switcher (Desktop/Tablet) */}
                <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-xl bg-paper-200/80 dark:bg-blueprint-900 border border-paper-300/80 dark:border-blueprint-800 ml-1 shrink-0 whitespace-nowrap">
                  <button
                    type="button"
                    data-switcher-hub
                    onClick={() => {
                      sfx.click();
                      setActiveSubject("hub");
                    }}
                    className="p-1.5 rounded-lg text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white transition shrink-0"
                    title="Menu de Disciplinas"
                    aria-label="Menu de Disciplinas"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-switcher-gd
                    onClick={() => {
                      sfx.click();
                      setActiveSubject("gd");
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                      activeSubject === "gd"
                        ? "bg-paper-50 dark:bg-blueprint-700 text-ink-900 dark:text-white shadow-sm"
                        : "text-ink-500 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                    }`}
                  >
                    GD
                  </button>
                  <button
                    type="button"
                    data-switcher-calc1
                    onClick={() => {
                      sfx.click();
                      setActiveSubject("calc1");
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                      activeSubject === "calc1"
                        ? "bg-paper-50 dark:bg-blueprint-700 text-lt dark:text-teal-300 shadow-sm"
                        : "text-ink-500 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                    }`}
                  >
                    Cálculo 1
                  </button>
                  <button
                    type="button"
                    data-switcher-fis1
                    onClick={() => {
                      sfx.click();
                      setActiveSubject("fis1");
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                      activeSubject === "fis1"
                        ? "bg-orange-500 text-white shadow-sm"
                        : "text-ink-500 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                    }`}
                  >
                    Física 1
                  </button>
                </div>
              </div>

              {/* DESKTOP Primary Navigation Tabs */}
              <nav className="hidden lg:flex items-center gap-1 bg-paper-200/75 dark:bg-blueprint-900 p-1 rounded-2xl border border-paper-300/80 dark:border-blueprint-800 shrink-0 whitespace-nowrap">
                {activeSubject === "gd"
                  ? navItems.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-gd-tab={item.id}
                          onClick={() => {
                            sfx.click();
                            setSection(item.id);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                            active
                              ? "bg-paper-50 dark:bg-blueprint-700 text-ink-900 dark:text-white shadow-sm"
                              : "text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          {item.label}
                        </button>
                      );
                    })
                  : activeSubject === "calc1"
                    ? calcNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = calcSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-calc-tab={item.id}
                            onClick={() => {
                              sfx.click();
                              setCalcSection(item.id);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                              active
                                ? "bg-paper-50 dark:bg-blueprint-700 text-ink-900 dark:text-white shadow-sm"
                                : "text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {item.label}
                          </button>
                        );
                      })
                    : fisNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = fisSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-fis-tab={item.id}
                            onClick={() => {
                              sfx.click();
                              setFisSection(item.id);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2 xl:px-2.5 2xl:px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                              active
                                ? "bg-orange-500 text-white shadow-sm"
                                : "text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {item.label}
                          </button>
                        );
                      })}
              </nav>

              {/* Right Action Cluster */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {syncStatus !== "synced" && (
                  <span
                    data-sync-status-pill={syncStatus}
                    className="hidden xl:inline-flex items-center gap-1.5 px-2 py-1 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100/80 dark:bg-blueprint-900/80 text-[10.5px] font-mono text-ink-600 dark:text-slate-300"
                    title="Estado da sincronização na nuvem"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        syncStatus === "syncing"
                          ? "bg-sky-400 animate-pulse"
                          : "bg-amber-400"
                      }`}
                    />
                    {syncStatus === "syncing"
                      ? "Sincronizando"
                      : syncStatus === "offline"
                        ? "Offline"
                        : "Pendente"}
                  </span>
                )}
                {/* XP / Progress Pill */}
                <button
                  type="button"
                  onClick={() => openDrawer("profile")}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/60 dark:border-amber-800 text-bisector dark:text-amber-300 text-xs font-mono font-extrabold whitespace-nowrap shrink-0 hover:opacity-90 transition"
                  title={`${rank.title} (${progress.xp} XP)`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{progress.xp}</span>
                  <span className="hidden md:inline text-[10px] font-sans font-bold opacity-80">
                    XP
                  </span>
                </button>

                {/* Theme Switcher */}
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ theme: dark ? "atelier" : "blueprint" })
                  }
                  className="p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-blueprint-900 text-ink-700 dark:text-slate-200 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
                  title={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
                  aria-label="Alternar tema"
                >
                  {dark ? (
                    <Sun className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>

                {/* Settings Button (Desktop) */}
                <button
                  type="button"
                  onClick={() => openDrawer("settings")}
                  className="hidden sm:inline-flex p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-blueprint-900 text-ink-700 dark:text-slate-200 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
                  title="Ajustes de Notação, Voz e Vídeo"
                  aria-label="Ajustes"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>

                {/* ExatasLab User Account Menu + Mobile Progress/Settings + Whitelist Admin */}
                <UserAccountMenu
                  user={authUser}
                  compact
                  xp={progress.xp}
                  syncStatus={syncStatus}
                  onOpenProfile={() => openDrawer("profile")}
                  onOpenSettings={() => openDrawer("settings")}
                  onOpenWhitelistModal={() => setWhitelistModalOpen(true)}
                  onLogout={handleLogout}
                />

                {/* Professor Copilot Toggle (Desktop only — Mobile uses floating bubble) */}
                <button
                  type="button"
                  data-live-chat-toggle
                  onClick={() => setLiveChatOpen((v) => !v)}
                  className={`hidden lg:inline-flex relative items-center gap-2 p-1 2xl:pl-1 2xl:pr-3 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 transition ${
                    liveChatOpen
                      ? "border-ph bg-ph text-white shadow-sm"
                      : "border-ph/30 bg-ph-light/80 dark:bg-sky-950/60 hover:bg-ph-light dark:hover:bg-sky-900/70 text-ph dark:text-sky-300"
                  }`}
                  title="Abrir/minimizar Professor IA"
                  aria-label="Abrir ou minimizar Professor IA"
                >
                  <ProfessorAvatar professor="monge" size="sm" className="w-7 h-7 shrink-0" />
                  <span className="hidden 2xl:inline whitespace-nowrap">
                    {liveChatOpen ? "Professor IA ●" : "Professor IA"}
                  </span>
                </button>
              </div>
            </div>
          </header>

          {/* ---- MAIN CONTENT WORKSPACE ---- */}
          <div className="flex-1 max-w-[1440px] w-full mx-auto px-2.5 sm:px-6 pt-2.5 sm:pt-4 pb-20 lg:pb-10">
            <main className="min-w-0 space-y-3 sm:space-y-4">
              {/* Welcome / Quick-Start Banner (Desktop/Tablet only so Mobile Lab starts above the fold) */}
              {activeSubject === "gd" && showIntroTip && section === "lab" && (
                <div className="hidden sm:flex rounded-2xl border border-ph/25 bg-gradient-to-r from-paper-50 via-ph-light/50 to-paper-50 dark:from-blueprint-900 dark:via-sky-950/40 dark:to-blueprint-900 p-3.5 sm:p-4 shadow-draft flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-ph/15 text-ph dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-extrabold text-ink-900 dark:text-white">
                        Sua Aula 1 da UERJ em 3D + Épura ao vivo!
                      </div>
                      <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
                        Arraste <strong className="text-pv dark:text-red-300">A&apos;</strong> ou{" "}
                        <strong className="text-ph dark:text-sky-300">A</strong> na Épura 2D, gire o espaço 3D ou abra a{" "}
                        <strong>Lista de Épura</strong> com os 12 pontos oficiais (Blocos 1, 2 e 3).
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSection("epura_list")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ph hover:bg-ph-dark text-white text-xs font-bold transition"
                    >
                      <Ruler className="w-3.5 h-3.5" /> Lista de Épura (12 pts)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("lessons")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-blueprint-950 text-xs font-bold"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" /> Aulas Motion
                    </button>
                    <button
                      type="button"
                      onClick={() => updatePrefs({ dismissedIntroTip: true })}
                      className="p-1.5 rounded-lg text-ink-500 dark:text-slate-400 hover:bg-paper-200 dark:hover:bg-blueprint-800"
                      aria-label="Dispensar aviso"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ==== GEOMETRIA DESCRITIVA ==== */}
              {activeSubject === "gd" && section === "lab" && (
                <LabStudio
                  points={points}
                  segments={segments}
                  setPoints={(updater) => {
                    setActivePresetId(null);
                    setPoints(updater);
                  }}
                  setSegments={setSegments}
                  foldAngle={foldAngle}
                  setFoldAngle={setFoldAngle}
                  notation={progress.preferences.notation}
                  onToggleNotation={() =>
                    updatePrefs({
                      notation:
                        progress.preferences.notation === "uerj" ? "iso" : "uerj",
                    })
                  }
                  showXYZ={progress.preferences.showXYZ}
                  onToggleXYZ={() =>
                    updatePrefs({ showXYZ: !progress.preferences.showXYZ })
                  }
                  showBisectors={showBisectors}
                  setShowBisectors={setShowBisectors}
                  showLateralPlane={showLateralPlane}
                  setShowLateralPlane={setShowLateralPlane}
                  dark={dark}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                  spotlight={spotlight}
                  onClearSpotlight={() => setSpotlight(null)}
                  cameraCommand={cameraCommand}
                  sidebarOpen={false}
                  onSaveSnapshot={handleSaveSnapshot}
                  activePresetId={activePresetId}
                  onLoadPreset={handleLoadPreset}
                />
              )}

              {activeSubject === "gd" && section === "epura_list" && (
                <GdEpuraListView
                  watchedEpisodes={progress.gdListWatchedEpisodes}
                  initialEpisodeId={gdListInitialEpId}
                  epuraChecklist={progress.gdEpuraChecklist}
                  onEpisodeWatched={handleGdListEpisodeWatched}
                  onCheckpointXp={handleCheckpointXp}
                  onTogglePoint={handleToggleGdEpuraPoint}
                  onOpenInLab={handleOpenInLab}
                  onJumpToPracticeList={() => {
                    setGdPracticeInitialTab("epura_list");
                    setSection("practice");
                  }}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                  {...sharedPlayerProps}
                />
              )}

              {activeSubject === "gd" && section === "lessons" && (
                <LessonsView
                  dark={dark}
                  completedLessons={progress.completedLessons}
                  watchedEpisodes={progress.watchedEpisodes}
                  initialSubTab={gdLessonsInitialSubTab}
                  initialEpisodeId={gdMotionInitialEpId}
                  onEpisodeWatched={handleEpisodeWatched}
                  onCheckpointXp={handleCheckpointXp}
                  onToggleComplete={handleToggleLesson}
                  onOpenInLab={handleOpenInLab}
                  onReadingContextChange={setActiveReadingContext}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                  {...sharedPlayerProps}
                />
              )}

              {activeSubject === "gd" && section === "practice" && (
                <PracticeArena
                  notation={progress.preferences.notation}
                  dark={dark}
                  xp={progress.xp}
                  streak={progress.streak}
                  uerjChecklist={progress.uerjChecklist}
                  onToggleUerjItem={handleToggleUerjItem}
                  onRecordAnswer={handleRecordAnswer}
                  initialTab={gdPracticeInitialTab}
                  onOpenInLab={handleOpenInLab}
                  onExerciseContextChange={setActiveExerciseContext}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                />
              )}

              {activeSubject === "gd" && section === "kit" && (
                <DrawingKitView
                  dark={dark}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                />
              )}

              {/* ==== CÁLCULO 1 ==== */}
              {activeSubject === "calc1" && calcSection === "list" && (
                <CalcListVideoPlayer
                  watchedEpisodes={progress.calcWatchedEpisodes}
                  initialEpisodeId={calcListInitialEpId}
                  onEpisodeWatched={handleCalcEpisodeWatched}
                  onToggleWatched={handleToggleCalcWatched}
                  onCheckpointXp={handleCheckpointXp}
                  onOpenInCalcLab={handleOpenInCalcLab}
                  onJumpToPhysicsEpisode={handleJumpToPhysicsEpisode}
                  {...sharedPlayerProps}
                />
              )}

              {activeSubject === "calc1" && calcSection === "lab" && (
                <CalcLabStudio
                  state={calcLabState}
                  setState={setCalcLabState}
                  dark={dark}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                />
              )}

              {activeSubject === "calc1" && calcSection === "lessons" && (
                <CalcLessonsView
                  completedLessons={progress.calcCompletedLessons}
                  watchedEpisodes={progress.calcWatchedEpisodes}
                  initialTab={calcLessonsTab}
                  initialEpisodeId={calcMotionInitialEpId}
                  onToggleComplete={handleToggleCalcLesson}
                  onEpisodeWatched={handleCalcEpisodeWatched}
                  onToggleEpisodeWatched={handleToggleCalcWatched}
                  onCheckpointXp={handleCheckpointXp}
                  onOpenInCalcLab={handleOpenInCalcLab}
                  onJumpToPhysicsEpisode={handleJumpToPhysicsEpisode}
                  onReadingContextChange={setActiveReadingContext}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                  {...sharedPlayerProps}
                />
              )}

              {activeSubject === "calc1" && calcSection === "practice" && (
                <CalcPracticeArena
                  xp={progress.xp}
                  streak={progress.streak}
                  onRecordAnswer={handleRecordAnswer}
                  onOpenInCalcLab={handleOpenInCalcLab}
                  onExerciseContextChange={setActiveExerciseContext}
                />
              )}

              {activeSubject === "calc1" && calcSection === "syllabus" && (
                <CalcSyllabusView
                  checklist={progress.calcChecklist}
                  onToggleTopic={handleToggleCalcTopic}
                />
              )}

              {/* ==== FÍSICA TEÓRICA 1 ==== */}
              {activeSubject === "fis1" && (
                <div hidden={fisSection !== "roadmap"}>
                  <PhysicsRoadmap active={fisSection === "roadmap"} progress={progress} selected={fisRoadmapNode} onSelect={setFisRoadmapNode}
                    onVideo={(id, scene) => { fisRoadmapScroll.current = window.scrollY; handleJumpToPhysicsEpisode(id, scene); }}
                    onAttempt={handleP1Attempt} onContext={setActiveExerciseContext} publishedEpisodes={PHYSICS_VIDEO_IDS}
                    onLab={(lab) => {
                      fisRoadmapScroll.current = window.scrollY;
                      handleOpenInPhysicsLab({ ...DEFAULT_PHYSICS_LAB_STATE, subMode: lab === "derivatives" ? "derivative" : "planar2d" });
                    }}
                    onGlossary={() => setFisGlossaryOpen(true)} />
                </div>
              )}
              {activeSubject === "fis1" && fisSection !== "roadmap" && (
                <div className="flex flex-wrap justify-end gap-2">
                  <button className="rounded-lg border border-slate-500 px-3 py-1.5 text-xs font-bold" onClick={returnToPhysicsRoadmap}>Voltar à trilha</button>
                  <button className="rounded-lg border border-slate-500 px-3 py-1.5 text-xs font-bold" onClick={() => setFisGlossaryOpen(true)}>Glossário de Física</button>
                </div>
              )}
              {activeSubject === "fis1" && fisGlossaryOpen && (
                <PhysicsGlossary onClose={() => setFisGlossaryOpen(false)} onChapter={openFisGlossaryChapter} />
              )}
              {activeSubject === "fis1" && fisSection === "videos" && (
                <PhysicsMotionVideoPlayer
                  watchedEpisodes={progress.fisWatchedEpisodes}
                  initialEpisodeId={fisInitialEpisodeId}
                  onEpisodeWatched={handleFisEpisodeWatched}
                  onCheckpointXp={handleCheckpointXp}
                  onOpenInPhysicsLab={handleOpenInPhysicsLab}
                  onJumpToCalcQ05={handleJumpToCalcQ05}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                  {...sharedPlayerProps}
                />
              )}

              {activeSubject === "fis1" && fisSection === "exam_lists" && (
                <PhysicsExamListsView
                  checklist={progress.fisExamChecklist}
                  onToggleQuestion={handleToggleFisExamQuestion}
                  onOpenInPhysicsLab={handleOpenInPhysicsLab}
                  onExerciseContextChange={setActiveExerciseContext}
                />
              )}

              {activeSubject === "fis1" && fisSection === "lab" && (
                <PhysicsLabStudio
                  state={fisLabState}
                  setState={setFisLabState}
                  voice={voice}
                  voiceRate={progress.preferences.voiceRate}
                  ttsModelTier={progress.preferences.ttsModelTier}
                />
              )}

              {activeSubject === "fis1" && fisSection === "practice" && (
                <PhysicsPracticeArena
                  xp={progress.xp}
                  streak={progress.streak}
                  onRecordAnswer={handleRecordAnswer}
                  onOpenInPhysicsLab={handleOpenInPhysicsLab}
                  onExerciseContextChange={setActiveExerciseContext}
                />
              )}

              {activeSubject === "fis1" && fisSection === "guide" && (
                <PhysicsGuideView
                  checklist={progress.fisChecklist}
                  onToggleTopic={handleToggleFisTopic}
                />
              )}
            </main>
          </div>

          {/* ---- MOBILE-ONLY NATIVE BOTTOM TAB BAR (5 SLOTS PER DISCIPLINE) ---- */}
          <nav
            aria-label="Navegação principal mobile"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-paper-300 dark:border-blueprint-800 bg-paper-50/95 dark:bg-blueprint-950/95 backdrop-blur-md shadow-sheet safe-pb"
          >
            <div className={`grid ${activeSubject === "fis1" ? "grid-cols-6" : "grid-cols-5"} px-1 pt-1.5 pb-1`}>
              {activeSubject === "gd"
                ? navItems.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setSection(item.id);
                        }}
                        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition ${
                          active
                            ? "text-ph dark:text-sky-400 font-extrabold"
                            : "text-ink-500 dark:text-slate-400 font-semibold"
                        }`}
                      >
                        <span
                          className={`px-3 py-1 rounded-full transition ${
                            active ? "bg-ph-light dark:bg-sky-950" : ""
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[10px] leading-none">
                          {item.shortLabel}
                        </span>
                      </button>
                    );
                  })
                : activeSubject === "calc1"
                  ? calcNavItems.map((item) => {
                      const Icon = item.icon;
                      const active = calcSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            sfx.click();
                            setCalcSection(item.id);
                          }}
                          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition ${
                            active
                              ? "text-lt dark:text-teal-300 font-extrabold"
                              : "text-ink-500 dark:text-slate-400 font-semibold"
                          }`}
                        >
                          <span
                            className={`px-3 py-1 rounded-full transition ${
                              active ? "bg-lt-light dark:bg-teal-950" : ""
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] leading-none">
                            {item.shortLabel}
                          </span>
                        </button>
                      );
                    })
                  : fisNavItems.map((item) => {
                      const Icon = item.icon;
                      const active = fisSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            sfx.click();
                            setFisSection(item.id);
                          }}
                          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition ${
                            active
                              ? "text-orange-600 dark:text-orange-300 font-extrabold"
                              : "text-ink-500 dark:text-slate-400 font-semibold"
                          }`}
                        >
                          <span
                            className={`px-3 py-1 rounded-full transition ${
                              active ? "bg-orange-100 dark:bg-orange-950/60" : ""
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] leading-none">
                            {item.shortLabel}
                          </span>
                        </button>
                      );
                    })}
            </div>
          </nav>
        </div>
      )}

      {/* ---- FLOATING MINIMIZABLE PROFESSOR COPILOT (SHARED ACROSS HUB & STUDIO) ---- */}
      <ProfessorCopilot
        open={liveChatOpen}
        onOpenChange={setLiveChatOpen}
        hasBottomNav={activeSubject !== "hub"}
        userId={authUser.sub}
        subject={copilotSubject}
        contextPacket={tutorContextPacket}
        contextPoints={points}
        autoVoice={progress.preferences.professorAutoVoice}
        onToggleAutoVoice={(next) => updatePrefs({ professorAutoVoice: next })}
        voiceRate={progress.preferences.voiceRate}
        onChangeVoiceRate={(rate) => updatePrefs({ voiceRate: rate })}
        ttsModelTier={progress.preferences.ttsModelTier}
        onExecuteDirector={handleExecuteDirector}
        onExecuteAction={handleExecuteAction}
      />

      {/* ---- PROGRESS & SETTINGS DRAWER (SHARED ACROSS HUB & STUDIO) ---- */}
      <TutorDrawer
        open={drawerOpen}
        initialTab={drawerTab}
        onClose={() => setDrawerOpen(false)}
        contextPoints={points}
        progress={progress}
        onUpdatePrefs={updatePrefs}
        onLoadSnapshot={(pts) => {
          setActiveSubject("gd");
          setActivePresetId(null);
          setPoints(pts.map((p) => ({ ...p })));
          setSegments([]);
          setFoldAngle(0);
          setSection("lab");
        }}
        onDeleteSnapshot={handleDeleteSnapshot}
        onResetProgress={() => {
          updateProgress(() => DEFAULT_PROGRESS);
        }}
        voice={voice}
      />

      {authUser.role === "admin" && (
        <WhitelistManagerModal
          open={whitelistModalOpen}
          onClose={() => setWhitelistModalOpen(false)}
        />
      )}
    </>
  );
}
