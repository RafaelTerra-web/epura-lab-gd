"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  GD_EPURA_BLOCKS,
  GdEpuraBlock,
  blockPointsToGDPoints,
} from "@/lib/gd-epura-list";
import { GDPoint, GDSegment, formatSigned } from "@/lib/gd-math";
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
import { CheckCircle2, Compass } from "lucide-react";

interface GdListVideoPlayerProps extends SharedPlayerPrefsProps {
  watchedEpisodes?: string[];
  initialEpisodeId?: string | null;
  onEpisodeWatched?: (episodeId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onOpenInLab: (payload: {
    points: GDPoint[];
    segments: GDSegment[];
    foldAngle: number;
    showBisectors?: boolean;
  }) => void;
  voice: VoiceState;
  voiceRate: number;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
}

const GD_BLOCK_DESCRIPTORS: UnifiedEpisodeDescriptor[] = GD_EPURA_BLOCKS.map((b) => ({
  id: b.episodeId,
  title: b.title,
  number: b.number,
  audioSrc: b.audioSrc,
  defaultDurationSec: b.scenes[b.scenes.length - 1]?.endSec ?? 145,
  scenes: b.scenes,
}));

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / Math.max(1e-4, e1 - e0));
  return t * t * (3 - 2 * t);
}

const GdBlockCanvas = React.memo(function GdBlockCanvas({
  block,
  sceneIndex,
  t,
}: {
  block: GdEpuraBlock;
  sceneIndex: number;
  t: number;
}) {
  // Left sheet: A4 Drafting Epura (-5..+5 cm around origin O with clean top/bottom margins)
  const ox = 290;
  const oy = 258;
  const step = 31; // 1 cm = 31 px in SVG space

  const toX = (x: number) => ox + x * step;
  const toPvY = (z: number) => oy - z * step; // +cota up
  const toPhY = (y: number) => oy + y * step; // +afast down

  return (
    <g>
      {/* Left: Millimeter Sheet */}
      <rect x="44" y="74" width="492" height="366" rx="14" fill="#0B1528" stroke="rgba(148,163,184,0.24)" strokeWidth="1.5" />
      {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((tick) => {
        const px = toX(tick);
        const py = oy - tick * step;
        return (
          <g key={tick}>
            <line x1={px} y1="84" x2={px} y2="430" stroke={tick === 0 ? "rgba(56,189,248,0.22)" : "rgba(148,163,184,0.08)"} />
            {Math.abs(tick) <= 4 && (
              <line x1="56" y1={py} x2="524" y2={py} stroke="rgba(148,163,184,0.08)" />
            )}
            <text x={px} y={oy + 15} textAnchor="middle" fontSize="9.5" fill={tick === 0 ? "#2DD4BF" : "#64748B"} fontFamily="var(--font-mono), monospace">
              {tick === 0 ? "O" : tick > 0 ? `+${tick}` : tick}
            </text>
          </g>
        );
      })}

      {/* Linha de Terra (LT) */}
      <line x1="60" y1={oy} x2="516" y2={oy} stroke="#2DD4BF" strokeWidth="2.8" />
      <line x1="62" y1={oy + 5} x2="80" y2={oy + 5} stroke="#2DD4BF" strokeWidth="1.8" />
      <line x1="496" y1={oy + 5} x2="514" y2={oy + 5} stroke="#2DD4BF" strokeWidth="1.8" />
      <text x="518" y={oy - 6} textAnchor="end" fontSize="11" fontWeight="800" fill="#5EEAD4" fontFamily="var(--font-mono), monospace">
        LT (1u = 1cm)
      </text>

      {/* Origin circle */}
      <circle cx={ox} cy={oy} r="4.5" fill="#2DD4BF" />

      {/* Draw all points up to active sceneIndex */}
      {block.points.slice(0, sceneIndex + 1).map((pt, idx) => {
        const isCurrent = idx === sceneIndex;
        // Show full resolved projection on poster frame (t ≈ 0), then animate from LT once playback starts
        const pProg = isCurrent ? (t < 0.01 ? 1 : smooth(0.05, 0.65, t)) : 1;
        const sx = toX(pt.x);
        const pvY = toPvY(pt.z);
        const phY = toPhY(pt.y);
        const curPvY = oy + (pvY - oy) * pProg;
        const curPhY = oy + (phY - oy) * pProg;
        const topY = Math.min(oy, curPvY, curPhY);
        const botY = Math.max(oy, curPvY, curPhY);
        const coincident = Math.abs(pt.y + pt.z) < 0.05;

        return (
          <g key={pt.id} opacity={isCurrent ? 1 : 0.65}>
            <line
              x1={sx}
              y1={topY}
              x2={sx}
              y2={botY}
              stroke={isCurrent ? "#FDE68A" : "#64748B"}
              strokeWidth={isCurrent ? 2 : 1.2}
              strokeDasharray="4 3"
            />
            {isCurrent && (
              <circle cx={sx} cy={oy} r={10 + 4 * Math.sin(t * 10)} fill="none" stroke="#F59E0B" strokeOpacity="0.5" strokeWidth="1.5" />
            )}

            {coincident ? (
              <g>
                <circle cx={sx} cy={curPvY} r={isCurrent ? 7.5 : 5.5} fill="#A855F7" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx + 10} y={Math.abs(pt.z) < 0.05 ? curPvY - 12 : curPvY + 4} fontSize="12" fontWeight="800" fill="#E9D5FF" fontFamily="var(--font-mono), monospace">
                  {pt.label}≡{pt.label}&apos;
                </text>
              </g>
            ) : (
              <g>
                <circle cx={sx} cy={curPvY} r={isCurrent ? 7 : 5} fill="#EF4444" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx + 9} y={Math.abs(pt.z) < 0.05 ? curPvY - 10 : curPvY + 4} fontSize="12" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
                  {pt.label}&apos;
                </text>
                <circle cx={sx} cy={curPhY} r={isCurrent ? 7 : 5} fill="#38BDF8" stroke="#FFF" strokeWidth="1.5" />
                <text x={sx - 9} y={Math.abs(pt.y) < 0.05 ? curPhY - 10 : curPhY + 4} textAnchor="end" fontSize="12" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
                  {pt.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Right side: Live Table + Active Point Guide */}
      <rect x="556" y="74" width="368" height="366" rx="16" fill="rgba(13,22,40,0.92)" stroke={`${block.themeAccent}55`} strokeWidth="1.5" />
      <text x="576" y="102" fontSize="11.5" fontWeight="800" fill={block.themeAccent} fontFamily="var(--font-mono), monospace">
        GABARITO DO {block.number} ({block.columnTitle.toUpperCase()})
      </text>

      {block.points.map((pt, idx) => {
        const y = 122 + idx * 54;
        const active = idx === sceneIndex;
        const done = idx <= sceneIndex;
        return (
          <g key={pt.id}>
            <rect
              x="572"
              y={y}
              width="336"
              height="44"
              rx="10"
              fill={active ? "rgba(56,189,248,0.16)" : "rgba(15,23,42,0.72)"}
              stroke={active ? block.themeAccent : "rgba(148,163,184,0.18)"}
              strokeWidth={active ? 1.8 : 1}
            />
            <text x="586" y={y + 27} fontSize="13.5" fontWeight="800" fill="#F8FAFC" fontFamily="var(--font-mono), monospace">
              ({pt.label})({formatSigned(pt.x)}; {formatSigned(pt.y)}; {formatSigned(pt.z)})
            </text>
            <text x="894" y={y + 27} textAnchor="end" fontSize="12.5" fontWeight="800" fill={done ? "#6EE7B7" : "#475569"} fontFamily="var(--font-mono), monospace">
              {done ? pt.shortAnswer : "..."}
            </text>
          </g>
        );
      })}

      {/* Active step detail box */}
      {(() => {
        const curPt = block.points[sceneIndex];
        return (
          <g>
            <rect x="572" y="344" width="336" height="82" rx="12" fill="rgba(245,158,11,0.12)" stroke="rgba(245,158,11,0.45)" />
            <text x="586" y="368" fontSize="12" fontWeight="800" fill="#FCA5A5" fontFamily="var(--font-mono), monospace">
              • {curPt.pvRule}
            </text>
            <text x="586" y="392" fontSize="12" fontWeight="800" fill="#7DD3FC" fontFamily="var(--font-mono), monospace">
              • {curPt.phRule}
            </text>
            <text x="586" y="414" fontSize="11" fill="#FDE68A" fontFamily="var(--font-mono), monospace">
              Escala A4: x = {formatSigned(curPt.x)} cm de O
            </text>
          </g>
        );
      })()}
    </g>
  );
}
);



export function GdListVideoPlayer({
  watchedEpisodes = [],
  initialEpisodeId,
  onEpisodeWatched,
  onCheckpointXp,
  onOpenInLab,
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
}: GdListVideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifySeekRef = useRef<(sec: number) => void>(() => {});
  const checkpointActiveRef = useRef(false);

  const engine = useUnifiedVideoEngine({
    playerId: "gd_list",
    episodes: GD_BLOCK_DESCRIPTORS,
    timingsUrl: "/audio/gd-list/timings.json",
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

  const block = GD_EPURA_BLOCKS[engine.epIndex] ?? GD_EPURA_BLOCKS[0];

  const cpCtrl = useCheckpointController({
    episodeId: block.episodeId,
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
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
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

          <div data-video-frame className={styles.frame}>
            <svg viewBox="0 0 960 540" className="w-full h-full block select-none">
              <defs>
                <clipPath id="gdListBgClip">
                  <rect width="960" height="540" />
                </clipPath>
              </defs>
              <rect width="960" height="540" fill="#070E1C" />
              <g clipPath="url(#gdListBgClip)" opacity={0.14}>
                <image
                  href="/illustrations/gd/epura-a4-sheet.webp"
                  x="-10"
                  y="0"
                  width="980"
                  height="540"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              <g>
                <rect x="28" y="18" width="904" height="44" rx="14" fill="rgba(15,23,42,0.82)" stroke="rgba(56,189,248,0.28)" />
                <circle cx="52" cy="40" r="5.5" fill={block.themeAccent} />
                <text x="68" y="45" fontSize="13.5" fontWeight="800" fill={block.themeAccent} fontFamily="var(--font-mono), monospace">
                  GD · {block.number}
                </text>
                <text x="200" y="45" fontSize="13.8" fontWeight="700" fill="#F1F5F9">
                  {engine.activeScene.label}
                </text>
                <text x="912" y="45" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#94A3B8" fontFamily="var(--font-mono), monospace">
                  Ponto {engine.sceneIndex + 1}/{engine.scenes.length}
                </text>
              </g>

              <GdBlockCanvas block={block} sceneIndex={engine.sceneIndex} t={engine.sceneT} />
            </svg>

            <div data-video-presenter className={styles.presenter}>
              <LipSyncMascot
                mouth={engine.mouth}
                energy={engine.energy}
                isPlaying={engine.isPlaying}
                label="Prof. Monge"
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
              accentColor={block.themeAccent}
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
            accentColor={block.themeAccent}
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
              accentColor={block.themeAccent}
              onAnswer={cpCtrl.handleAnswer}
              onResume={cpCtrl.handleResume}
            />
          )}
        </div>

        <div className="rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-draft">
          <div>
            <div className="text-xs font-mono font-extrabold text-ph dark:text-sky-400">
              LISTA DE ÉPURA · PROF. ANDRÉ CASTRO · {block.number}
            </div>
            <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">{block.title}</h3>
            <p className="text-xs text-ink-500 dark:text-slate-400">{block.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onOpenInLab({
                points: blockPointsToGDPoints(block),
                segments: [],
                foldAngle: 90,
                showBisectors: Boolean(block.showBisectors),
              });
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ph hover:bg-ph-dark text-white text-xs font-extrabold transition"
          >
            <Compass className="w-4 h-4" /> Abrir {block.number} no Lab 3D ⇄ 2D
          </button>
        </div>
      </div>

      {/* Playlist of 3 Blocks */}
      <aside className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-3.5 shadow-draft space-y-2.5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400 px-1">
          3 Videoaulas · Blocos da Lista
        </div>
        <div className="space-y-2">
          {GD_EPURA_BLOCKS.map((b, idx) => {
            const active = idx === engine.epIndex;
            const watched = watchedEpisodes.includes(b.episodeId);
            const dur = engine.timings[b.episodeId]?.duration;
            const savedPct = savedVideoProgress?.[b.episodeId]?.percentWatched ?? 0;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => engine.selectEpisode(idx)}
                className={`w-full text-left p-3 rounded-2xl border transition flex items-start gap-2.5 ${
                  active
                    ? "bg-ink-900 text-paper-50 border-ink-900 dark:bg-sky-500 dark:text-blueprint-950"
                    : "bg-paper-100/70 dark:bg-blueprint-950 border-paper-300/80 dark:border-blueprint-800 hover:bg-paper-200/70 dark:hover:bg-blueprint-800"
                }`}
              >
                <span className="mt-0.5 w-7 h-7 rounded-xl bg-paper-200 dark:bg-blueprint-800 text-ink-800 dark:text-slate-200 flex items-center justify-center shrink-0 font-mono text-xs font-extrabold">
                  {watched ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[11px] font-mono font-extrabold">
                    <span className={active ? "text-amber-300 dark:text-blueprint-950" : "text-ph dark:text-sky-400"}>{b.number}</span>
                    <span>{dur ? formatVideoTime(dur) : b.durationHint}</span>
                  </div>
                  <div className="text-xs font-bold leading-snug mt-0.5">
                    {b.points.map((p) => `(${p.label})`).join(", ")}
                  </div>
                  {!watched && savedPct > 2 && (
                    <div className="mt-1.5 h-1 rounded-full bg-slate-700/40 overflow-hidden">
                      <div className="h-full bg-sky-400 rounded-full" style={{ width: `${savedPct}%` }} />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}

