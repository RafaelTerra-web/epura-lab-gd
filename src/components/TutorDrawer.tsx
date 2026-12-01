"use client";

import React, { useEffect, useState } from "react";
import { GDPoint, NotationMode } from "@/lib/gd-math";
import {
  getMasteryRank,
  stripSensitiveFields,
  UserProgress,
} from "@/lib/storage";
import { CATALOG_META } from "@/lib/catalog-meta";
import { ProfessorAvatar } from "./ProfessorAvatar";
import { sfx } from "@/lib/sfx";
import { VoiceState } from "@/lib/voice";
import {
  Download,
  Moon,
  Settings,
  Sun,
  Trash2,
  X,
} from "lucide-react";

interface TutorDrawerProps {
  open: boolean;
  initialTab?: "tutor" | "profile" | "settings";
  onClose: () => void;
  contextPoints: GDPoint[];
  progress: UserProgress;
  onUpdatePrefs: (patch: Partial<UserProgress["preferences"]>) => void;
  onLoadSnapshot: (pts: GDPoint[]) => void;
  onDeleteSnapshot: (id: string) => void;
  onResetProgress: () => void;
  voice: VoiceState;
}

export function TutorDrawer({
  open,
  initialTab = "profile",
  onClose,
  progress,
  onUpdatePrefs,
  onLoadSnapshot,
  onDeleteSnapshot,
  onResetProgress,
}: TutorDrawerProps) {
  const [tab, setTab] = useState<"profile" | "settings">(
    initialTab === "settings" ? "settings" : "profile"
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab === "settings" ? "settings" : "profile");
      setConfirmReset(false);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rank = getMasteryRank(progress.xp);
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const totalVideos =
    CATALOG_META.gd.motionEpisodeCount +
    CATALOG_META.gd.epuraBlockCount +
    CATALOG_META.calc1.videoEpisodeCount +
    CATALOG_META.calc1.listEpisodeCount +
    CATALOG_META.fis1.videoEpisodeCount;
  const watchedVideos =
    progress.watchedEpisodes.length +
    progress.gdListWatchedEpisodes.length +
    progress.calcWatchedEpisodes.length +
    progress.fisWatchedEpisodes.length;

  const exportBackup = () => {
    const safeProgress = stripSensitiveFields(progress);
    const blob = new Blob([JSON.stringify(safeProgress, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "exataslab-progresso.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const topicLabels: Record<string, string> = {
    diedros: "GD · Identificação de Diedros",
    desenhar_epura: "GD · Desenho de Épuras",
    ler_epura: "GD · Leitura de Épuras",
    bissetores_planos: "GD · Bissetores & Planos",
    ordem_xyz: "GD · Ordem (x; y; z)",
    gd_lista_epura: "GD · Lista de Épura (12 pts)",
    precalc_sets: "Cálc. 1 · Conjuntos & Intervalos",
    precalc_func: "Cálc. 1 · Funções & Domínio",
    calc_limits: "Cálc. 1 · Limites & Continuidade",
    calc_derivatives: "Cálc. 1 · Derivadas",
    calc_integrals: "Cálc. 1 · Integrais",
    fis_cinematica: "Fís. 1 · Bolt & Velocidade",
    fis_derivadas: "Fís. 1 · Regras de Derivação",
    fis_aceleracao: "Fís. 1 · Aceleração (x → v → a)",
    fis_vetores2d: "Fís. 1 · Vetores 2D & Top 10",
    fis_p1_simulado: "Fís. 1 · Simulado Lista P1",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Progresso e Ajustes do ExatasLab"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-ink-900/50 backdrop-blur-sm"
    >
      <div className="w-full max-w-md h-full bg-paper-50 dark:bg-blueprint-900 border-l border-paper-300 dark:border-blueprint-700 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-paper-200 dark:border-blueprint-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ProfessorAvatar professor="monge" size="sm" />
            <div>
              <div className="text-sm font-extrabold text-ink-900 dark:text-white">
                Progresso &amp; Ajustes
              </div>
              <div className="text-xs text-ink-500 dark:text-slate-400">
                Desempenho · Preferências do Estúdio
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-paper-200 dark:hover:bg-blueprint-800 text-ink-600 dark:text-slate-300"
            aria-label="Fechar painel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-2 gap-1 p-2 border-b border-paper-200 dark:border-blueprint-800 bg-paper-100/70 dark:bg-blueprint-950">
          {(
            [
              { id: "profile", label: "Progresso", icon: Download },
              { id: "settings", label: "Ajustes", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                  tab === item.id
                    ? "bg-paper-50 dark:bg-blueprint-800 text-ink-900 dark:text-white shadow-sm"
                    : "text-ink-600 dark:text-slate-400 hover:text-ink-900 dark:hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "profile" && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4 safe-pb">
            <div className="rounded-2xl bg-paper-100 dark:bg-blueprint-950 border border-paper-300 dark:border-blueprint-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-ph dark:text-sky-400">
                  Nível {rank.level}
                </span>
                <span className="font-mono text-xs font-extrabold text-bisector dark:text-amber-300">
                  {progress.xp} XP
                </span>
              </div>
              <div className="text-base font-extrabold text-ink-900 dark:text-white">
                {rank.title}
              </div>
              <div className="w-full h-2 rounded-full bg-paper-300 dark:bg-blueprint-800 overflow-hidden">
                <div
                  className="h-full bg-ph dark:bg-sky-400 rounded-full transition-all"
                  style={{ width: `${rank.percent}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                <div className="p-2 rounded-xl bg-paper-50 dark:bg-blueprint-900">
                  <div className="font-mono font-extrabold text-sm text-ink-900 dark:text-white">
                    {accuracy}%
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400">Precisão</div>
                </div>
                <div className="p-2 rounded-xl bg-paper-50 dark:bg-blueprint-900">
                  <div className="font-mono font-extrabold text-sm text-ink-900 dark:text-white">
                    {progress.bestStreak}x
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400">Melhor Seq.</div>
                </div>
                <div className="p-2 rounded-xl bg-paper-50 dark:bg-blueprint-900">
                  <div className="font-mono font-extrabold text-sm text-ink-900 dark:text-white">
                    {watchedVideos}/{totalVideos}
                  </div>
                  <div className="text-[11px] text-ink-500 dark:text-slate-400">Vídeos</div>
                </div>
              </div>
            </div>

            {/* Accuracy by topic */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                Desempenho por Tópico
              </div>
              {Object.entries(progress.topicStats)
                .filter(([k]) => !k.startsWith("video:"))
                .map(([k, stat]) => {
                  const pct =
                    stat.attempts > 0
                      ? Math.round((stat.correct / stat.attempts) * 100)
                      : 0;
                  return (
                    <div
                      key={k}
                      className="p-2.5 rounded-xl border border-paper-200 dark:border-blueprint-800 bg-paper-100/60 dark:bg-blueprint-950 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink-900 dark:text-slate-100">
                          {topicLabels[k] || k}
                        </span>
                        <span className="font-mono text-[11px] text-ink-500 dark:text-slate-400">
                          {stat.correct}/{stat.attempts} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-paper-200 dark:bg-blueprint-800 overflow-hidden">
                        <div
                          className="h-full bg-lt dark:bg-teal-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Saved Scenes */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                Pranchas Salvas ({progress.savedSnapshots.length})
              </div>
              {progress.savedSnapshots.length === 0 ? (
                <p className="text-xs text-ink-500 dark:text-slate-400">
                  Salve suas configurações no Lab 3D/2D para revisá-las aqui!
                </p>
              ) : (
                progress.savedSnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-paper-300 dark:border-blueprint-700 bg-paper-100 dark:bg-blueprint-950"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSnapshot(snap.points);
                        onClose();
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="text-xs font-bold text-ink-900 dark:text-white truncate">
                        {snap.name}
                      </div>
                      <div className="text-[11px] text-ink-500 dark:text-slate-400">
                        {snap.points.length} ponto(s) · Clique para abrir
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(snap.id)}
                      className="p-1.5 text-ink-500 dark:text-slate-400 hover:text-pv dark:hover:text-rose-400"
                      aria-label="Excluir prancha salva"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={exportBackup}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ink-900 dark:bg-sky-500 text-paper-50 dark:text-blueprint-950 text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" /> Exportar Backup JSON
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3 py-2.5 rounded-xl border border-pv/40 dark:border-rose-500/40 text-pv dark:text-rose-300 text-xs font-bold hover:bg-pv-light/50 dark:hover:bg-rose-950/50"
                >
                  Zerar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-pv text-white text-xs font-extrabold"
                >
                  Confirmar zerar?
                </button>
              )}
            </div>
          </div>
        )}

        {tab === "settings" && (
          <div className="flex-1 overflow-y-auto p-4 space-y-5 safe-pb">
            {/* Theme */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                Tema da Prancheta
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ theme: "atelier" })}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold ${
                    progress.preferences.theme === "atelier"
                      ? "border-ph bg-ph-light text-ph"
                      : "border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-300"
                  }`}
                >
                  <Sun className="w-4 h-4" /> Tema claro
                </button>
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ theme: "blueprint" })}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold ${
                    progress.preferences.theme === "blueprint"
                      ? "border-sky-400 bg-blueprint-800 text-sky-300"
                      : "border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-300"
                  }`}
                >
                  <Moon className="w-4 h-4" /> Tema escuro
                </button>
              </div>
            </div>

            {/* Notation */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                Convenção de Notação (GD)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "uerj", label: "Clássica UERJ (A, A')" },
                    { id: "iso", label: "ISO Numérica (A₁, A₂)" },
                  ] as Array<{ id: NotationMode; label: string }>
                ).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ notation: n.id })}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-mono font-bold ${
                      progress.preferences.notation === n.id
                        ? "border-ph bg-ph-light text-ph dark:bg-sky-950 dark:text-sky-300"
                        : "border-paper-300 dark:border-blueprint-700 text-ink-700 dark:text-slate-300"
                    }`}
                  >
                    {n.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice speed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold uppercase tracking-wider text-ink-500 dark:text-slate-400">
                  Velocidade da Voz do Professor
                </span>
                <span className="font-mono font-bold text-ph dark:text-sky-300">
                  {progress.preferences.voiceRate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                aria-label="Velocidade da voz do professor"
                min={0.8}
                max={1.5}
                step={0.05}
                value={progress.preferences.voiceRate}
                onChange={(e) =>
                  onUpdatePrefs({ voiceRate: Number(e.target.value) })
                }
                className="w-full accent-ph"
              />
            </div>

            {/* Professor Auto Voice */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-100/70 dark:bg-blueprint-950 p-3.5">
              <div>
                <div className="text-xs font-extrabold text-ink-900 dark:text-white">
                  Narração Automática do Professor IA
                </div>
                <div className="text-[11px] text-ink-500 dark:text-slate-400">
                  Falar respostas automaticamente enquanto o texto aparece
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({
                    professorAutoVoice: !progress.preferences.professorAutoVoice,
                  })
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  progress.preferences.professorAutoVoice
                    ? "bg-ph text-white border-ph dark:bg-sky-500 dark:text-blueprint-950 dark:border-sky-400"
                    : "bg-paper-50 dark:bg-blueprint-900 border-paper-300 dark:border-blueprint-700 text-ink-500 dark:text-slate-400"
                }`}
              >
                {progress.preferences.professorAutoVoice ? "Ligado" : "Desligado"}
              </button>
            </div>

            {/* Video Captions & Auto-Next */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-100/70 dark:bg-blueprint-950 p-3.5">
              <div>
                <div className="text-xs font-extrabold text-ink-900 dark:text-white">
                  Legendas nas Videoaulas
                </div>
                <div className="text-[11px] text-ink-500 dark:text-slate-400">
                  Exibir legendas sincronizadas por padrão
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ showCaptions: !progress.preferences.showCaptions })
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  progress.preferences.showCaptions
                    ? "bg-lt text-white border-lt"
                    : "bg-paper-50 dark:bg-blueprint-900 border-paper-300 dark:border-blueprint-700 text-ink-500 dark:text-slate-400"
                }`}
              >
                {progress.preferences.showCaptions ? "Ligado" : "Desligado"}
              </button>
            </div>

            {/* Subtle Studio Sound Effects (SFX) Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-paper-300 dark:border-blueprint-700 bg-paper-100/70 dark:bg-blueprint-950 p-3.5">
              <div>
                <div className="text-xs font-extrabold text-ink-900 dark:text-white">
                  Efeitos Sonoros Sutis
                </div>
                <div className="text-[11px] text-ink-500 dark:text-slate-400">
                  Cliques leves de prancheta e som de acerto
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = progress.preferences.soundEffects === false;
                  sfx.setEnabled(next);
                  if (next) sfx.click();
                  onUpdatePrefs({ soundEffects: next });
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  progress.preferences.soundEffects !== false
                    ? "bg-lt text-white border-lt"
                    : "bg-paper-50 dark:bg-blueprint-900 border-paper-300 dark:border-blueprint-700 text-ink-500 dark:text-slate-400"
                }`}
              >
                {progress.preferences.soundEffects !== false ? "Ligado" : "Desligado"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
