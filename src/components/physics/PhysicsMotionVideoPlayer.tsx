"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PHYSICS_VIDEO_CATALOG as PHYSICS_VIDEO_EPISODES } from "@/lib/physics-video-catalog";
import { PhysicsLabState } from "@/lib/physics-math";
import { PhysicsMotionSceneCanvas } from "./PhysicsMotionScenes";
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
import { TtsModelTier, VoiceState } from "@/lib/voice";
import { sfx } from "@/lib/sfx";
import styles from "@/components/MotionVideoPlayer.module.css";
import {
  Atom,
  CheckCircle2,
  FlaskConical,
  Link2,
  Play,
  Sparkles,
} from "lucide-react";

interface PhysicsMotionVideoPlayerProps extends SharedPlayerPrefsProps {
  watchedEpisodes?: string[];
  initialEpisodeId?: string | null;
  onEpisodeWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onOpenInPhysicsLab: (state: PhysicsLabState) => void;
  onJumpToCalcQ05?: () => void;
  voice: VoiceState;
  voiceRate: number;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
}

type CaptionCue = { start: number; end: number; text: string };

const PHYSICS_DESCRIPTORS: UnifiedEpisodeDescriptor[] = PHYSICS_VIDEO_EPISODES.map((ep) => ({
  id: ep.id,
  title: ep.title,
  number: ep.number,
  audioSrc: ep.audioSrc,
  defaultDurationSec: ep.scenes[ep.scenes.length - 1]?.endSec ?? 185,
  scenes: ep.scenes,
}));

export function PhysicsMotionVideoPlayer({
  watchedEpisodes = [],
  initialEpisodeId,
  onEpisodeWatched,
  onCheckpointXp,
  onOpenInPhysicsLab,
  onJumpToCalcQ05,
  voice,
  voiceRate,
  customApiKey,
  ttsModelTier,
  videoPrefs,
  onUpdateVideoPrefs,
  savedVideoProgress,
  onVideoProgressSave,
  completedCheckpoints,
  onPlaybackContextChange,
  seekCommand,
  onSeekCommandConsumed,
  onAskProfessorAboutMoment,
}: PhysicsMotionVideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement | null>(null);
  const stageMotion = useRef<HTMLVideoElement>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [captionFile, setCaptionFile] = useState<{ episode: string; cues: CaptionCue[] } | null>(null);
  const notifySeekRef = useRef<(sec: number) => void>(() => {});
  const checkpointActiveRef = useRef(false);

  const engine = useUnifiedVideoEngine({
    playerId: "fis_motion",
    episodes: PHYSICS_DESCRIPTORS,
    timingsUrl: "/audio/physics/timings.json",
    initialEpisodeId,
    enableTtsFallback: true,
    voice,
    voiceRate,
    customApiKey,
    ttsModelTier,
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

  const baseEp = PHYSICS_VIDEO_EPISODES[engine.epIndex] ?? PHYSICS_VIDEO_EPISODES[0];
  const rawScene = baseEp.scenes[engine.sceneIndex] ?? baseEp.scenes[0];
  const packEpisode = baseEp.id.startsWith("fis-p1-");
  const caption = captionFile?.episode === baseEp.id
    ? captionFile.cues.find(({ start, end }) => engine.currentTime >= start && engine.currentTime < end)?.text ?? ""
    : rawScene.subtitle;
  useEffect(() => {
    if (!packEpisode) return;
    const request = new AbortController();
    fetch(`/audio/physics/${baseEp.id}.captions.json`, { signal: request.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((cues: CaptionCue[] | null) => {
        if (Array.isArray(cues) && !request.signal.aborted) setCaptionFile({ episode: baseEp.id, cues });
      })
      .catch(() => {});
    return () => request.abort();
  }, [baseEp.id, packEpisode]);
  const activeLabState = rawScene.labState ?? baseEp.defaultLabState;
  useEffect(() => {
    const video = stageMotion.current;
    if (!video) return;
    if (engine.isPlaying && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [baseEp.id, engine.isPlaying]);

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

  const watchedCount = PHYSICS_VIDEO_EPISODES.filter((e) =>
    watchedEpisodes.includes(e.id)
  ).length;

  const handleAskProfessor = useCallback(async () => {
    if (fs.isFullscreen) await fs.exitFullscreen();
    onAskProfessorAboutMoment?.();
  }, [fs, onAskProfessorAboutMoment]);

  return (
    <section
      data-physics-video-section
      className="grid grid-cols-1 xl:grid-cols-[1fr_330px] gap-4 items-start"
    >
      {/* LEFT: 16:9 CINEMA STAGE + FORMULA & LAB SYNC */}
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
            onCanPlay={() => engine.setAudioFailed(false)}
            onError={() => engine.setAudioFailed(true)}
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
              aria-label={`Física Teórica 1 ${baseEp.number}: ${rawScene.label}`}
            >
              <defs>
                <radialGradient id="physStudioBg" cx="50%" cy="32%" r="76%">
                  <stop offset="0%" stopColor="#1A152E" />
                  <stop offset="60%" stopColor="#0A1224" />
                  <stop offset="100%" stopColor="#050914" />
                </radialGradient>
              </defs>
              <rect width="960" height="540" fill="url(#physStudioBg)" />
              {Array.from({ length: 19 }).map((_, i) => (
                <line key={`pvg-${i}`} x1={i * 52} y1="0" x2={i * 52} y2="540" stroke="rgba(251,146,60,0.045)" />
              ))}
              {Array.from({ length: 11 }).map((_, i) => (
                <line key={`phg-${i}`} x1="0" y1={i * 52} x2="960" y2={i * 52} stroke="rgba(251,146,60,0.045)" />
              ))}
              {packEpisode && (
                <foreignObject width="960" height="540" pointerEvents="none">
                  <video ref={stageMotion} src="/illustrations/physics/decifrando-motion.mp4" muted playsInline loop preload="metadata"
                    aria-hidden="true" style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.46 }} />
                </foreignObject>
              )}

              {/* Top HUD */}
              <g>
                <rect x="28" y="18" width="904" height="44" rx="14" fill="rgba(15,23,42,0.82)" stroke="rgba(251,146,60,0.28)" />
                <circle cx="52" cy="40" r="5.5" fill={baseEp.themeAccent} />
                <text x="68" y="45" fontSize="13.5" fontWeight="800" fill={baseEp.themeAccent} fontFamily="var(--font-mono), monospace">
                  FÍSICA 1 · {packEpisode ? "P1" : baseEp.number}
                </text>
                <text x={packEpisode ? "190" : "242"} y="45" fontSize="13.8" fontWeight="700" fill="#F1F5F9">
                  {rawScene.label}
                </text>
                <text x={packEpisode ? "755" : "912"} y="45" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
                  Cena {engine.sceneIndex + 1}/{engine.scenes.length}
                </text>
              </g>

              <PhysicsMotionSceneCanvas episode={baseEp} scene={rawScene} t={engine.sceneT} />
            </svg>

            <div data-video-presenter className={styles.presenter}>
              <LipSyncMascot
                mouth={engine.mouth}
                energy={engine.energy}
                isPlaying={engine.isPlaying}
                label="Prof. Física"
              />
            </div>

            {engine.showCaptions && caption && (
              <div className={styles.captionBand} aria-live="polite">
                <p className={styles.caption}>{caption}</p>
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

        {/* Scene Formula + Summary + 1-Click Lab Sync */}
        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 space-y-3 shadow-draft">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono font-extrabold text-orange-600 dark:text-orange-400">
                {baseEp.boardRef} · {baseEp.number} · {baseEp.tag}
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
                data-physics-lab-btn
                onClick={() => {
                  sfx.click();
                  onOpenInPhysicsLab(activeLabState);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold transition shadow-sm"
              >
                <FlaskConical className="w-4 h-4" /> Testar esta Cena no Lab
              </button>
              {!watchedEpisodes.includes(baseEp.id) && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.success();
                    onEpisodeWatched?.(baseEp.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold"
                >
                  <CheckCircle2 className="w-4 h-4" /> Concluir (+30 XP)
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-orange-50/80 dark:bg-orange-950/25 border border-orange-300/60 dark:border-orange-800/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono font-extrabold uppercase text-orange-700 dark:text-orange-300">
                Fórmula-Chave desta Cena
              </div>
              <div className="font-mono text-sm font-extrabold text-ink-900 dark:text-white mt-0.5">
                {rawScene.keyFormula}
              </div>
            </div>
            {baseEp.id === "fis-ep03" && onJumpToCalcQ05 && (
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onJumpToCalcQ05();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lt text-white text-xs font-extrabold hover:opacity-90 transition"
              >
                <Link2 className="w-3.5 h-3.5" /> Ver Quociente em Cálculo 1 (Q05)
              </button>
            )}
          </div>

          <div className="p-3 rounded-xl bg-paper-100/90 dark:bg-blueprint-950 border border-paper-300/80 dark:border-blueprint-800 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase text-ink-600 dark:text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" /> Pontos-Chave da Aula
            </div>
            <ul className="space-y-1 text-xs text-ink-700 dark:text-slate-200">
              {baseEp.takeaways.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* RIGHT: PLAYLIST OF 9 PHYSICS MOTION EPISODES */}
      <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
            <Atom className="w-3.5 h-3.5 text-orange-500" />
            Física Teórica I · {PHYSICS_VIDEO_EPISODES.length} aulas
          </div>
          <span className="font-mono text-[11px] font-bold text-orange-600 dark:text-orange-300">
            {watchedCount}/{PHYSICS_VIDEO_EPISODES.length} vistas
          </span>
        </div>

        <div className="space-y-1.5 max-h-[590px] overflow-y-auto pr-1">
          {PHYSICS_VIDEO_EPISODES.map((ep, idx) => {
            const active = idx === engine.epIndex;
            const watched = watchedEpisodes.includes(ep.id);
            const epDur = engine.timings[ep.id]?.duration;
            const savedPct = savedVideoProgress?.[ep.id]?.percentWatched ?? 0;
            return (
              <button
                key={ep.id}
                type="button"
                data-physics-ep={ep.id}
                onClick={() => engine.selectEpisode(idx)}
                className={`w-full text-left p-2.5 rounded-2xl border transition flex items-start gap-2.5 ${
                  active
                    ? "bg-ink-900 text-paper-50 border-ink-900 shadow-sm dark:bg-orange-500 dark:text-blueprint-950 dark:border-orange-400"
                    : "bg-paper-100/70 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800 hover:bg-paper-200/70 dark:hover:bg-blueprint-800"
                }`}
              >
                <span
                  className={`mt-0.5 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 font-mono text-[11px] font-extrabold ${
                    active
                      ? "bg-paper-50/20 text-white dark:bg-blueprint-950/20 dark:text-blueprint-950"
                      : watched
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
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
                          ? "text-amber-300 dark:text-blueprint-950/85"
                          : "text-orange-600 dark:text-orange-400"
                      }`}
                    >
                      {ep.number} · {ep.tag}
                    </span>
                    <span className="font-mono text-[11px] opacity-75">
                      {epDur ? formatVideoTime(epDur) : ep.durationHint}
                    </span>
                  </div>
                  <div className="text-xs font-bold leading-snug mt-0.5">
                    {ep.title}
                  </div>
                  {!watched && savedPct > 2 && (
                    <div className="mt-1.5 h-1 rounded-full bg-slate-700/40 overflow-hidden">
                      <div
                        className="h-full bg-orange-400 rounded-full"
                        style={{ width: `${savedPct}%` }}
                      />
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
