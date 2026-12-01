"use client";

import React, { useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { UserProgress } from "@/lib/storage";
import { CATALOG_META } from "@/lib/catalog-meta";
import { UserAccountMenu } from "./auth/UserAccountMenu";
import { ExatasLabMark } from "./ExatasLabMark";
import { sfx } from "@/lib/sfx";
import { formatVideoTime } from "./video/useUnifiedVideoEngine";
import {
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Compass,
  Film,
  FlaskConical,
  GraduationCap,
  History,
  Link2,
  Moon,
  Ruler,
  Sun,
  TrendingUp,
  Users,
} from "lucide-react";

interface SubjectPortalProps {
  dark: boolean;
  onToggleTheme: () => void;
  progress: UserProgress;
  authUser: AuthUser;
  authNotice: string | null;
  onDismissAuthNotice: () => void;
  onOpenWhitelistModal: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  onLogout: () => Promise<void>;
  onSelectGD: (section?: "lab" | "lessons" | "epura_list" | "practice" | "kit") => void;
  onSelectCalc1: (
    section?: "lab" | "list" | "lessons" | "practice" | "syllabus",
    lessonsTab?: "videos" | "list" | "guide",
    listEpisodeId?: string
  ) => void;
  onSelectFis1: (
    section?: "videos" | "exam_lists" | "lab" | "practice" | "guide",
    episodeId?: string
  ) => void;
  onResumeLastVisit?: () => void;
}

const SUBJECT_BADGE: Record<"gd" | "calc1" | "fis1", { name: string; colorClass: string }> = {
  gd: {
    name: "Geometria Descritiva",
    colorClass: "bg-ph/15 text-ph dark:bg-sky-950 dark:text-sky-300",
  },
  calc1: {
    name: "Cálculo 1",
    colorClass: "bg-lt/15 text-lt dark:bg-teal-950 dark:text-teal-300",
  },
  fis1: {
    name: "Física Teórica 1",
    colorClass: "bg-orange-500/15 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  },
};

export function SubjectPortal({
  dark,
  onToggleTheme,
  progress,
  authUser,
  authNotice,
  onDismissAuthNotice,
  onOpenWhitelistModal,
  onOpenProfile,
  onOpenSettings,
  onLogout,
  onSelectGD,
  onSelectCalc1,
  onSelectFis1,
  onResumeLastVisit,
}: SubjectPortalProps) {
  const [bridgeExpandedMobile, setBridgeExpandedMobile] = useState(false);
  const totalCalcTopics = CATALOG_META.calc1.syllabusTopicIds.length;
  const doneCalcTopics = CATALOG_META.calc1.syllabusTopicIds.filter(
    (id) => progress.calcChecklist[id]
  ).length;

  const doneGdListPoints = CATALOG_META.gd.epuraPointIds.filter(
    (id) => progress.gdEpuraChecklist?.[id]
  ).length;
  const doneGdListVideos = (progress.gdListWatchedEpisodes ?? []).length;

  const fisWatched = (progress.fisWatchedEpisodes ?? []).length;
  const fisExamDone = CATALOG_META.fis1.examQuestionIds.filter(
    (id) => progress.fisExamChecklist?.[id]
  ).length;

  const lastWatched = progress.lastWatched;
  const resumeSubject = lastWatched?.subject ?? progress.lastVisit?.subject ?? null;
  const resumeBadge = resumeSubject ? SUBJECT_BADGE[resumeSubject] : null;

  return (
    <div className="min-h-screen drafting-bg flex flex-col">
      {/* Top Hub Header */}
      <header className="sticky top-0 z-30 border-b border-paper-300/90 dark:border-blueprint-800 bg-paper-50/90 dark:bg-blueprint-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5">
            <ExatasLabMark />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-bold leading-none tracking-tight text-ink-900 dark:text-white">
                  ExatasLab
                </span>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-extrabold bg-ph-light text-ph dark:bg-sky-950 dark:text-sky-300">
                  UERJ
                </span>
              </div>
              <div className="hidden sm:block text-xs text-ink-500 dark:text-slate-400 truncate">
                Geometria Descritiva · Cálculo 1 · Física Teórica 1
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authUser.role === "admin" && (
              <button
                type="button"
                data-hub-whitelist-btn
                onClick={() => {
                  sfx.click();
                  onOpenWhitelistModal();
                }}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 text-ph dark:text-sky-300 text-xs font-extrabold transition"
                title="Gerenciar acessos"
              >
                <Users className="w-3.5 h-3.5" />
                Acessos
              </button>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300/60 dark:border-amber-800 text-bisector dark:text-amber-300 text-xs font-mono font-extrabold">
              <Award className="w-3.5 h-3.5" /> {progress.xp} XP
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-blueprint-900 text-ink-700 dark:text-slate-200 hover:bg-paper-200 dark:hover:bg-blueprint-800 transition"
              aria-label="Alternar tema"
            >
              {dark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <UserAccountMenu
              user={authUser}
              xp={progress.xp}
              onOpenProfile={onOpenProfile}
              onOpenSettings={onOpenSettings}
              onOpenWhitelistModal={onOpenWhitelistModal}
              onLogout={onLogout}
            />
          </div>
        </div>
      </header>

      {/* Main Portal Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-10 space-y-4 sm:space-y-7">
        {authNotice && (
          <div className="rounded-2xl border border-ph/30 bg-paper-50 dark:bg-blueprint-900 px-4 py-3 flex items-center justify-between gap-3 text-xs font-semibold text-ink-800 dark:text-slate-200">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={onDismissAuthNotice}
              className="text-ph dark:text-sky-400 font-bold hover:underline shrink-0"
            >
              Fechar
            </button>
          </div>
        )}

        <section className="space-y-1 sm:space-y-3 max-w-4xl">
          <h1 className="font-display text-2xl sm:text-5xl font-bold text-ink-900 dark:text-white tracking-tight leading-tight">
            {`Olá, ${authUser.username || authUser.name}`}
          </h1>
          <p className="text-xs sm:text-base text-ink-600 dark:text-slate-300 leading-relaxed">
            Escolha uma disciplina para começar.
          </p>
        </section>

        {/* Continuar Estudando Banner (Deep Resume: Episode + Timestamp + Progress %) */}
        {(lastWatched || progress.lastVisit) && resumeBadge && onResumeLastVisit && (
          <div
            data-resume-banner
            className="studio-glass-panel relative rounded-2xl border border-amber-400/60 dark:border-sky-400/30 bg-gradient-to-r from-amber-50/90 via-paper-50 to-orange-50/70 dark:from-[#121D35] dark:via-[#141F38] dark:to-orange-950/35 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-extrabold uppercase text-amber-700 dark:text-amber-300">
                    Continuar estudando
                  </span>
                  <span className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-extrabold ${resumeBadge.colorClass}`}>
                    {resumeBadge.name}
                  </span>
                  {lastWatched && (
                    <span className="font-mono text-[11px] font-bold text-ink-600 dark:text-slate-300">
                      {formatVideoTime(lastWatched.timestampSec)} / {formatVideoTime(lastWatched.durationSec)} ({lastWatched.percentWatched}%)
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-ink-900 dark:text-white truncate">
                  {lastWatched ? lastWatched.title : progress.lastVisit?.label}
                </div>
                {lastWatched && (
                  <div className="w-full max-w-md h-1.5 rounded-full bg-paper-300 dark:bg-blueprint-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 dark:bg-sky-400 rounded-full"
                      style={{ width: `${Math.max(4, lastWatched.percentWatched)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              data-resume-last-visit
              onClick={() => {
                sfx.click();
                onResumeLastVisit();
              }}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink-900 hover:bg-ink-700 dark:bg-amber-400 dark:hover:bg-amber-300 text-paper-50 dark:text-blueprint-950 text-xs font-extrabold transition shadow-sm"
            >
              Continuar agora <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Three Hero Discipline Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {/* CARD 1: GEOMETRIA DESCRITIVA */}
          <div
            data-subject-card="gd"
            className="studio-glass-panel group overflow-hidden rounded-3xl border border-paper-300 dark:border-sky-400/25 hover:border-ph/80 transition-[border-color,box-shadow] flex flex-col justify-between"
          >
            <div>
              {/* 16:9 Editorial Art Cover */}
              <div className="relative h-24 sm:h-36 w-full overflow-hidden bg-blueprint-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/gd/epura-a4-sheet.webp"
                  alt="Mesa de desenho técnico e folha A4 de Geometria Descritiva"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
                <div className="absolute top-3 right-3 font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-sky-200 backdrop-blur-sm">
                  {progress.watchedEpisodes.length + doneGdListVideos}/{CATALOG_META.gd.motionEpisodeCount + CATALOG_META.gd.epuraBlockCount} vídeos · {doneGdListPoints}/{CATALOG_META.gd.epuraPointIds.length} pts A4
                </div>
                <div className="absolute bottom-2.5 left-4 sm:bottom-3 sm:left-5 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-sky-500/20 border border-sky-300/35 text-sky-300 backdrop-blur-sm flex items-center justify-center">
                  <Compass className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="p-4 sm:p-6 pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                <div>
                  <div className="font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-ph dark:text-sky-400">
                    Disciplina 01 · Prof. André Castro (UERJ)
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white mt-0.5 sm:mt-1">
                    Geometria Descritiva
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-600 dark:text-slate-300 mt-1 sm:mt-1.5 leading-relaxed line-clamp-2 sm:line-clamp-none">
                    Laboratório 3D ↔ Épura 2D, 7 aulas motion + <strong>Lista de Épura (12 pontos · Blocos 1–3)</strong> com folha A4 guiada e simulador de diedros.
                  </p>
                </div>

                <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
                  {[
                    { label: "Lab 3D ↔ 2D", sec: "lab" as const, icon: Compass },
                    { label: "Lista de Épura (12 pts)", sec: "epura_list" as const, icon: Ruler },
                    { label: "7 Aulas Motion", sec: "lessons" as const, icon: Film },
                    { label: "Praticar & UERJ", sec: "practice" as const, icon: GraduationCap },
                    { label: "Kit de Desenho", sec: "kit" as const, icon: BookOpen },
                  ].map((pill) => {
                    const Icon = pill.icon;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onSelectGD(pill.sec);
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 hover:border-ph text-xs font-bold text-ink-700 dark:text-slate-200 transition-[border-color]"
                      >
                        <Icon className="w-3.5 h-3.5 text-ph dark:text-sky-400" />
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-1 sm:pt-2">
              <button
                type="button"
                data-enter-gd
                onClick={() => {
                  sfx.click();
                  onSelectGD("lab");
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 rounded-2xl bg-ink-900 hover:bg-ink-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-paper-50 dark:text-blueprint-950 text-xs sm:text-sm font-extrabold transition-colors"
              >
                Entrar em Geometria Descritiva <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* CARD 2: CÁLCULO 1 */}
          <div
            data-subject-card="calc1"
            className="studio-glass-panel group overflow-hidden rounded-3xl border border-paper-300 dark:border-teal-400/25 hover:border-lt/80 transition-[border-color,box-shadow] flex flex-col justify-between"
          >
            <div>
              {/* 16:9 Editorial Art Cover */}
              <div className="relative h-24 sm:h-36 w-full overflow-hidden bg-blueprint-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/calc/calc-studio-hero.webp"
                  alt="Mesa de estudos de Cálculo 1 com curvas de parábola e seno"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
                <div className="absolute top-3 right-3 font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-teal-200 backdrop-blur-sm">
                  {progress.calcWatchedEpisodes.length}/{CATALOG_META.calc1.videoEpisodeCount + CATALOG_META.calc1.listEpisodeCount} vídeos · {doneCalcTopics}/{totalCalcTopics} ementa
                </div>
                <div className="absolute bottom-2.5 left-4 sm:bottom-3 sm:left-5 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-teal-500/20 border border-teal-300/35 text-teal-300 backdrop-blur-sm flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="p-4 sm:p-6 pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                <div>
                  <div className="font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-lt dark:text-teal-400">
                    Disciplina 02 · Prof. Mateus Spezia (UERJ)
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white mt-0.5 sm:mt-1">
                    Cálculo 1 &amp; Pré-Cálculo
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-600 dark:text-slate-300 mt-1 sm:mt-1.5 leading-relaxed line-clamp-2 sm:line-clamp-none">
                    <strong>Pacote Lista 1 (Q01–Q18 em 4 blocos)</strong> com enunciados do PDF e dicas de prova + 5 vídeos de teoria, Lab de Funções e Ementa!
                  </p>
                </div>

                <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
                  {[
                    { label: "Lista 1 Resolvida (18 Q)", sec: "list" as const, tab: undefined, icon: ClipboardList },
                    { label: "Lab de Funções", sec: "lab" as const, tab: undefined, icon: TrendingUp },
                    { label: "5 Vídeos Teoria", sec: "lessons" as const, tab: "videos" as const, icon: Film },
                    { label: "Praticar", sec: "practice" as const, tab: undefined, icon: GraduationCap },
                    { label: "Ementa & Notas", sec: "syllabus" as const, tab: undefined, icon: Calendar },
                  ].map((pill) => {
                    const Icon = pill.icon;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onSelectCalc1(pill.sec, pill.tab);
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 hover:border-lt text-xs font-bold text-ink-700 dark:text-slate-200 transition-[border-color]"
                      >
                        <Icon className="w-3.5 h-3.5 text-lt dark:text-teal-400" />
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-1 sm:pt-2">
              <button
                type="button"
                data-enter-calc1
                onClick={() => {
                  sfx.click();
                  onSelectCalc1("list");
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 rounded-2xl bg-lt hover:bg-teal-700 dark:bg-teal-400 dark:hover:bg-teal-300 text-white dark:text-blueprint-950 text-xs sm:text-sm font-extrabold transition-colors"
              >
                Entrar em Cálculo 1 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* CARD 3: FÍSICA TEÓRICA 1 */}
          <div
            data-subject-card="fis1"
            className="studio-glass-panel group overflow-hidden rounded-3xl border border-orange-300/80 dark:border-orange-400/30 hover:border-orange-500 transition-[border-color,box-shadow] flex flex-col justify-between md:col-span-2 xl:col-span-1"
          >
            <div>
              {/* 16:9 Editorial Art Cover */}
              <div className="relative h-24 sm:h-36 w-full overflow-hidden bg-blueprint-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/physics/bolt-stadium.webp"
                  alt="Pista olímpica dos 100 metros rasos de Física Teórica 1"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
                <div className="absolute top-3 right-3 font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-slate-950/85 border border-orange-400/35 text-orange-300 backdrop-blur-sm">
                  {fisWatched}/{CATALOG_META.fis1.videoEpisodeCount} vídeos · {fisExamDone}/{CATALOG_META.fis1.examQuestionIds.length} P1/P2
                </div>
                <div className="absolute bottom-2.5 left-4 sm:bottom-3 sm:left-5 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-orange-500/25 border border-orange-300/40 text-orange-300 backdrop-blur-sm flex items-center justify-center">
                  <Atom className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              </div>

              <div className="p-4 sm:p-6 pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                <div>
                  <div className="font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    Disciplina 03 · Aulas 1–3 + Listas P1 &amp; P2
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white mt-0.5 sm:mt-1">
                    Física Teórica 1
                  </h2>
                  <p className="text-xs sm:text-sm text-ink-600 dark:text-slate-300 mt-1 sm:mt-1.5 leading-relaxed line-clamp-2 sm:line-clamp-none">
                    <strong>Usain Bolt 100m (9,58s)</strong>, Triângulo de Pascal, <strong>derivação bem mastigada</strong>, Movimento 2D (&ldquo;Top 10&rdquo;), Simulador e 33 questões das Listas P1/P2!
                  </p>
                </div>

                <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
                  {[
                    { label: "9 Aulas Motion", sec: "videos" as const, icon: Film },
                    { label: "Listas P1 & P2 (33 Q)", sec: "exam_lists" as const, icon: ClipboardList },
                    { label: "Lab Bolt & Derivada", sec: "lab" as const, icon: FlaskConical },
                    { label: "Praticar & Simulado", sec: "practice" as const, icon: GraduationCap },
                    { label: "Guia de Bolso", sec: "guide" as const, icon: BookOpen },
                  ].map((pill) => {
                    const Icon = pill.icon;
                    return (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onSelectFis1(pill.sec);
                        }}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 hover:border-orange-500 text-xs font-bold text-ink-700 dark:text-slate-200 transition-[border-color]"
                      >
                        <Icon className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-1 sm:pt-2">
              <button
                type="button"
                data-enter-fis1
                onClick={() => {
                  sfx.click();
                  onSelectFis1("videos");
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white text-xs sm:text-sm font-extrabold transition-colors shadow-sm"
              >
                Entrar em Física Teórica 1 <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Pedagogical Mastery & Weak-Topic Review */}
        {(() => {
          const attempted = Object.entries(progress.topicStats ?? {})
            .filter(([, s]) => s.attempts > 0)
            .map(([topicKey, s]) => ({
              topicKey,
              correct: s.correct,
              attempts: s.attempts,
              pct: Math.round((s.correct / s.attempts) * 100),
            }))
            .sort((a, b) => a.pct - b.pct);
          if (attempted.length === 0 && (progress.recentMistakes?.length ?? 0) === 0) {
            return null;
          }
          const weakest = attempted[0];
          return (
            <section
              data-mastery-panel
              className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50/95 dark:bg-blueprint-900 p-5 shadow-draft space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-ph dark:text-sky-300">
                    Diagnóstico Pedagógico
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-ink-900 dark:text-white">
                    Domínio por assunto &amp; Foco de revisão
                  </h3>
                </div>
                {weakest && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      if (weakest.topicKey.startsWith("fis_")) onSelectFis1("practice");
                      else if (
                        weakest.topicKey.startsWith("calc_") ||
                        weakest.topicKey.startsWith("precalc_")
                      ) {
                        onSelectCalc1("practice");
                      } else {
                        onSelectGD("practice");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ph hover:bg-ph-dark dark:bg-sky-500 dark:text-blueprint-950 text-white text-xs font-extrabold transition"
                  >
                    <GraduationCap className="w-3.5 h-3.5" /> Revisar {weakest.topicKey.replace(/_/g, " ")} ({weakest.pct}%)
                  </button>
                )}
              </div>
              {attempted.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {attempted.slice(0, 4).map((t) => (
                    <div
                      key={t.topicKey}
                      className="rounded-2xl border border-paper-200 dark:border-blueprint-800 bg-paper-100/70 dark:bg-blueprint-950 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                        <span className="text-ink-700 dark:text-slate-200 truncate">
                          {t.topicKey.replace(/_/g, " ")}
                        </span>
                        <span
                          className={
                            t.pct >= 75
                              ? "text-emerald-600 dark:text-emerald-300"
                              : t.pct >= 50
                                ? "text-amber-600 dark:text-amber-300"
                                : "text-pv dark:text-red-300"
                          }
                        >
                          {t.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-paper-200 dark:bg-blueprint-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            t.pct >= 75
                              ? "bg-emerald-500"
                              : t.pct >= 50
                                ? "bg-amber-400"
                                : "bg-pv"
                          }`}
                          style={{ width: `${t.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })()}

        {/* Interdisciplinary Bridge Card: Calc 1 Q05 <-> Physics 1 EP. 03 (Collapsible on mobile) */}
        <section
          data-interdisciplinary-bridge
          className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50/95 dark:bg-blueprint-900 p-4 sm:p-6 shadow-draft flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-lt/20 to-orange-500/20 border border-paper-300 dark:border-blueprint-700 flex items-center justify-center shrink-0 text-ink-900 dark:text-white">
              <Link2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                  Cálculo 1 ↔ Física Teórica 1
                </div>
                <button
                  type="button"
                  onClick={() => setBridgeExpandedMobile((v) => !v)}
                  className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-ph dark:text-sky-400 shrink-0"
                >
                  {bridgeExpandedMobile ? "Ocultar" : "Ver ponte"}
                  {bridgeExpandedMobile ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <h3 className="font-display text-sm sm:text-lg font-bold text-ink-900 dark:text-white leading-snug">
                O quociente [f(x + h) − f(x)] / h da Lista 1 é a velocidade instantânea da Aula 2
              </h3>
              <p
                className={`${
                  bridgeExpandedMobile ? "block" : "hidden sm:block"
                } text-xs text-ink-600 dark:text-slate-300 leading-relaxed max-w-3xl`}
              >
                Em Cálculo 1 (<strong>Q. 05</strong>) você expande e cancela o <code className="font-mono font-bold">h</code> do denominador; em Física Teórica 1 (<strong>EP. 03</strong>) você faz a mesma conta trocando <code className="font-mono font-bold">x</code> por <code className="font-mono font-bold">t</code> e levando <code className="font-mono font-bold">Δt → 0</code> em <code className="font-mono font-bold">x(t) = t³</code>.
              </p>
            </div>
          </div>

          <div
            className={`${
              bridgeExpandedMobile ? "flex" : "hidden sm:flex"
            } flex-wrap items-center gap-2 shrink-0`}
          >
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onSelectCalc1("list", undefined, "list-q05");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lt hover:opacity-90 text-white text-xs font-extrabold transition"
            >
              <ClipboardList className="w-3.5 h-3.5" /> Abrir Cálculo 1 · Q. 05
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onSelectFis1("videos", "fis-ep03");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold transition"
            >
              <Atom className="w-3.5 h-3.5" /> Abrir Física 1 · EP. 03
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
