"use client";

import React, { useState } from "react";
import {
  ALL_GD_LIST_POINTS,
  GD_EPURA_BLOCKS,
  blockPointsToGDPoints,
} from "@/lib/gd-epura-list";
import { GDPoint, GDSegment, formatSigned } from "@/lib/gd-math";
import { TtsModelTier, VoiceState } from "@/lib/voice";
import { GdListVideoPlayer } from "./GdListVideoPlayer";
import type { SharedPlayerPrefsProps } from "@/components/video/useUnifiedVideoEngine";
import { sfx } from "@/lib/sfx";
import {
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Ruler,
  Sparkles,
} from "lucide-react";

interface GdEpuraListViewProps extends SharedPlayerPrefsProps {
  watchedEpisodes: string[];
  initialEpisodeId?: string | null;
  epuraChecklist: Record<string, boolean>;
  onEpisodeWatched: (epId: string) => void;
  onCheckpointXp?: (xp: number, topicKey: string, isCorrect: boolean, checkpointId?: string) => void;
  onTogglePoint: (ptId: string) => void;
  onOpenInLab: (payload: {
    points: GDPoint[];
    segments: GDSegment[];
    foldAngle: number;
    showBisectors?: boolean;
  }) => void;
  onJumpToPracticeList: () => void;
  voice: VoiceState;
  voiceRate: number;
  customApiKey?: string;
  ttsModelTier: TtsModelTier;
}

export function GdEpuraListView({
  watchedEpisodes,
  initialEpisodeId,
  epuraChecklist,
  onEpisodeWatched,
  onCheckpointXp,
  onTogglePoint,
  onOpenInLab,
  onJumpToPracticeList,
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
}: GdEpuraListViewProps) {
  const [hideAnswers, setHideAnswers] = useState(false);

  const donePoints = ALL_GD_LIST_POINTS.filter((p) => epuraChecklist[p.id]).length;

  return (
    <div className="space-y-5">
      {/* Header Instructions matching PDF */}
      <div className="relative overflow-hidden rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/illustrations/gd/epura-a4-sheet.webp"
          alt=""
          draggable={false}
          className="hidden sm:block absolute right-0 top-0 h-full w-2/5 object-cover opacity-20 dark:opacity-20 pointer-events-none [mask-image:linear-gradient(to_left,black,transparent)]"
        />
        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-ph/15 text-ph dark:text-sky-300 font-mono text-[10.5px] font-extrabold">
            <Ruler className="w-3 h-3" /> GEOMETRIA DESCRITIVA · AULA 1 · PROF. ANDRÉ CASTRO
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink-900 dark:text-white">
            Lista de Exercícios — Épura (Blocos 1, 2 e 3 · 12 Pontos)
          </h2>
          <p className="text-xs text-ink-600 dark:text-slate-300 leading-relaxed">
            Para cada ponto (P)(Ab; Af; Co), faça a épura em folha A4 com <strong>1 unidade = 1 cm</strong>. Trace a LT, marque a origem <strong>O</strong> e use a mesma origem para todos os pontos do bloco!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-2 rounded-xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 font-mono text-xs font-extrabold text-ph dark:text-sky-300">
            {donePoints}/{ALL_GD_LIST_POINTS.length} pontos feitos no A4
          </span>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onJumpToPracticeList();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lt hover:opacity-90 text-white text-xs font-extrabold"
          >
            <Sparkles className="w-3.5 h-3.5" /> Treinar na Grade 2D
          </button>
        </div>
      </div>

      {/* 3 Video Lessons resolving each block */}
      <GdListVideoPlayer
        watchedEpisodes={watchedEpisodes}
        initialEpisodeId={initialEpisodeId}
        onEpisodeWatched={onEpisodeWatched}
        onCheckpointXp={onCheckpointXp}
        onOpenInLab={onOpenInLab}
        voice={voice}
        voiceRate={voiceRate}
        customApiKey={customApiKey}
        ttsModelTier={ttsModelTier}
        videoPrefs={videoPrefs}
        onUpdateVideoPrefs={onUpdateVideoPrefs}
        savedVideoProgress={savedVideoProgress}
        onVideoProgressSave={onVideoProgressSave}
        completedCheckpoints={completedCheckpoints}
        onPlaybackContextChange={onPlaybackContextChange}
        seekCommand={seekCommand}
        onSeekCommandConsumed={onSeekCommandConsumed}
        onAskProfessorAboutMoment={onAskProfessorAboutMoment}
      />

      {/* Interactive Official Tables (Blocos 1, 2, 3) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h3 className="font-display text-lg font-bold text-ink-900 dark:text-white">
          Tabelas Oficiais da Lista (Conferência &amp; Folha A4)
        </h3>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setHideAnswers((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 text-xs font-bold text-ink-700 dark:text-slate-200"
        >
          {hideAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {hideAnswers ? "Revelar Diedros/Posições" : "Modo Estudo (Ocultar Gabarito)"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {GD_EPURA_BLOCKS.map((block) => (
          <div
            key={block.id}
            className="rounded-3xl border border-paper-300 dark:border-blueprint-700 bg-paper-50 dark:bg-blueprint-900 p-4 sm:p-5 shadow-draft space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-extrabold text-ph dark:text-sky-400">
                  {block.number}
                </span>
                <h4 className="font-display text-base font-bold text-ink-900 dark:text-white">
                  {block.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenInLab({
                    points: blockPointsToGDPoints(block),
                    segments: [],
                    foldAngle: 0,
                    showBisectors: Boolean(block.showBisectors),
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-blueprint-950 text-xs font-extrabold"
              >
                <Compass className="w-3.5 h-3.5" /> Ver Bloco 3D ⇄ 2D
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-paper-300 dark:border-blueprint-700 font-mono text-[11px] text-ink-500 dark:text-slate-400">
                    <th className="py-2 pr-2">Feito</th>
                    <th className="py-2 px-2">Ponto</th>
                    <th className="py-2 px-2">Abscissa</th>
                    <th className="py-2 px-2">Afast.</th>
                    <th className="py-2 px-2">Cota</th>
                    <th className="py-2 px-2">{block.columnTitle}</th>
                    <th className="py-2 pl-2 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-200 dark:divide-blueprint-800">
                  {block.points.map((pt) => {
                    const checked = Boolean(epuraChecklist[pt.id]);
                    return (
                      <tr key={pt.id} className={checked ? "bg-emerald-50/40 dark:bg-emerald-950/15" : ""}>
                        <td className="py-2.5 pr-2">
                          <button
                            type="button"
                            onClick={() => {
                              sfx.click();
                              onTogglePoint(pt.id);
                            }}
                            className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${
                              checked ? "bg-emerald-600 border-emerald-600 text-white" : "border-ink-400"
                            }`}
                            aria-label={`Marcar ponto (${pt.label})`}
                          >
                            {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 font-mono font-extrabold text-ink-900 dark:text-white">
                          ({pt.label})
                        </td>
                        <td className="py-2.5 px-2 font-mono">{formatSigned(pt.x)}</td>
                        <td className="py-2.5 px-2 font-mono text-ph dark:text-sky-400 font-bold">{formatSigned(pt.y)}</td>
                        <td className="py-2.5 px-2 font-mono text-pv dark:text-red-400 font-bold">{formatSigned(pt.z)}</td>
                        <td className="py-2.5 px-2">
                          {hideAnswers ? (
                            <span className="font-mono text-xs text-ink-400 italic">[Oculto]</span>
                          ) : (
                            <div>
                              <div className="font-bold text-ink-900 dark:text-emerald-300 text-xs">
                                {pt.regionAnswer}
                              </div>
                              <div className="text-[11px] text-ink-500 dark:text-slate-400">
                                {pt.pvRule} · {pt.phRule}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              sfx.click();
                              onOpenInLab({
                                points: [
                                  {
                                    id: pt.id,
                                    label: pt.label,
                                    x: pt.x,
                                    y: pt.y,
                                    z: pt.z,
                                    color: "#1E56A0",
                                  },
                                ],
                                segments: [],
                                foldAngle: 90,
                                showBisectors: Boolean(block.showBisectors),
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-ph/15 text-ph dark:text-sky-300 text-xs font-bold hover:bg-ph/25"
                          >
                            Ver no Lab
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
