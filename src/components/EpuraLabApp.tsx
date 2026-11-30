"use client";

import React, { useEffect, useState } from "react";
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
  DEFAULT_PROGRESS,
  getMasteryRank,
  loadProgress,
  saveProgress,
  UserProgress,
} from "@/lib/storage";
import { useProfessorVoice } from "@/lib/voice";
import type { AuthUser } from "@/lib/auth";
import { CalcLabState, DEFAULT_CALC_LAB_STATE } from "@/lib/calc-math";
import {
  DEFAULT_PHYSICS_LAB_STATE,
  PhysicsLabState,
} from "@/lib/physics-math";
import { sfx } from "@/lib/sfx";
import { LabStudio } from "./LabStudio";
import { LessonsView } from "./LessonsView";
import { GdEpuraListView } from "./GdEpuraListView";
import { PracticeArena, PracticeTab } from "./PracticeArena";
import { DrawingKitView } from "./DrawingKitView";
import { TutorDrawer } from "./TutorDrawer";
import { LiveProfessorSidebar } from "./LiveProfessorSidebar";
import { ProfessorAvatar } from "./ProfessorAvatar";
import { SubjectPortal } from "./SubjectPortal";
import { LoginScreen } from "./auth/LoginScreen";
import { UserAccountMenu } from "./auth/UserAccountMenu";
import { WhitelistManagerModal } from "./auth/WhitelistManagerModal";
import { CalcLabStudio } from "./calc/CalcLabStudio";
import { CalcListVideoPlayer } from "./calc/CalcListVideoPlayer";
import { CalcLessonsView } from "./calc/CalcLessonsView";
import { CalcPracticeArena } from "./calc/CalcPracticeArena";
import { CalcSyllabusView } from "./calc/CalcSyllabusView";
import { PhysicsMotionVideoPlayer } from "./physics/PhysicsMotionVideoPlayer";
import { PhysicsExamListsView } from "./physics/PhysicsExamListsView";
import { PhysicsLabStudio } from "./physics/PhysicsLabStudio";
import { PhysicsPracticeArena } from "./physics/PhysicsPracticeArena";
import { PhysicsGuideView } from "./physics/PhysicsGuideView";
import {
  Atom,
  Award,
  BookOpen,
  Calendar,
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

type SubjectId = "hub" | "gd" | "calc1" | "fis1";
type SectionId = "lab" | "epura_list" | "lessons" | "practice" | "kit";
type CalcSectionId = "list" | "lab" | "lessons" | "practice" | "syllabus";
type FisSectionId = "videos" | "exam_lists" | "lab" | "practice" | "guide";

const GD_SECTIONS: SectionId[] = ["lab", "epura_list", "lessons", "practice", "kit"];
const CALC_SECTIONS: CalcSectionId[] = ["list", "lab", "lessons", "practice", "syllabus"];
const FIS_SECTIONS: FisSectionId[] = ["videos", "exam_lists", "lab", "practice", "guide"];

const SECTION_LABELS: Record<
  "gd" | "calc1" | "fis1",
  Record<string, string>
> = {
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
    videos: "9 Aulas Motion (Bolt, Derivação & 2D)",
    exam_lists: "Listas P1 & P2 Resolvidas (33 Questões)",
    lab: "Lab Interativo (Bolt, Derivada & 2D)",
    practice: "Arena de Prática & Simulado P1",
    guide: "Guia de Bolso & Triângulo de Pascal",
  },
};

export function EpuraLabApp() {
  const [activeSubject, setActiveSubject] = useState<SubjectId>("hub");
  const [section, setSection] = useState<SectionId>("lab");
  const [gdPracticeInitialTab, setGdPracticeInitialTab] =
    useState<PracticeTab>("uerj_sheet");
  const [calcSection, setCalcSection] = useState<CalcSectionId>("list");
  const [calcLessonsTab, setCalcLessonsTab] = useState<"videos" | "list" | "guide">("videos");
  const [calcListInitialEpId, setCalcListInitialEpId] = useState<string | null>(null);
  const [calcLabState, setCalcLabState] = useState<CalcLabState>(DEFAULT_CALC_LAB_STATE);
  const [fisSection, setFisSection] = useState<FisSectionId>("videos");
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
  const [segments, setSegments] = useState<GDSegment[]>(
    SCENE_PRESETS[0].segments
  );
  const [foldAngle, setFoldAngle] = useState<number>(0);
  const [showBisectors, setShowBisectors] = useState<boolean>(false);

  const [showIntroTip, setShowIntroTip] = useState(true);
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [spotlight, setSpotlight] = useState<LabSpotlight | null>(null);
  const [cameraCommand, setCameraCommand] = useState<{
    preset: "iso" | "profile" | "front" | "top";
    seq: number;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"tutor" | "profile" | "settings">(
    "settings"
  );

  const voice = useProfessorVoice();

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
    }

    const authParam = params.get("auth");
    if (authParam === "ok") {
      setAuthNotice("Login com Google realizado! Seu progresso agora fica vinculado à sua conta.");
    } else if (authParam === "unconfigured") {
      setAuthNotice("Configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET na Vercel para habilitar o login com Google.");
    } else if (authParam === "cancelled") {
      setAuthNotice("Login com Google cancelado. Você pode continuar usando normalmente.");
    }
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
    if (window.innerWidth >= 1280) setLiveChatOpen(true);
    setHydrated(true);

    const hydrateSession = async () => {
      try {
        const r = await fetch("/api/auth/session");
        if (!r.ok) return;
        const data = (await r.json()) as {
          user: AuthUser | null;
          dbConfigured?: boolean;
          dbProvider?: string;
        };
        setDbConfigured(data.dbConfigured !== false);
        if (data.dbProvider) setDbProvider(data.dbProvider);
        setAuthUser(data.user ?? null);
        if (data.user?.sub) {
          const local = loadProgress(data.user.sub);
          setProgress(local);
          try {
            const pr = await fetch("/api/progress");
            if (pr.ok) {
              const pJson = (await pr.json()) as { data?: UserProgress | null };
              if (pJson.data && typeof pJson.data.xp === "number" && pJson.data.xp >= local.xp) {
                const merged = { ...DEFAULT_PROGRESS, ...local, ...pJson.data };
                setProgress(merged);
                saveProgress(merged, data.user.sub);
              }
            }
          } catch {
            // keep local progress silently if network hiccups
          }
        }
      } catch {
        // leave authUser null -> LoginScreen renders safely
      } finally {
        setAuthLoading(false);
      }
    };
    void hydrateSession();

    window.addEventListener("hashchange", openSharedScene);
    return () => window.removeEventListener("hashchange", openSharedScene);
  }, []);

  // Debounced sync of authenticated student/admin progress to ExatasLab database
  useEffect(() => {
    if (!hydrated || authLoading || !authUser?.id) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(progress),
      }).catch(() => {});
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [authLoading, authUser?.id, hydrated, progress]);

  // Sync URL query params (?disciplina=...&aba=...) and persist lastVisit
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;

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
        saveProgress(next, authUser?.sub);
        return next;
      });
    }
  }, [activeSubject, authUser?.sub, calcSection, fisSection, hydrated, section]);

  // Sync dark class & sound effects preference
  const dark = progress.preferences.theme === "blueprint";
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", dark);
    sfx.setEnabled(progress.preferences.soundEffects !== false);
  }, [dark, hydrated, progress.preferences.soundEffects]);

  // Persist progress changes
  const updateProgress = (updater: (prev: UserProgress) => UserProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      if (next !== prev) saveProgress(next, authUser?.sub);
      return next;
    });
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setWhitelistModalOpen(false);
    setAuthUser(null);
    setActiveSubject("hub");
    setProgress(loadProgress(null));
    setAuthNotice(null);
  };

  const handleAuthenticated = async (user: AuthUser) => {
    setAuthUser(user);
    const local = loadProgress(user.sub);
    setProgress(local);
    try {
      const pr = await fetch("/api/progress");
      if (pr.ok) {
        const pJson = (await pr.json()) as { data?: UserProgress | null };
        if (pJson.data && typeof pJson.data.xp === "number" && pJson.data.xp >= local.xp) {
          const merged = { ...DEFAULT_PROGRESS, ...local, ...pJson.data };
          setProgress(merged);
          saveProgress(merged, user.sub);
        }
      }
    } catch {
      // local progress preserved
    }
  };

  /* ---- Cálculo 1 Handlers ---- */
  const handleToggleCalcLesson = (id: string) => {
    updateProgress((prev) => {
      const exists = prev.calcCompletedLessons.includes(id);
      return {
        ...prev,
        calcCompletedLessons: exists
          ? prev.calcCompletedLessons.filter((l) => l !== id)
          : [...prev.calcCompletedLessons, id],
        xp: exists ? prev.xp : prev.xp + 25,
      };
    });
  };

  const handleToggleCalcTopic = (id: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.calcChecklist[id];
      return {
        ...prev,
        calcChecklist: { ...prev.calcChecklist, [id]: nextVal },
        xp: nextVal ? prev.xp + 10 : prev.xp,
      };
    });
  };

  const handleOpenInCalcLab = (nextState: CalcLabState) => {
    setCalcLabState({ ...nextState });
    setActiveSubject("calc1");
    setCalcSection("lab");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCalcEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.calcWatchedEpisodes.includes(episodeId)) return prev;
      return {
        ...prev,
        calcWatchedEpisodes: [...prev.calcWatchedEpisodes, episodeId],
        xp: prev.xp + 30,
      };
    });
  };

  const handleToggleCalcWatched = (episodeId: string) => {
    updateProgress((prev) => {
      const exists = prev.calcWatchedEpisodes.includes(episodeId);
      return {
        ...prev,
        calcWatchedEpisodes: exists
          ? prev.calcWatchedEpisodes.filter((id) => id !== episodeId)
          : [...prev.calcWatchedEpisodes, episodeId],
        xp: exists ? prev.xp : prev.xp + 30,
      };
    });
  };

  /* ---- Física Teórica 1 Handlers ---- */
  const handleFisEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.fisWatchedEpisodes.includes(episodeId)) return prev;
      return {
        ...prev,
        fisWatchedEpisodes: [...prev.fisWatchedEpisodes, episodeId],
        xp: prev.xp + 30,
      };
    });
  };

  const handleToggleFisTopic = (id: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.fisChecklist[id];
      return {
        ...prev,
        fisChecklist: { ...prev.fisChecklist, [id]: nextVal },
        xp: nextVal ? prev.xp + 10 : prev.xp,
      };
    });
  };

  const handleToggleFisExamQuestion = (qId: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.fisExamChecklist[qId];
      return {
        ...prev,
        fisExamChecklist: { ...prev.fisExamChecklist, [qId]: nextVal },
        xp: nextVal ? prev.xp + 20 : prev.xp,
      };
    });
  };

  const handleOpenInPhysicsLab = (nextState: PhysicsLabState) => {
    setFisLabState({ ...nextState });
    setActiveSubject("fis1");
    setFisSection("lab");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleJumpToPhysicsEpisode = (episodeId: string) => {
    setFisInitialEpisodeId(episodeId);
    setActiveSubject("fis1");
    setFisSection("videos");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
  const updatePrefs = (patch: Partial<UserProgress["preferences"]>) => {
    updateProgress((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const handleLoadPreset = (preset: ScenePreset) => {
    sfx.click();
    setActivePresetId(preset.id);
    setPoints(preset.points.map((p) => ({ ...p })));
    setSegments(preset.segments.map((s) => ({ ...s })));
    setShowBisectors(Boolean(preset.showBisectors));
    setFoldAngle(0);
    setSpotlight(null);
  };

  const handleExecuteDirector = (cmd: TutorDirectorCommand) => {
    setSection("lab");

    if (cmd.presetId) {
      const preset = SCENE_PRESETS.find((p) => p.id === cmd.presetId);
      if (preset) {
        setActivePresetId(preset.id);
        setPoints(preset.points.map((p) => ({ ...p })));
        setSegments(preset.segments.map((s) => ({ ...s })));
        setShowBisectors(Boolean(preset.showBisectors));
      }
    } else if (cmd.points && cmd.points.length > 0) {
      setActivePresetId(null);
      const nextPts: GDPoint[] = cmd.points.slice(0, 5).map((p, idx) => ({
        id: `dir-${idx}-${p.label}`,
        label: p.label || String.fromCharCode(65 + idx),
        x: Math.max(-5, Math.min(5, p.x)),
        y: Math.max(-5, Math.min(5, p.y)),
        z: Math.max(-5, Math.min(5, p.z)),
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
    if (typeof cmd.showXYZ === "boolean") {
      updatePrefs({ showXYZ: cmd.showXYZ });
    }
    if (typeof cmd.foldAngle === "number") {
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
  };

  const handleOpenInLab = (payload: {
    points: GDPoint[];
    segments: GDSegment[];
    foldAngle: number;
    showBisectors?: boolean;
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
      return {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((l) => l !== id)
          : [...prev.completedLessons, id],
        xp: exists ? prev.xp : prev.xp + 25,
      };
    });
  };

  const handleEpisodeWatched = (id: string) => {
    updateProgress((prev) => {
      if (prev.watchedEpisodes.includes(id)) return prev;
      return {
        ...prev,
        watchedEpisodes: [...prev.watchedEpisodes, id],
        xp: prev.xp + 25,
      };
    });
  };

  const handleGdListEpisodeWatched = (episodeId: string) => {
    updateProgress((prev) => {
      if (prev.gdListWatchedEpisodes.includes(episodeId)) return prev;
      return {
        ...prev,
        gdListWatchedEpisodes: [...prev.gdListWatchedEpisodes, episodeId],
        xp: prev.xp + 25,
      };
    });
  };

  const handleToggleGdEpuraPoint = (ptId: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.gdEpuraChecklist[ptId];
      return {
        ...prev,
        gdEpuraChecklist: { ...prev.gdEpuraChecklist, [ptId]: nextVal },
        xp: nextVal ? prev.xp + 15 : prev.xp,
      };
    });
  };

  const handleToggleUerjItem = (key: string) => {
    updateProgress((prev) => {
      const nextVal = !prev.uerjChecklist[key];
      return {
        ...prev,
        uerjChecklist: { ...prev.uerjChecklist, [key]: nextVal },
        xp: nextVal ? prev.xp + 15 : prev.xp,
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
      return {
        ...prev,
        xp: prev.xp + xpEarned,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (correct ? 1 : 0),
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

  const openDrawer = (tab: "tutor" | "profile" | "settings") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const rank = getMasteryRank(progress.xp);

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
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center animate-pulse">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display text-sm font-bold text-ink-900 dark:text-white">
              ExatasLab · UERJ
            </div>
            <div className="font-mono text-[11px] text-ink-500 dark:text-slate-400">
              Verificando sessão no banco de dados...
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

  if (activeSubject === "hub") {
    return (
      <>
        <SubjectPortal
          dark={dark}
          onToggleTheme={() => updatePrefs({ theme: dark ? "atelier" : "blueprint" })}
          progress={progress}
          authUser={authUser}
          authNotice={authNotice}
          onDismissAuthNotice={() => setAuthNotice(null)}
          onOpenWhitelistModal={() => setWhitelistModalOpen(true)}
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
          onSelectFis1={(sec = "videos", episodeId) => {
            setActiveSubject("fis1");
            setFisSection(sec);
            if (episodeId) setFisInitialEpisodeId(episodeId);
          }}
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

  const headerEmblemClass =
    activeSubject === "fis1"
      ? "bg-orange-500 text-white"
      : activeSubject === "calc1"
        ? "bg-lt dark:bg-teal-400 text-white dark:text-blueprint-950"
        : "bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-blueprint-950";

  const headerBadgeClass =
    activeSubject === "fis1"
      ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
      : activeSubject === "calc1"
        ? "bg-lt/15 text-lt dark:bg-teal-950 dark:text-teal-300"
        : "bg-ph-light text-ph dark:bg-sky-950 dark:text-sky-300";

  return (
    <div className="min-h-screen drafting-bg flex flex-col">
      {/* ---- TOP STUDIO HEADER (Adapted for Desktop & Compact Mobile) ---- */}
      <header className="sticky top-0 z-30 border-b border-paper-300/90 dark:border-blueprint-800 bg-paper-50/90 dark:bg-blueprint-950/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 2xl:px-6 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-2.5">
          {/* Brand Emblem + Hub / Subject Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setActiveSubject("hub");
              }}
              className="flex items-center gap-2 text-left group shrink-0"
              title="Voltar ao Menu de Disciplinas"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition ${headerEmblemClass}`}>
                {activeSubject === "fis1" ? (
                  <Atom className="w-5 h-5" />
                ) : activeSubject === "calc1" ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <Compass className="w-5 h-5" />
                )}
              </div>
              <div className="shrink-0">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="font-display text-lg font-bold leading-none text-ink-900 dark:text-white">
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
                    ? "Bolt · Derivação · Movimento 2D"
                    : activeSubject === "calc1"
                      ? "Lista 1 · Funções · Derivadas"
                      : "Geometria Descritiva 3D ⇄ Épura 2D"}
                </div>
              </div>
            </button>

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
                    ? "bg-paper-50 dark:bg-blueprint-700 text-ink-900 dark:text-white shadow-xs"
                    : "text-ink-500 dark:text-slate-400 hover:text-ink-900"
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
                    ? "bg-paper-50 dark:bg-blueprint-700 text-lt dark:text-teal-300 shadow-xs"
                    : "text-ink-500 dark:text-slate-400 hover:text-ink-900"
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
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-ink-500 dark:text-slate-400 hover:text-ink-900"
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
              title={
                dark ? "Mudar para Atelier Claro" : "Mudar para Blueprint Noturno"
              }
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
              title="Ajustes de Notação, Voz e API"
              aria-label="Ajustes"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* ExatasLab User Account Menu + Whitelist Admin */}
            <UserAccountMenu
              user={authUser}
              compact
              onOpenWhitelistModal={() => setWhitelistModalOpen(true)}
              onLogout={handleLogout}
            />

            {/* Live Professor Chat Sidebar Toggle */}
            <button
              type="button"
              data-live-chat-toggle
              onClick={() => setLiveChatOpen((v) => !v)}
              className={`relative inline-flex items-center gap-2 p-1 2xl:pl-1 2xl:pr-3 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 transition ${
                liveChatOpen
                  ? "border-ph bg-ph text-white shadow-sm"
                  : "border-ph/30 bg-ph-light/80 dark:bg-sky-950/60 hover:bg-ph-light text-ph dark:text-sky-300"
              }`}
              title="Abrir/fechar Chat ao Vivo com o Professor"
              aria-label="Abrir ou fechar Chat ao Vivo com o Professor"
            >
              <ProfessorAvatar professor="monge" size="sm" className="w-7 h-7 shrink-0" />
              <span className="hidden 2xl:inline whitespace-nowrap">
                {liveChatOpen ? "Chat ao Vivo ●" : "Chat ao Vivo"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Subject Switcher Strip */}
        <div className="md:hidden border-t border-paper-200 dark:border-blueprint-800 px-3 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setActiveSubject("hub");
            }}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper-200/80 dark:bg-blueprint-900 text-[11px] font-bold text-ink-700 dark:text-slate-300"
          >
            <LayoutGrid className="w-3 h-3" /> Hub
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setActiveSubject("gd");
            }}
            className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
              activeSubject === "gd"
                ? "bg-ph text-white"
                : "bg-paper-100 dark:bg-blueprint-900 text-ink-600 dark:text-slate-300"
            }`}
          >
            GD
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setActiveSubject("calc1");
            }}
            className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
              activeSubject === "calc1"
                ? "bg-lt text-white"
                : "bg-paper-100 dark:bg-blueprint-900 text-ink-600 dark:text-slate-300"
            }`}
          >
            Cálculo 1
          </button>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setActiveSubject("fis1");
            }}
            className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
              activeSubject === "fis1"
                ? "bg-orange-500 text-white"
                : "bg-paper-100 dark:bg-blueprint-900 text-ink-600 dark:text-slate-300"
            }`}
          >
            Física 1
          </button>
        </div>
      </header>

      {/* ---- MAIN CONTENT WORKSPACE + DOCKED LIVE PROFESSOR SIDEBAR ---- */}
      <div className="flex-1 max-w-[1620px] w-full mx-auto px-3 sm:px-6 pt-4 pb-24 lg:pb-10 flex items-start gap-4">
        <main className="flex-1 min-w-0 space-y-4">
          {/* Welcome / Quick-Start Banner (Dismissible, GD Lab only) */}
          {activeSubject === "gd" && showIntroTip && section === "lab" && (
            <div className="rounded-2xl border border-ph/25 bg-gradient-to-r from-paper-50 via-ph-light/50 to-paper-50 dark:from-blueprint-900 dark:via-sky-950/40 dark:to-blueprint-900 p-3.5 sm:p-4 shadow-draft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-ph/15 text-ph dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs sm:text-sm font-extrabold text-ink-900 dark:text-white">
                    Sua Aula 1 da UERJ em 3D + Épura ao vivo!
                  </div>
                  <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
                    Arraste <strong className="text-pv">A&apos;</strong> ou{" "}
                    <strong className="text-ph">A</strong> na Épura 2D, gire o espaço 3D ou abra a{" "}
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
                  onClick={() => setShowIntroTip(false)}
                  className="p-1.5 rounded-lg text-ink-500 hover:bg-paper-200 dark:hover:bg-blueprint-800"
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
              dark={dark}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
              spotlight={spotlight}
              onClearSpotlight={() => setSpotlight(null)}
              cameraCommand={cameraCommand}
              sidebarOpen={liveChatOpen}
              onSaveSnapshot={handleSaveSnapshot}
              activePresetId={activePresetId}
              onLoadPreset={handleLoadPreset}
            />
          )}

          {activeSubject === "gd" && section === "epura_list" && (
            <GdEpuraListView
              watchedEpisodes={progress.gdListWatchedEpisodes}
              epuraChecklist={progress.gdEpuraChecklist}
              onEpisodeWatched={handleGdListEpisodeWatched}
              onCheckpointXp={(xp, topicKey, isCorrect) =>
                handleRecordAnswer(topicKey, isCorrect, xp)
              }
              onTogglePoint={handleToggleGdEpuraPoint}
              onOpenInLab={handleOpenInLab}
              onJumpToPracticeList={() => {
                setGdPracticeInitialTab("epura_list");
                setSection("practice");
              }}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "gd" && section === "lessons" && (
            <LessonsView
              dark={dark}
              completedLessons={progress.completedLessons}
              watchedEpisodes={progress.watchedEpisodes}
              onEpisodeWatched={handleEpisodeWatched}
              onCheckpointXp={(xp, topicKey, isCorrect) =>
                handleRecordAnswer(topicKey, isCorrect, xp)
              }
              onToggleComplete={handleToggleLesson}
              onOpenInLab={handleOpenInLab}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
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
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "gd" && section === "kit" && (
            <DrawingKitView
              dark={dark}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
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
              onCheckpointXp={(xp, topicKey, isCorrect) =>
                handleRecordAnswer(topicKey, isCorrect, xp)
              }
              onOpenInCalcLab={handleOpenInCalcLab}
              onJumpToPhysicsEpisode={handleJumpToPhysicsEpisode}
            />
          )}

          {activeSubject === "calc1" && calcSection === "lab" && (
            <CalcLabStudio
              state={calcLabState}
              setState={setCalcLabState}
              dark={dark}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "calc1" && calcSection === "lessons" && (
            <CalcLessonsView
              completedLessons={progress.calcCompletedLessons}
              watchedEpisodes={progress.calcWatchedEpisodes}
              initialTab={calcLessonsTab}
              onToggleComplete={handleToggleCalcLesson}
              onEpisodeWatched={handleCalcEpisodeWatched}
              onToggleEpisodeWatched={handleToggleCalcWatched}
              onCheckpointXp={(xp, topicKey, isCorrect) =>
                handleRecordAnswer(topicKey, isCorrect, xp)
              }
              onOpenInCalcLab={handleOpenInCalcLab}
              onJumpToPhysicsEpisode={handleJumpToPhysicsEpisode}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "calc1" && calcSection === "practice" && (
            <CalcPracticeArena
              xp={progress.xp}
              streak={progress.streak}
              onRecordAnswer={handleRecordAnswer}
              onOpenInCalcLab={handleOpenInCalcLab}
            />
          )}

          {activeSubject === "calc1" && calcSection === "syllabus" && (
            <CalcSyllabusView
              checklist={progress.calcChecklist}
              onToggleTopic={handleToggleCalcTopic}
            />
          )}

          {/* ==== FÍSICA TEÓRICA 1 ==== */}
          {activeSubject === "fis1" && fisSection === "videos" && (
            <PhysicsMotionVideoPlayer
              watchedEpisodes={progress.fisWatchedEpisodes}
              initialEpisodeId={fisInitialEpisodeId}
              onEpisodeWatched={handleFisEpisodeWatched}
              onCheckpointXp={(xp, topicKey, isCorrect) =>
                handleRecordAnswer(topicKey, isCorrect, xp)
              }
              onOpenInPhysicsLab={handleOpenInPhysicsLab}
              onJumpToCalcQ05={handleJumpToCalcQ05}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "fis1" && fisSection === "exam_lists" && (
            <PhysicsExamListsView
              checklist={progress.fisExamChecklist}
              onToggleQuestion={handleToggleFisExamQuestion}
              onOpenInPhysicsLab={handleOpenInPhysicsLab}
            />
          )}

          {activeSubject === "fis1" && fisSection === "lab" && (
            <PhysicsLabStudio
              state={fisLabState}
              setState={setFisLabState}
              voice={voice}
              voiceRate={progress.preferences.voiceRate}
              customApiKey={progress.preferences.customGeminiKey}
              ttsModelTier={progress.preferences.ttsModelTier}
            />
          )}

          {activeSubject === "fis1" && fisSection === "practice" && (
            <PhysicsPracticeArena
              xp={progress.xp}
              streak={progress.streak}
              onRecordAnswer={handleRecordAnswer}
              onOpenInPhysicsLab={handleOpenInPhysicsLab}
            />
          )}

          {activeSubject === "fis1" && fisSection === "guide" && (
            <PhysicsGuideView
              checklist={progress.fisChecklist}
              onToggleTopic={handleToggleFisTopic}
            />
          )}
        </main>

        {/* DOCKED LIVE PROFESSOR CHAT SIDEBAR */}
        <LiveProfessorSidebar
          open={liveChatOpen}
          onClose={() => setLiveChatOpen(false)}
          subject={
            activeSubject === "fis1"
              ? "fis1"
              : activeSubject === "calc1"
                ? "calc1"
                : "gd"
          }
          contextPoints={points}
          onExecuteDirector={handleExecuteDirector}
          voice={voice}
          voiceRate={progress.preferences.voiceRate}
          customApiKey={progress.preferences.customGeminiKey}
          ttsModelTier={progress.preferences.ttsModelTier}
        />
      </div>

      {/* ---- MOBILE-ONLY NATIVE BOTTOM TAB BAR (5 SLOTS PER DISCIPLINE) ---- */}
      <nav
        aria-label="Navegação principal mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-paper-300 dark:border-blueprint-800 bg-paper-50/95 dark:bg-blueprint-950/95 backdrop-blur-md shadow-sheet safe-pb"
      >
        <div className="grid grid-cols-5 px-1 pt-1.5 pb-1">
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

      {/* ---- TUTOR, PROGRESS & SETTINGS DRAWER ---- */}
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
          setProgress(DEFAULT_PROGRESS);
          saveProgress(DEFAULT_PROGRESS, authUser?.sub);
        }}
        voice={voice}
      />

      {authUser.role === "admin" && (
        <WhitelistManagerModal
          open={whitelistModalOpen}
          onClose={() => setWhitelistModalOpen(false)}
        />
      )}
    </div>
  );
}
