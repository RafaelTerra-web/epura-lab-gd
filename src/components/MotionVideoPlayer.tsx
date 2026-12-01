"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VIDEO_EPISODES } from "@/lib/video-episodes";
import { LipSyncMascot } from "./LipSyncMascot";
import { MotionCanvas } from "@/components/video/GdMotionScenes";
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
import { getVideoSoundCues } from "@/lib/video-effects";
import {
  getEpisodePointExamples,
  type LabLaunchPayload,
  resolveVideoLabMoment,
} from "@/lib/video-lab-sync";
import styles from "./MotionVideoPlayer.module.css";
import { CheckCircle2, Compass, Play } from "lucide-react";

interface MotionVideoPlayerProps extends SharedPlayerPrefsProps {
  watchedEpisodes?: string[];
  initialEpisodeId?: string | null;
  onEpisodeWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onOpenInLab: (payload: LabLaunchPayload) => void;
}

const EPISODE_DESCRIPTORS: UnifiedEpisodeDescriptor[] = VIDEO_EPISODES.map((ep) => ({
  id: ep.id,
  title: ep.title,
  number: ep.number,
  audioSrc: ep.audioSrc,
  defaultDurationSec: ep.scenes[ep.scenes.length - 1]?.endSec ?? 120,
  scenes: ep.scenes,
}));

export function MotionVideoPlayer({
  watchedEpisodes = [],
  initialEpisodeId,
  onEpisodeWatched,
  onCheckpointXp,
  onOpenInLab,
  videoPrefs,
  onUpdateVideoPrefs,
  savedVideoProgress,
  onVideoProgressSave,
  completedCheckpoints,
  onPlaybackContextChange,
  seekCommand,
  onSeekCommandConsumed,
  onAskProfessorAboutMoment,
}: MotionVideoPlayerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifySeekRef = useRef<(sec: number) => void>(() => {});
  const checkpointActiveRef = useRef(false);

  const getBeatCues = useCallback(
    (episodeId: string, scenes: UnifiedEpisodeDescriptor["scenes"]) =>
      getVideoSoundCues(episodeId, scenes),
    []
  );

  const engine = useUnifiedVideoEngine({
    playerId: "gd_motion",
    episodes: EPISODE_DESCRIPTORS,
    timingsUrl: "/audio/video/timings.json",
    initialEpisodeId,
    onEpisodeWatched,
    getBeatCues,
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

  const baseEp = VIDEO_EPISODES[engine.epIndex] ?? VIDEO_EPISODES[0];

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

  const fs = useFullscreenOrientation(stageRef);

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

  const activeMoment = resolveVideoLabMoment(
    baseEp.id,
    engine.activeScene.id,
    engine.sceneSeconds,
    baseEp.labPreset
  );
  const episodeExamples = useMemo(
    () => getEpisodePointExamples(baseEp.id),
    [baseEp.id]
  );

  const handleAskProfessor = useCallback(async () => {
    if (fs.isFullscreen) await fs.exitFullscreen();
    onAskProfessorAboutMoment?.();
  }, [fs, onAskProfessorAboutMoment]);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_316px] gap-4 items-start">
      {/* LEFT: 16:9 CINEMATIC MOTION VIDEO PLAYER */}
      <div className="space-y-3">
        <div
          ref={stageRef}
          className={styles.player}
          data-video-player
          data-fullscreen={fs.isFullscreen ? "true" : undefined}
          data-expanded={fs.isCssFullscreen ? "true" : undefined}
          data-idle-cursor={fsm.idleCursor ? "true" : undefined}
          data-checkpoint-active={cpCtrl.activeCheckpoint ? "true" : undefined}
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

          <div className={styles.frame} data-video-frame>
            <MotionCanvas
              episode={baseEp}
              sceneId={engine.activeScene.id}
              localT={engine.sceneT}
              sceneSeconds={engine.sceneSeconds}
              sceneLabel={engine.activeScene.label}
              sceneNumber={engine.sceneIndex}
              sceneCount={engine.scenes.length}
            />
            <div className={styles.presenter} data-video-presenter>
              <LipSyncMascot
                mouth={engine.mouth}
                energy={engine.energy}
                isPlaying={engine.isPlaying}
              />
            </div>
            {engine.showCaptions && (
              <div className={styles.captionBand} aria-live="polite">
                <p className={styles.caption}>{engine.activeScene.subtitle}</p>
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

        {/* Episode Info Card + Moment-Synced Lab 3D Presets */}
        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 space-y-3 shadow-draft">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono font-extrabold text-ph dark:text-sky-400">
                {baseEp.number} · {baseEp.tag} · Aula completa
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
              data-lab-moment-btn
              onClick={() => onOpenInLab(activeMoment.payload)}
              className="shrink-0 inline-flex flex-col items-center sm:items-end justify-center px-4 py-2 rounded-xl bg-ph hover:bg-ph-dark text-white transition shadow-sm"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Compass className="w-4 h-4" /> Reproduzir este Momento no Lab 3D
              </span>
              <span className="font-mono text-[11px] text-sky-100/95 mt-0.5">
                {activeMoment.coordsLabel}
              </span>
            </button>
          </div>

          {episodeExamples.length > 0 && (
            <div className="pt-2.5 border-t border-paper-200 dark:border-blueprint-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-ink-500 dark:text-slate-400">
                <span>PONTOS CITADOS NESTA AULA · REPRODUZIR NO LAB 3D:</span>
                <span className="hidden sm:inline text-ph dark:text-sky-400">
                  No vídeo: {activeMoment.chipLabel}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {episodeExamples.map((ex) => {
                  const isActive = ex.id === activeMoment.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      data-example-id={ex.id}
                      data-active={isActive ? "true" : undefined}
                      onClick={() => onOpenInLab(ex.payload)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-left transition ${
                        isActive
                          ? "bg-ph/15 dark:bg-sky-500/20 border-ph dark:border-sky-400 text-ph dark:text-sky-200"
                          : "bg-paper-100/80 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800 text-ink-700 dark:text-slate-300 hover:border-ph/60"
                      }`}
                    >
                      <span className="text-xs font-bold">{ex.chipLabel}</span>
                      <span className="font-mono text-[11px] opacity-80">{ex.coordsLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: 7-EPISODE PLAYLIST */}
      <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
            Temporada 1 · {VIDEO_EPISODES.length} Aulas
          </div>
          <span className="font-mono text-[11px] font-bold text-lt dark:text-teal-300">
            {watchedEpisodes.length}/{VIDEO_EPISODES.length} vistos
          </span>
        </div>

        <div className="space-y-1.5">
          {VIDEO_EPISODES.map((ep, idx) => {
            const active = idx === engine.epIndex;
            const watched = watchedEpisodes.includes(ep.id);
            const epDur = engine.timings[ep.id]?.duration;
            const savedPct = savedVideoProgress?.[ep.id]?.percentWatched ?? 0;
            return (
              <button
                key={ep.id}
                type="button"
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
                      <div
                        className="h-full bg-sky-400 rounded-full"
                        style={{ width: `${savedPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <div className="hidden sm:block pt-1 px-1 text-[11px] font-mono text-ink-500 dark:text-slate-400">
          Atalhos: Espaço/K (play) · ←/→ (±10s) · C (legendas) · M (mudo) · F (tela cheia)
        </div>
      </aside>
    </section>
  );
}
