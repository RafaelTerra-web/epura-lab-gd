"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CALC_LIST_BLOCKS,
  CALC_LIST_EPISODES,
  CalcListBlockId,
  resolveCalcListLabMoment,
} from "@/lib/calc-list-episodes";
import { CalcLabState } from "@/lib/calc-math";
import { CalcListSceneCanvas } from "./CalcListScenes";
import { LipSyncMascot } from "@/components/LipSyncMascot";
import { InteractivePauseCard } from "@/components/video/InteractivePauseCard";
import { useCheckpointController } from "@/components/video/useCheckpointController";
import { useVideoControlsFSM } from "@/components/video/useVideoControlsFSM";
import { useFullscreenOrientation } from "@/components/video/useFullscreenOrientation";
import {
  formatVideoTime,
  type SharedPlayerPrefsProps,
  type UnifiedEpisodeDescriptor,
  useUnifiedVideoEngine,
} from "@/components/video/useUnifiedVideoEngine";
import { VideoStageOverlay } from "@/components/video/VideoStageOverlay";
import { VideoPlayerControls } from "@/components/video/VideoPlayerControls";
import { sfx } from "@/lib/sfx";
import styles from "@/components/MotionVideoPlayer.module.css";
import {
  Atom,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Filter,
  Lightbulb,
  Play,
  TrendingUp,
} from "lucide-react";

interface CalcListVideoPlayerProps extends SharedPlayerPrefsProps {
  watchedEpisodes?: string[];
  initialEpisodeId?: string | null;
  onEpisodeWatched?: (episodeId: string) => void;
  onToggleWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onOpenInCalcLab: (state: CalcLabState) => void;
  onJumpToPhysicsEpisode?: (episodeId: string) => void;
}

const CALC_LIST_DESCRIPTORS: UnifiedEpisodeDescriptor[] = CALC_LIST_EPISODES.map((ep) => ({
  id: ep.id,
  title: ep.title,
  number: ep.number,
  audioSrc: ep.audioSrc,
  defaultDurationSec: ep.scenes[ep.scenes.length - 1]?.endSec ?? 180,
  scenes: ep.scenes,
}));

const EPISODE_INDEX_BY_ID = new Map<string, number>(
  CALC_LIST_EPISODES.map((ep, idx) => [ep.id, idx])
);

export function CalcListVideoPlayer({
  watchedEpisodes = [],
  initialEpisodeId,
  onEpisodeWatched,
  onToggleWatched,
  onCheckpointXp,
  onOpenInCalcLab,
  onJumpToPhysicsEpisode,
  videoPrefs,
  onUpdateVideoPrefs,
  savedVideoProgress,
  onVideoProgressSave,
  completedCheckpoints,
  onPlaybackContextChange,
  seekCommand,
  onSeekCommandConsumed,
  onAskProfessorAboutMoment,
}: CalcListVideoPlayerProps) {
  const [blockFilter, setBlockFilter] = useState<"all" | CalcListBlockId>("all");
  const [onlyPending, setOnlyPending] = useState(false);
  const [showStatement, setShowStatement] = useState(true);
  const playerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifySeekRef = useRef<(sec: number) => void>(() => {});
  const checkpointActiveRef = useRef(false);

  const engine = useUnifiedVideoEngine({
    playerId: "calc_list",
    episodes: CALC_LIST_DESCRIPTORS,
    timingsUrl: "/audio/calc-list/timings.json",
    initialEpisodeId,
    onEpisodeWatched,
    videoPrefs,
    onUpdateVideoPrefs,
    savedVideoProgress,
    onVideoProgressSave,
    completedCheckpoints,
    onPlaybackContextChange,
    seekCommand,
    onSeekCommandConsumed,
    checkpointActiveRef,
    onNotifySeek: (sec) => notifySeekRef.current(sec),
  });

  useEffect(() => {
    if (initialEpisodeId) {
      setBlockFilter("all");
      setOnlyPending(false);
    }
  }, [initialEpisodeId]);

  const baseEp = CALC_LIST_EPISODES[engine.epIndex] ?? CALC_LIST_EPISODES[0];
  const rawScene = baseEp.scenes[engine.sceneIndex] ?? baseEp.scenes[0];
  const activeMoment = useMemo(
    () => resolveCalcListLabMoment(baseEp, rawScene),
    [baseEp, rawScene]
  );

  const filteredEpisodes = useMemo(() => {
    return CALC_LIST_EPISODES.filter((ep) => {
      if (blockFilter !== "all" && ep.blockId !== blockFilter) return false;
      if (onlyPending && watchedEpisodes.includes(ep.id)) return false;
      return true;
    });
  }, [blockFilter, onlyPending, watchedEpisodes]);

  const cpCtrl = useCheckpointController({
    episodeId: baseEp.id,
    scenes: engine.scenes,
    currentTime: engine.currentTime,
    isPlaying: engine.isPlaying,
    pausePlayback: engine.pausePlayback,
    resumePlayback: () => void engine.startPlayback(),
    initialEnabled: videoPrefs?.checkpointsEnabled ?? true,
    onToggleEnabled: (enabled) => onUpdateVideoPrefs?.({ checkpointsEnabled: enabled }),
    completedCheckpoints,
    onCheckpointAnswer: (cp, isCorrect, xp) => {
      onCheckpointXp?.(xp, `video:${cp.episodeId}`, isCorrect, cp.id);
    },
  });

  notifySeekRef.current = cpCtrl.notifySeek;
  checkpointActiveRef.current = Boolean(cpCtrl.activeCheckpoint);

  const fs = useFullscreenOrientation(playerRef);

  const fsm = useVideoControlsFSM({
    isPlaying: engine.isPlaying,
    isFullscreen: fs.isFullscreen,
    isScrubbing,
    menuOpen,
    checkpointActive: Boolean(cpCtrl.activeCheckpoint),
    upNextVisible: engine.upNextVisible,
    onTogglePlay: () => void engine.togglePlay(),
    onSeekRelative: engine.seekRelative,
    onToggleFullscreen: () => void fs.toggleFullscreen(),
  });

  const { bindKeyboardShortcuts, handleAudioPause, handleAudioEnded, handleAudioLoadedMetadata } = engine;
  const { isFullscreen, toggleFullscreen, exitFullscreen } = fs;
  const { revealControls } = fsm;

  useEffect(() => {
    return bindKeyboardShortcuts({
      isFullscreen,
      onToggleFullscreen: () => void toggleFullscreen(),
      onExitCssFullscreen: () => void exitFullscreen(),
      onRevealControls: () => revealControls(false),
    });
  }, [bindKeyboardShortcuts, exitFullscreen, isFullscreen, revealControls, toggleFullscreen]);

  const listWatchedCount = CALC_LIST_EPISODES.filter((ep) =>
    watchedEpisodes.includes(ep.id)
  ).length;
  const progressPct = Math.round((listWatchedCount / CALC_LIST_EPISODES.length) * 100);
  const activeBlock = CALC_LIST_BLOCKS.find((b) => b.id === baseEp.blockId);
  const isCurrentWatched = watchedEpisodes.includes(baseEp.id);

  const handleAskProfessor = useCallback(async () => {
    if (fs.isFullscreen) await fs.exitFullscreen();
    onAskProfessorAboutMoment?.();
  }, [fs, onAskProfessorAboutMoment]);

  return (
    <div className="space-y-4">
      {/* LISTA 1 COMMAND HEADER + BLOCK FILTERS */}
      <div className="relative overflow-hidden rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/illustrations/calc/calc-studio-hero.webp"
          alt=""
          draggable={false}
          className="hidden sm:block absolute right-0 top-0 h-full w-2/5 object-cover opacity-15 dark:opacity-25 pointer-events-none [mask-image:linear-gradient(to_left,black,transparent)]"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lt/15 text-lt dark:text-teal-300 font-mono text-[11px] font-extrabold">
              <BookOpenCheck className="w-3.5 h-3.5" /> LISTA 1 OFICIAL (CDI I · STEWART 8ª ED. §§ 1.1–1.2)
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white mt-1">
              Pacote de Aulas: Resolução Completa Q01–Q18
            </h2>
            <p className="text-xs text-ink-600 dark:text-slate-300 mt-0.5">
              Todas as 18 questões resolvidas passo a passo em vídeo, organizadas em 4 blocos temáticos com o enunciado oficial do PDF, dica de prova e sincronia com o Lab de Funções.
            </p>
          </div>

          <div className="min-w-[205px] px-3.5 py-2.5 rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono font-extrabold">
              <span className="text-lt dark:text-teal-300">
                {listWatchedCount}/{CALC_LIST_EPISODES.length} dominadas
              </span>
              <span className="text-ink-500 dark:text-slate-400">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-paper-200 dark:bg-blueprint-800 overflow-hidden">
              <div
                className="h-full bg-lt dark:bg-teal-400 transition-all duration-500 rounded-full"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5 Block Filter Chips + Pending Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-calc-block-filter="all"
              onClick={() => {
                sfx.click();
                setBlockFilter("all");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                blockFilter === "all"
                  ? "bg-ink-900 text-paper-50 dark:bg-sky-500 dark:text-blueprint-950 shadow-sm"
                  : "bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 text-ink-700 dark:text-slate-200 hover:border-lt"
              }`}
            >
              Todas ({CALC_LIST_EPISODES.length})
            </button>
            {CALC_LIST_BLOCKS.map((blk) => {
              const count = CALC_LIST_EPISODES.filter((e) => e.blockId === blk.id).length;
              const active = blockFilter === blk.id;
              return (
                <button
                  key={blk.id}
                  type="button"
                  data-calc-block-filter={blk.id}
                  onClick={() => {
                    sfx.click();
                    setBlockFilter(blk.id);
                    const firstInBlk = CALC_LIST_EPISODES.findIndex((e) => e.blockId === blk.id);
                    if (firstInBlk >= 0 && baseEp.blockId !== blk.id) {
                      engine.selectEpisode(firstInBlk);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    active
                      ? "bg-lt text-white dark:bg-teal-400 dark:text-blueprint-950 shadow-sm"
                      : "bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 text-ink-700 dark:text-slate-200 hover:border-lt"
                  }`}
                >
                  {blk.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-calc-pending-toggle
            onClick={() => {
              sfx.click();
              setOnlyPending((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
              onlyPending
                ? "bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-800 dark:text-amber-300"
                : "bg-paper-100 dark:bg-blueprint-950 border-paper-300 dark:border-blueprint-800 text-ink-600 dark:text-slate-300"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            {onlyPending ? "Mostrando só pendentes" : "Só pendentes"}
          </button>
        </div>
      </div>

      <section
        data-calc-list-video-section
        className="grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-4 items-start"
      >
        {/* LEFT: 16:9 VIDEO STAGE + GABARITO & LAB SYNC */}
        <div className="space-y-3">
          <div
            ref={playerRef}
            data-video-player
            data-fullscreen={fs.isFullscreen ? "true" : undefined}
            data-expanded={fs.isCssFullscreen ? "true" : undefined}
            data-idle-cursor={fsm.idleCursor ? "true" : undefined}
            data-checkpoint-active={cpCtrl.activeCheckpoint ? "true" : undefined}
            className={`${styles.player} text-white`}
          >
            <audio
              ref={engine.audioRef}
              src={engine.audioSrc}
              preload="metadata"
              playsInline
              onLoadedMetadata={handleAudioLoadedMetadata}
              onPause={handleAudioPause}
              onEnded={handleAudioEnded}
            />

            {/* 16:9 STAGE */}
            <div data-video-frame className={styles.frame}>
              <svg
                viewBox="0 0 960 540"
                className="w-full h-full block select-none"
                role="img"
                aria-label={`Resolução ${baseEp.number}: ${rawScene.label}`}
              >
                <defs>
                  <radialGradient id="calcListStudioBg" cx="50%" cy="35%" r="75%">
                    <stop offset="0%" stopColor="#12213D" />
                    <stop offset="100%" stopColor="#060B17" />
                  </radialGradient>
                </defs>
                <rect width="960" height="540" fill="url(#calcListStudioBg)" />
                {Array.from({ length: 19 }).map((_, i) => (
                  <line key={`clvg-${i}`} x1={i * 52} y1="0" x2={i * 52} y2="540" stroke="rgba(148,163,184,0.05)" />
                ))}
                {Array.from({ length: 11 }).map((_, i) => (
                  <line key={`clhg-${i}`} x1="0" y1={i * 52} x2="960" y2={i * 52} stroke="rgba(148,163,184,0.05)" />
                ))}
                <g>
                  <rect x="28" y="20" width="904" height="44" rx="14" fill="rgba(15,23,42,0.78)" stroke="rgba(148,163,184,0.22)" />
                  <circle cx="52" cy="42" r="5.5" fill={baseEp.themeAccent} />
                  <text x="68" y="47" fontSize="13.5" fontWeight="800" fill={baseEp.themeAccent} fontFamily="var(--font-mono), monospace">
                    LISTA 1 · {baseEp.number}
                  </text>
                  <text x="235" y="47" fontSize="14" fontWeight="700" fill="#F1F5F9">
                    {rawScene.label}
                  </text>
                  <text x="912" y="47" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
                    Cena {engine.sceneIndex + 1}/{engine.scenes.length}
                  </text>
                </g>

                <CalcListSceneCanvas episode={baseEp} scene={rawScene} t={engine.sceneT} />
              </svg>

              <div data-video-presenter className={styles.presenter}>
                <LipSyncMascot
                  mouth={engine.mouth}
                  energy={engine.energy}
                  isPlaying={engine.isPlaying}
                  label="Prof. Exatas"
                />
              </div>

              {engine.showCaptions && (
                <div className={styles.captionBand} aria-live="polite">
                  <p className={styles.caption}>{rawScene.subtitle}</p>
                </div>
              )}

              <VideoStageOverlay
                isPlaying={engine.isPlaying}
                controlsVisible={fsm.controlsVisible}
                isFullscreen={fs.isFullscreen}
                idleCursor={fsm.idleCursor}
                checkpointActive={Boolean(cpCtrl.activeCheckpoint)}
                upNextVisible={engine.upNextVisible}
                upNextProgress={engine.upNextProgress}
                nextEpisodeTitle={engine.nextEpisode?.title}
                nextEpisodeNumber={engine.nextEpisode?.number}
                accentColor={baseEp.themeAccent}
                seekFeedback={fsm.seekFeedback}
                showRotateHint={fs.showRotateHint}
                onDismissRotateHint={fs.dismissRotateHint}
                onTogglePlay={() => void engine.togglePlay()}
                onStagePointerMove={fsm.handleStagePointerMove}
                onStagePointerUp={fsm.handleStagePointerUp}
                onPlayNextEpisode={() => engine.selectEpisode(engine.epIndex + 1, true)}
                onCancelUpNext={() => engine.setUpNextVisible(false)}
                onAskProfessor={onAskProfessorAboutMoment ? handleAskProfessor : undefined}
              />
            </div>

            <VideoPlayerControls
              scenes={engine.scenes}
              sceneIndex={engine.sceneIndex}
              currentTime={engine.currentTime}
              effectiveDuration={engine.effectiveDuration}
              progress={engine.progress}
              isPlaying={engine.isPlaying}
              isFullscreen={fs.isFullscreen}
              controlsVisible={fsm.controlsVisible}
              checkpointActive={Boolean(cpCtrl.activeCheckpoint)}
              playbackRate={engine.playbackRate}
              volume={engine.volume}
              isMuted={engine.isMuted}
              showCaptions={engine.showCaptions}
              autoAdvanceNext={engine.autoAdvanceNext}
              accentColor={baseEp.themeAccent}
              checkpoints={cpCtrl.resolvedCheckpoints}
              checkpointsEnabled={cpCtrl.checkpointsEnabled}
              onTogglePlay={() => void engine.togglePlay()}
              onSeek={engine.seekToSeconds}
              onSeekRelative={engine.seekRelative}
              onPrevEpisode={() => engine.selectEpisode(engine.epIndex - 1)}
              onNextEpisode={() => engine.selectEpisode(engine.epIndex + 1)}
              onPlaybackRateChange={engine.setPlaybackRate}
              onVolumeChange={engine.setVolume}
              onToggleMute={engine.toggleMute}
              onToggleCaptions={() => engine.setShowCaptions((v) => !v)}
              onToggleAutoAdvance={engine.toggleAutoAdvance}
              onToggleCheckpoints={() => cpCtrl.setCheckpointsEnabled((v) => !v)}
              onToggleFullscreen={() => void fs.toggleFullscreen()}
              onScrubStateChange={setIsScrubbing}
              onMenuOpenChange={setMenuOpen}
              onControlsHoverChange={fsm.setHoveringControls}
              onUserInteraction={() => fsm.revealControls(false)}
            />

            {cpCtrl.activeCheckpoint && (
              <InteractivePauseCard
                checkpoint={cpCtrl.activeCheckpoint}
                accentColor={baseEp.themeAccent}
                onAnswer={cpCtrl.handleAnswer}
                onResume={cpCtrl.handleResume}
              />
            )}
          </div>

          {/* Question Summary + Official Statement + Dica de Prova + Gabarito + 1-Click Lab Sync */}
          <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 space-y-3 shadow-draft">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-extrabold text-ph dark:text-sky-400">
                  STEWART §§ 1.1–1.2 · {baseEp.number} · {activeBlock?.shortLabel ?? ""} · {baseEp.tag}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-ink-900 dark:text-white mt-0.5">
                  {baseEp.title}
                </h3>
                <p className="text-xs text-ink-500 dark:text-slate-400 mt-0.5">
                  {baseEp.subtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-calc-toggle-mastered
                  onClick={() => {
                    sfx.success();
                    if (onToggleWatched) onToggleWatched(baseEp.id);
                    else onEpisodeWatched?.(baseEp.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                    isCurrentWatched
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-paper-100 dark:bg-blueprint-950 text-ink-700 dark:text-slate-200 border-paper-300 dark:border-blueprint-700 hover:border-emerald-500"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isCurrentWatched ? "Dominada ✓" : "Marcar como dominada"}
                </button>
                <button
                  type="button"
                  data-calc-list-lab-btn
                  onClick={() => {
                    sfx.click();
                    onOpenInCalcLab(activeMoment.labState);
                  }}
                  className="shrink-0 inline-flex flex-col items-center sm:items-end justify-center px-4 py-2 rounded-xl bg-lt hover:opacity-90 text-white transition shadow-sm"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                    <TrendingUp className="w-4 h-4" /> Testar no Lab de Funções
                  </span>
                  <span className="font-mono text-[11px] text-teal-100/95 mt-0.5">
                    {activeMoment.formulaLabel}
                  </span>
                </button>
              </div>
            </div>

            {/* Enunciado Oficial (PDF Lista 1) */}
            <div className="rounded-xl bg-paper-100/80 dark:bg-blueprint-950/90 border border-paper-300/80 dark:border-blueprint-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowStatement((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-paper-200/50 dark:hover:bg-blueprint-900/60 transition"
              >
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-ph dark:text-sky-300">
                  <BookOpenCheck className="w-3.5 h-3.5" /> Enunciado Oficial (Lista 1 · PDF UERJ)
                </span>
                {showStatement ? (
                  <ChevronUp className="w-4 h-4 text-ink-500 dark:text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-ink-500 dark:text-slate-400" />
                )}
              </button>
              {showStatement && (
                <div className="px-3.5 pb-3 pt-0.5 space-y-1 text-xs text-ink-800 dark:text-slate-200 leading-relaxed border-t border-paper-200/80 dark:border-blueprint-800/80">
                  {baseEp.officialStatement.map((line, i) => (
                    <p key={i} className={i === 0 ? "font-semibold pt-1.5" : "pl-2"}>
                      {line}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Dica de Prova */}
            <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800/70 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-amber-700 dark:text-amber-300">
                <Lightbulb className="w-3.5 h-3.5" /> Dica de Prova · {baseEp.number}
              </div>
              <p className="text-xs text-ink-800 dark:text-amber-100/90 leading-relaxed">
                {baseEp.studyTip}
              </p>
            </div>

            {/* Interdisciplinary Bridge Q05 -> Física 1 EP. 03 */}
            {baseEp.relatedPhysicsEpisodeId && onJumpToPhysicsEpisode && (
              <div className="p-3 rounded-xl bg-orange-50/90 dark:bg-orange-950/35 border border-orange-300/80 dark:border-orange-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-xs text-ink-800 dark:text-orange-100 leading-relaxed">
                  <strong className="text-orange-700 dark:text-orange-300">
                    Ponte Interdisciplinar (Física Teórica 1):
                  </strong>{" "}
                  O quociente [f(x+h)−f(x)]/h que você acabou de simplificar aqui é a exata definição que o professor usa para deduzir a velocidade instantânea lim Δt→0 [x(t+Δt)−x(t)]/Δt!
                </div>
                <button
                  type="button"
                  data-jump-fisica-ep03
                  onClick={() => {
                    sfx.click();
                    onJumpToPhysicsEpisode(baseEp.relatedPhysicsEpisodeId!);
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold transition shadow-sm"
                >
                  <Atom className="w-4 h-4" />
                  Ver conexão em Física 1 → EP. 03
                </button>
              </div>
            )}

            {/* Gabarito Final */}
            <div className="p-3 rounded-xl bg-paper-100/90 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-lt dark:text-teal-300">
                <ClipboardCheck className="w-3.5 h-3.5" /> Gabarito Conferido · {baseEp.number}
              </div>
              <ul className="space-y-1 font-mono text-xs text-ink-800 dark:text-slate-200">
                {baseEp.gabarito.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>

            {baseEp.examples.length > 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {baseEp.examples.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      onOpenInCalcLab(ex.labState);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100/70 dark:bg-blueprint-950 text-xs font-bold text-ink-700 dark:text-slate-200 hover:border-lt transition"
                  >
                    <span>{ex.chipLabel}</span>
                    <span className="font-mono text-[11px] opacity-75">{ex.formulaLabel}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: FILTERABLE 18-QUESTION SCROLLABLE PLAYLIST */}
        <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
              Lista Stewart · {filteredEpisodes.length} exibidas
            </div>
            <span className="font-mono text-[11px] font-bold text-lt dark:text-teal-300">
              {listWatchedCount}/{CALC_LIST_EPISODES.length} vistas
            </span>
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {filteredEpisodes.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-paper-300 dark:border-blueprint-700 text-center space-y-2">
                <p className="text-xs text-ink-600 dark:text-slate-300 font-semibold">
                  Nenhuma questão pendente neste filtro!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBlockFilter("all");
                    setOnlyPending(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-lt text-white text-xs font-bold"
                >
                  Mostrar todas (18)
                </button>
              </div>
            ) : (
              filteredEpisodes.map((ep) => {
                const globalIdx = EPISODE_INDEX_BY_ID.get(ep.id) ?? 0;
                const active = globalIdx === engine.epIndex;
                const watched = watchedEpisodes.includes(ep.id);
                const epDur = engine.timings[ep.id]?.duration;
                const savedPct = savedVideoProgress?.[ep.id]?.percentWatched ?? 0;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    data-calc-list-ep={ep.id}
                    onClick={() => engine.selectEpisode(globalIdx)}
                    className={`w-full text-left p-2.5 rounded-2xl border transition flex items-start gap-2.5 ${
                      active
                        ? "bg-ink-900 text-paper-50 border-ink-900 shadow-sm dark:bg-sky-500 dark:text-blueprint-950 dark:border-sky-400"
                        : "bg-paper-100/70 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800 hover:bg-paper-200/70 dark:hover:bg-blueprint-800"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 font-mono text-[11px] font-extrabold ${
                        active
                          ? "bg-paper-50/20 text-white dark:bg-blueprint-950/20 dark:text-blueprint-950"
                          : watched
                            ? "bg-lt/15 text-lt dark:bg-teal-950 dark:text-teal-300"
                            : "bg-paper-200 dark:bg-blueprint-800 text-ink-700 dark:text-slate-300"
                      }`}
                    >
                      {active && engine.isPlaying ? (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      ) : watched ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        ep.qNum
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`font-mono text-[11px] font-extrabold ${
                            active
                              ? "text-amber-300 dark:text-blueprint-950/80"
                              : "text-ph dark:text-sky-400"
                          }`}
                        >
                          {ep.number} · {ep.tag}
                        </span>
                        <span className="font-mono text-[11px] opacity-75">
                          {epDur ? formatVideoTime(epDur) : ep.durationHint}
                        </span>
                      </div>
                      <div className="text-xs font-bold leading-snug mt-0.5 truncate">
                        {ep.title}
                      </div>
                      {!watched && savedPct > 2 && (
                        <div className="mt-1.5 h-1 rounded-full bg-slate-700/40 overflow-hidden">
                          <div className="h-full bg-teal-400 rounded-full" style={{ width: `${savedPct}%` }} />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
