"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CALC_VIDEO_EPISODES,
  resolveCalcVideoLabMoment,
} from "@/lib/calc-video-episodes";
import { CalcLabState } from "@/lib/calc-math";
import { CalcSceneCanvas } from "./CalcMotionScenes";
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
import { CheckCircle2, Play, TrendingUp } from "lucide-react";

interface CalcMotionVideoPlayerProps extends SharedPlayerPrefsProps {
  watchedEpisodes?: string[];
  initialEpisodeId?: string | null;
  onEpisodeWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onOpenInCalcLab: (state: CalcLabState) => void;
}

const CALC_VIDEO_DESCRIPTORS: UnifiedEpisodeDescriptor[] = CALC_VIDEO_EPISODES.map((ep) => ({
  id: ep.id,
  title: ep.title,
  number: ep.number,
  audioSrc: ep.audioSrc,
  defaultDurationSec: ep.scenes[ep.scenes.length - 1]?.endSec ?? 95,
  scenes: ep.scenes,
}));

export function CalcMotionVideoPlayer({
  watchedEpisodes = [],
  initialEpisodeId,
  onEpisodeWatched,
  onCheckpointXp,
  onOpenInCalcLab,
  videoPrefs,
  onUpdateVideoPrefs,
  savedVideoProgress,
  onVideoProgressSave,
  completedCheckpoints,
  onPlaybackContextChange,
  seekCommand,
  onSeekCommandConsumed,
  onAskProfessorAboutMoment,
}: CalcMotionVideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifySeekRef = useRef<(sec: number) => void>(() => {});
  const checkpointActiveRef = useRef(false);

  const engine = useUnifiedVideoEngine({
    playerId: "calc_motion",
    episodes: CALC_VIDEO_DESCRIPTORS,
    timingsUrl: "/audio/calc-video/timings.json",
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

  const baseEp = CALC_VIDEO_EPISODES[engine.epIndex] ?? CALC_VIDEO_EPISODES[0];
  const rawScene = baseEp.scenes[engine.sceneIndex] ?? baseEp.scenes[0];
  const activeMoment = useMemo(
    () => resolveCalcVideoLabMoment(baseEp, rawScene),
    [baseEp, rawScene]
  );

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

  const handleAskProfessor = useCallback(async () => {
    if (fs.isFullscreen) await fs.exitFullscreen();
    onAskProfessorAboutMoment?.();
  }, [fs, onAskProfessorAboutMoment]);

  return (
    <section
      data-calc-video-section
      className="grid grid-cols-1 xl:grid-cols-[1fr_308px] gap-4 items-start"
    >
      {/* LEFT: 16:9 MOTION STAGE + MOMENT LAB SYNC CARD */}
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

          <div data-video-frame className={styles.frame}>
            <svg
              viewBox="0 0 960 540"
              className="w-full h-full block select-none"
              role="img"
              aria-label={`${baseEp.number}: ${rawScene.label}`}
            >
              <defs>
                <radialGradient id="calcStudioBg" cx="50%" cy="35%" r="75%">
                  <stop offset="0%" stopColor="#12213D" />
                  <stop offset="100%" stopColor="#060B17" />
                </radialGradient>
              </defs>
              <rect width="960" height="540" fill="url(#calcStudioBg)" />
              {Array.from({ length: 19 }).map((_, i) => (
                <line key={`vg-${i}`} x1={i * 52} y1="0" x2={i * 52} y2="540" stroke="rgba(148,163,184,0.05)" />
              ))}
              {Array.from({ length: 11 }).map((_, i) => (
                <line key={`hg-${i}`} x1="0" y1={i * 52} x2="960" y2={i * 52} stroke="rgba(148,163,184,0.05)" />
              ))}
              <g>
                <rect x="28" y="20" width="904" height="44" rx="14" fill="rgba(15,23,42,0.72)" stroke="rgba(148,163,184,0.18)" />
                <circle cx="52" cy="42" r="5.5" fill={baseEp.themeAccent} />
                <text x="68" y="47" fontSize="13.5" fontWeight="800" fill={baseEp.themeAccent} fontFamily="var(--font-mono), monospace">
                  {baseEp.number} · CÁLCULO I
                </text>
                <text x="275" y="47" fontSize="14" fontWeight="700" fill="#F1F5F9">
                  {rawScene.label}
                </text>
                <text x="912" y="47" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
                  Cena {engine.sceneIndex + 1}/{engine.scenes.length}
                </text>
              </g>

              <CalcSceneCanvas episode={baseEp} scene={rawScene} t={engine.sceneT} />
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

        {/* Episode Info Card + Moment-Synced "Reproduzir no Lab de Funções" */}
        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 space-y-3 shadow-draft">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono font-extrabold text-lt dark:text-teal-300">
                {baseEp.number} · {baseEp.tag}
              </div>
              <h3 className="font-display text-xl font-bold text-ink-900 dark:text-white mt-0.5">
                {baseEp.title}
              </h3>
              <p className="text-xs text-ink-500 dark:text-slate-400 mt-0.5">
                {baseEp.subtitle}
              </p>
            </div>
            <button
              type="button"
              data-calc-video-lab-btn
              onClick={() => {
                sfx.click();
                onOpenInCalcLab(activeMoment.labState);
              }}
              className="shrink-0 inline-flex flex-col items-center sm:items-end justify-center px-4 py-2 rounded-xl bg-lt hover:opacity-90 text-white transition shadow-sm"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <TrendingUp className="w-4 h-4" /> Reproduzir no Lab de Funções
              </span>
              <span className="font-mono text-[11px] text-teal-100/95 mt-0.5">
                {activeMoment.formulaLabel}
              </span>
            </button>
          </div>

          {baseEp.examples.length > 0 && (
            <div className="pt-2.5 border-t border-paper-200 dark:border-blueprint-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-ink-500 dark:text-slate-400">
                <span>EXEMPLOS CITADOS NESTA AULA · ABRIR NO LAB:</span>
                <span className="hidden sm:inline text-lt dark:text-teal-300">
                  No vídeo: {activeMoment.chipLabel}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {baseEp.examples.map((ex) => {
                  const isAct = ex.id === activeMoment.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      data-calc-video-example={ex.id}
                      onClick={() => {
                        sfx.click();
                        onOpenInCalcLab(ex.labState);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition ${
                        isAct
                          ? "bg-lt/15 dark:bg-teal-500/20 border-lt dark:border-teal-400 text-lt dark:text-teal-200"
                          : "bg-paper-100/80 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800 text-ink-700 dark:text-slate-300 hover:border-lt/60"
                      }`}
                    >
                      <span className="text-xs font-bold">{ex.chipLabel}</span>
                      <span className="font-mono text-[11px] opacity-80">{ex.formulaLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: 5-EPISODE PLAYLIST */}
      <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
            Cálculo I · {CALC_VIDEO_EPISODES.length} Videoaulas
          </div>
          <span className="font-mono text-[11px] font-bold text-lt dark:text-teal-300">
            {watchedEpisodes.length}/{CALC_VIDEO_EPISODES.length} vistos
          </span>
        </div>

        <div className="space-y-1.5">
          {CALC_VIDEO_EPISODES.map((ep, idx) => {
            const active = idx === engine.epIndex;
            const watched = watchedEpisodes.includes(ep.id);
            const epDur = engine.timings[ep.id]?.duration;
            const savedPct = savedVideoProgress?.[ep.id]?.percentWatched ?? 0;
            return (
              <button
                key={ep.id}
                type="button"
                data-calc-episode-btn={ep.id}
                onClick={() => engine.selectEpisode(idx)}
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
                    idx + 1
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono text-[11px] font-extrabold ${
                        active
                          ? "text-amber-300 dark:text-blueprint-950/80"
                          : "text-lt dark:text-teal-400"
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
          })}
        </div>
      </aside>
    </section>
  );
}
