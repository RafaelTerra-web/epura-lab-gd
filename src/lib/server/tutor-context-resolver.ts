import fs from "node:fs";
import path from "node:path";
import type { SubjectKey, VideoPlayerId } from "@/lib/storage";
import type { TutorAction, TutorContextPacket } from "@/lib/tutor-types";
import type { SpotlightTarget, TutorDirectorCommand } from "@/lib/director";
import { SCENE_PRESETS, formatPointCoords } from "@/lib/gd-math";
import { VIDEO_EPISODES } from "@/lib/video-episodes";
import { GD_EPURA_BLOCKS } from "@/lib/gd-epura-list";
import { CALC_VIDEO_EPISODES } from "@/lib/calc-video-episodes";
import { CALC_LIST_EPISODES } from "@/lib/calc-list-episodes";
import { PHYSICS_VIDEO_CATALOG } from "@/lib/physics-video-catalog";
import { ROADMAP_NODE_BY_ID } from "@/lib/physics-roadmap";
import { P1_OCCURRENCES, P1_PLAYLIST_RELATIONS, P1_TOP_TEN } from "@/lib/physics-p1-sources";
import { CALC_EXERCISES } from "@/lib/calc-exercises";
import { PHYSICS_EXERCISES } from "@/lib/physics-exercises";
import { PHYSICS_EXAM_QUESTIONS } from "@/lib/physics-exam-lists";
import { LESSON_CHAPTERS } from "@/lib/curriculum";
import { CALC_LESSONS } from "@/lib/calc-curriculum";
import { VIDEO_CHECKPOINTS } from "@/lib/video-checkpoints";
import {
  CALC_PRESETS,
  DEFAULT_CALC_LAB_STATE,
  type CalcFnKind,
  type CalcLabState,
} from "@/lib/calc-math";
import {
  PLANAR_PRESETS,
  DEFAULT_PHYSICS_LAB_STATE,
  type PhysicsLabState,
} from "@/lib/physics-math";
import transcriptsJson from "./video-transcripts.json";

interface TimingScene {
  id: string;
  label?: string;
  subtitle?: string;
  startSec: number;
  endSec: number;
}

interface TimingEpisode {
  audioSrc?: string;
  duration: number;
  scenes: TimingScene[];
}

type TimingsMap = Record<string, TimingEpisode>;

const TRANSCRIPTS: Record<string, string> = transcriptsJson as Record<string, string>;

const TIMINGS_FILES: Record<VideoPlayerId, string> = {
  gd_motion: "public/audio/video/timings.json",
  gd_list: "public/audio/gd-list/timings.json",
  calc_motion: "public/audio/calc-video/timings.json",
  calc_list: "public/audio/calc-list/timings.json",
  fis_motion: "public/audio/physics/timings.json",
};

const VALID_GD_PRESETS = new Set(SCENE_PRESETS.map((p) => p.id));
const VALID_CALC_PRESETS = new Set(CALC_PRESETS.map((p) => p.id));
const VALID_PLANAR_PRESETS = new Set(PLANAR_PRESETS.map((p) => p.id));
const VALID_CALC_KINDS = new Set<CalcFnKind>([
  "constant",
  "linear",
  "quadratic",
  "cubic",
  "sqrt",
  "rational",
  "hole_limit",
  "abs",
  "exp",
  "ln",
  "trig",
]);
const VALID_SPOTLIGHTS = new Set<SpotlightTarget>([
  "none",
  "lt",
  "abscissa",
  "afastamento",
  "cota",
  "point_space",
  "origin",
  "coincident",
  "line",
]);

let cachedTimings: Record<VideoPlayerId, TimingsMap> | null = null;

function loadAllTimings(): Record<VideoPlayerId, TimingsMap> {
  if (cachedTimings) return cachedTimings;
  const out = {} as Record<VideoPlayerId, TimingsMap>;
  for (const [playerId, rel] of Object.entries(TIMINGS_FILES) as Array<
    [VideoPlayerId, string]
  >) {
    try {
      const full = path.resolve(process.cwd(), rel);
      const raw = fs.readFileSync(full, "utf8");
      out[playerId] = JSON.parse(raw) as TimingsMap;
    } catch {
      out[playerId] = {};
    }
  }
  cachedTimings = out;
  return out;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? "0" : ""}${rem}`;
}

function findEpisodeDuration(
  playerId: VideoPlayerId,
  episodeId: string
): { duration: number; scenes: TimingScene[] } | null {
  const all = loadAllTimings();
  const entry = all[playerId]?.[episodeId];
  if (entry && Number.isFinite(entry.duration) && entry.duration > 0) {
    return { duration: entry.duration, scenes: entry.scenes ?? [] };
  }
  return null;
}

function resolveVideoDetails(
  playerId: VideoPlayerId,
  episodeId: string,
  sceneId: string
): {
  title: string;
  sceneLabel: string;
  subtitle: string;
  script?: string;
  extraNotes?: string;
  prevLabel?: string;
  nextLabel?: string;
} | null {
  const transcriptKey = `${episodeId}:${sceneId}`;

  if (playerId === "gd_motion") {
    const ep = VIDEO_EPISODES.find((e) => e.id === episodeId);
    if (!ep) return null;
    const idx = Math.max(0, ep.scenes.findIndex((s) => s.id === sceneId));
    const sc = ep.scenes[idx] ?? ep.scenes[0];
    return {
      title: `${ep.number} — ${ep.title}`,
      sceneLabel: sc.label,
      subtitle: sc.subtitle,
      script: TRANSCRIPTS[transcriptKey],
      prevLabel: ep.scenes[idx - 1]?.label,
      nextLabel: ep.scenes[idx + 1]?.label,
    };
  }

  if (playerId === "gd_list") {
    const blk = GD_EPURA_BLOCKS.find((b) => b.episodeId === episodeId);
    if (!blk) return null;
    const idx = Math.max(0, blk.scenes.findIndex((s) => s.id === sceneId));
    const sc = blk.scenes[idx] ?? blk.scenes[0];
    const pt = blk.points.find((p) => p.label === sc.focusPointLabel);
    return {
      title: `${blk.number} — ${blk.title}`,
      sceneLabel: sc.label,
      subtitle: sc.subtitle,
      script: sc.script,
      extraNotes: pt
        ? `Ponto em foco: (${pt.label})(${pt.x}; ${pt.y}; ${pt.z}) · Resposta: ${pt.regionAnswer} · ${pt.pvRule} · ${pt.phRule}`
        : undefined,
      prevLabel: blk.scenes[idx - 1]?.label,
      nextLabel: blk.scenes[idx + 1]?.label,
    };
  }

  if (playerId === "calc_motion") {
    const ep = CALC_VIDEO_EPISODES.find((e) => e.id === episodeId);
    if (!ep) return null;
    const idx = Math.max(0, ep.scenes.findIndex((s) => s.id === sceneId));
    const sc = ep.scenes[idx] ?? ep.scenes[0];
    return {
      title: `${ep.number} — ${ep.title}`,
      sceneLabel: sc.label,
      subtitle: sc.subtitle,
      script: TRANSCRIPTS[transcriptKey],
      prevLabel: ep.scenes[idx - 1]?.label,
      nextLabel: ep.scenes[idx + 1]?.label,
    };
  }

  if (playerId === "calc_list") {
    const ep = CALC_LIST_EPISODES.find((e) => e.id === episodeId);
    if (!ep) return null;
    const idx = Math.max(0, ep.scenes.findIndex((s) => s.id === sceneId));
    const sc = ep.scenes[idx] ?? ep.scenes[0];
    return {
      title: `${ep.number} — ${ep.title}`,
      sceneLabel: sc.label,
      subtitle: sc.subtitle,
      script: TRANSCRIPTS[transcriptKey],
      extraNotes: `Enunciado: ${ep.officialStatement.join(" ")} | Gabarito: ${ep.gabarito.join(" ; ")} | Dica: ${ep.studyTip}`,
      prevLabel: ep.scenes[idx - 1]?.label,
      nextLabel: ep.scenes[idx + 1]?.label,
    };
  }

  if (playerId === "fis_motion") {
    const ep = PHYSICS_VIDEO_CATALOG.find((e) => e.id === episodeId);
    if (!ep) return null;
    const idx = Math.max(0, ep.scenes.findIndex((s) => s.id === sceneId));
    const sc = ep.scenes[idx] ?? ep.scenes[0];
    return {
      title: `${ep.number} — ${ep.title}`,
      sceneLabel: sc.label,
      subtitle: sc.subtitle,
      script: sc.script,
      extraNotes: `Fórmula-chave: ${sc.keyFormula} | Referência da lousa: ${ep.boardRef}`,
      prevLabel: ep.scenes[idx - 1]?.label,
      nextLabel: ep.scenes[idx + 1]?.label,
    };
  }

  return null;
}

/**
 * Builds a compact, verified (~450–900 tokens) pedagogical grounding block for the AI Professor.
 * Never dumps the entire platform corpus — only the active surface + active discipline difficulties.
 */
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function contextText(value: unknown, limit: number): string {
  return typeof value === "string"
    ? value.slice(0, limit).replace(/[\p{Cc}\p{Cf}]/gu, " ").trim()
    : "";
}

export function sanitizeTutorContext(raw: unknown, subject: SubjectKey): TutorContextPacket | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const source = record(raw);
  const out: TutorContextPacket = { subject, section: contextText(source.section, 48) };
  const video = record(source.video);
  const playerId = contextText(video.playerId, 20) as VideoPlayerId;
  const episodeId = contextText(video.episodeId, 100);
  if (Object.hasOwn(TIMINGS_FILES, playerId) && episodeId) {
    const timing = findEpisodeDuration(playerId, episodeId);
    if (timing) {
      const details = resolveVideoDetails(playerId, episodeId, "");
      const currentTimeSec = clampNum(video.currentTimeSec, 0, timing.duration, 0);
      const sceneIndex = Math.max(0, timing.scenes.findIndex(
        (scene, index) => currentTimeSec < scene.endSec || index === timing.scenes.length - 1
      ));
      const scene = timing.scenes[sceneIndex];
      const pausedCheckpointId = contextText(video.pausedCheckpointId, 100);
      out.video = {
        playerId,
        episodeId,
        episodeTitle: details?.title ?? episodeId,
        currentTimeSec,
        durationSec: timing.duration,
        isPlaying: video.isPlaying === true,
        sceneIndex,
        activeSceneId: scene?.id ?? "",
        activeSceneLabel: scene?.label ?? scene?.id ?? "",
        episodeScenes: timing.scenes.map(({ id, label, startSec, endSec }) => ({
          id, label: label ?? id, startSec, endSec,
        })),
        pausedCheckpointId: VIDEO_CHECKPOINTS.some((cp) => cp.id === pausedCheckpointId && cp.episodeId === episodeId)
          ? pausedCheckpointId : undefined,
      };
    }
  }

  const exercise = record(source.exercise);
  const prompt = contextText(exercise.prompt, 320);
  const exerciseSource = exercise.source;
  if (prompt && (exerciseSource === "gd_practice" || exerciseSource === "gd_uerj_sheet" ||
      exerciseSource === "gd_epura_list" || exerciseSource === "calc_practice" ||
      exerciseSource === "fis_practice" || exerciseSource === "fis_exam_list" ||
      (subject === "fis1" && exerciseSource === "fis_p1"))) {
    const status = exercise.status;
    out.exercise = {
      source: exerciseSource,
      itemId: contextText(exercise.itemId, 100),
      topicKey: contextText(exercise.topicKey, 80),
      prompt,
      status: status === "correct" || status === "incorrect" || status === "viewing_solution" ? status : "unanswered",
      studentAttempt: contextText(exercise.studentAttempt, 180),
      diagnosticFeedback: contextText(exercise.diagnosticFeedback, 220),
      expectedSolution: contextText(exercise.expectedSolution, 240),
      exam: exerciseSource === "fis_p1" && exercise.exam === true,
    };
  }
  const chapterId = contextText(record(source.reading).chapterId, 100);
  if (chapterId) out.reading = { chapterId };
  if (subject === "fis1" && source.fisRoadmap) {
    const roadmap = record(source.fisRoadmap);
    const validId = (id: unknown): id is string => typeof id === "string" && ROADMAP_NODE_BY_ID.has(id);
    out.fisRoadmap = {
      node: validId(roadmap.node) ? roadmap.node : undefined,
      next: validId(roadmap.next) ? roadmap.next : undefined,
      mastered: Array.isArray(roadmap.mastered) ? [...new Set(roadmap.mastered.filter(validId).slice(0, 18))] : [],
    };
  }

  const labs = record(source.lab);
  const gd = record(labs.gd);
  const calc = record(labs.calc1);
  const physics = record(labs.fis1);
  if (subject === "gd" && Array.isArray(gd.points)) {
    out.lab = { gd: {
      activePresetId: null,
      points: gd.points.slice(0, 6).flatMap((value) => {
        const point = record(value);
        const label = contextText(point.label, 3);
        return label ? [{
          label,
          x: clampNum(point.x, -5, 5, 0),
          y: clampNum(point.y, -5, 5, 0),
          z: clampNum(point.z, -5, 5, 0),
        }] : [];
      }),
      hasLine: gd.hasLine === true,
      foldAngle: clampNum(gd.foldAngle, 0, 90, 0),
      showBisectors: gd.showBisectors === true,
      showXYZ: gd.showXYZ === true,
      showLateralPlane: gd.showLateralPlane === true,
    } };
  } else if (subject === "calc1" && labs.calc1 && typeof labs.calc1 === "object") {
    out.lab = { calc1: {
      ...DEFAULT_CALC_LAB_STATE,
      subMode: calc.subMode === "arrows" || calc.subMode === "intervals" ? calc.subMode : "graph",
      kind: VALID_CALC_KINDS.has(calc.kind as CalcFnKind) ? calc.kind as CalcFnKind : DEFAULT_CALC_LAB_STATE.kind,
      x0: clampNum(calc.x0, -100, 100, 0),
      h: clampNum(calc.h, 0, 100, 0),
    } };
  } else if (subject === "fis1" && labs.fis1 && typeof labs.fis1 === "object") {
    const mode = physics.subMode;
    const preset = contextText(physics.planarPresetId, 80);
    out.lab = { fis1: {
      ...DEFAULT_PHYSICS_LAB_STATE,
      subMode: mode === "bolt" || mode === "planar2d" || mode === "derivative" ? mode : DEFAULT_PHYSICS_LAB_STATE.subMode,
      boltTime: clampNum(physics.boltTime, 0, 100, 0),
      planarPresetId: VALID_PLANAR_PRESETS.has(preset) ? preset : DEFAULT_PHYSICS_LAB_STATE.planarPresetId,
    } };
  }

  const profile = record(source.studentProfile);
  if (source.studentProfile && typeof source.studentProfile === "object") {
    out.studentProfile = {
      xp: clampNum(profile.xp, 0, 1e9, 0),
      streak: clampNum(profile.streak, 0, 1e6, 0),
      weakTopics: (Array.isArray(profile.weakTopics) ? profile.weakTopics.slice(0, 4) : []).flatMap((value) => {
        const item = record(value);
        const topicKey = contextText(item.topicKey, 80);
        const attempts = clampNum(item.attempts, 0, 1e6, 0);
        return topicKey ? [{ topicKey, attempts, correct: clampNum(item.correct, 0, attempts, 0) }] : [];
      }),
      recentMistakes: (Array.isArray(profile.recentMistakes) ? profile.recentMistakes.slice(0, 3) : []).flatMap((value) => {
        const item = record(value);
        const summary = contextText(item.summary, 90);
        return summary ? [{ summary, topicKey: contextText(item.topicKey, 80), itemId: contextText(item.itemId, 80) }] : [];
      }),
    };
  }
  return out;
}

export function buildGroundedPromptContext(ctx?: TutorContextPacket): string {
  if (!ctx) return "";
  const lines: string[] = [];

  lines.push(`CONTEXTO ATUAL DO ALUNO (${ctx.subject.toUpperCase()} · aba "${ctx.section}"):`);
  if (ctx.fisRoadmap && ctx.subject === "fis1") {
    const mastered = new Set(ctx.fisRoadmap.mastered);
    const node = ROADMAP_NODE_BY_ID.get(ctx.fisRoadmap.node ?? "");
    const next = ROADMAP_NODE_BY_ID.get(ctx.fisRoadmap.next ?? "");
    const titles = (ids: string[]) => ids.map((id) => ROADMAP_NODE_BY_ID.get(id)?.title).filter(Boolean).join(", ");
    if (node) {
      lines.push(`- Etapa da trilha: ${node.title}. ${node.description}`);
      const missing = node.prerequisites.filter((id) => !mastered.has(id));
      if (missing.length) lines.push(`- Pré-requisitos pendentes: ${titles(missing)}.`);
      if (node.family) {
        const count = P1_OCCURRENCES.filter((entry) => entry.family === node.family).length;
        lines.push(`- Família identificada em ${count}/16 versões da P1 de 23/05/2025.`);
        const relation = P1_PLAYLIST_RELATIONS[node.family];
        if (relation) lines.push(`- Correspondência ${relation.status} com o vídeo ${relation.position}: ${relation.note}`);
      }
    }
    if (mastered.size) lines.push(`- Domínio demonstrado: ${titles([...mastered])}.`);
    if (next) lines.push(`- Etapa recomendada: ${next.title}.`);
    lines.push(`- Top Ten registrado na lousa: ${P1_TOP_TEN.notation}. ${P1_TOP_TEN.comparison}`);
  }

  if (ctx.video) {
    const v = ctx.video;
    const timing = findEpisodeDuration(v.playerId, v.episodeId);
    const details = resolveVideoDetails(v.playerId, v.episodeId, v.activeSceneId);
    const ts = formatClock(v.currentTimeSec);
    const dur = formatClock(timing?.duration ?? v.durationSec);

    lines.push(
      `- Assistindo videoaula: ${details?.title ?? v.episodeTitle} (episodeId="${v.episodeId}", playerId="${v.playerId}")`
    );
    lines.push(
      `- Timestamp atual: ${ts} / ${dur} (${v.isPlaying ? "em reprodução" : "pausado"})`
    );
    lines.push(
      `- Cena atual (#${v.sceneIndex + 1}): "${details?.sceneLabel ?? v.activeSceneLabel}"`
    );
    if (details?.subtitle) {
      lines.push(`- Legenda na tela: ${details.subtitle}`);
    }
    if (details?.script) {
      lines.push(`- Trecho narrado nesta cena: ${details.script.slice(0, 750)}`);
    }
    if (details?.extraNotes) {
      lines.push(`- Dados verificados da cena: ${details.extraNotes.slice(0, 500)}`);
    }
    if (details?.prevLabel || details?.nextLabel) {
      lines.push(
        `- Continuidade: anterior="${details.prevLabel ?? "início"}" | próxima="${details.nextLabel ?? "fim da aula"}"`
      );
    }

    const sceneMap = (timing?.scenes ?? []).slice(0, 10);
    if (sceneMap.length > 0) {
      lines.push(
        `- Capítulos verificados deste episódio (USE APENAS ESTES TIMESTAMPS se citar trechos): ${sceneMap
          .map((s) => `[${formatClock(s.startSec)} (${Math.round(s.startSec)}s) ${s.label ?? s.id}]`)
          .join(", ")}`
      );
    }

    if (v.pausedCheckpointId) {
      const cp = VIDEO_CHECKPOINTS.find((c) => c.id === v.pausedCheckpointId);
      if (cp) {
        lines.push(
          `- Pausa Inteligente ativa: "${cp.prompt}" (NÃO revele a letra certa diretamente se o aluno ainda estiver pensando; dê uma pista clara!)`
        );
      }
    }
  }

  if (ctx.exercise) {
    const ex = ctx.exercise;
    if (ex.source === "fis_p1" && ex.status === "unanswered") {
      lines.push(ex.exam ? "- Simulado em andamento. Ofereça apenas ajuda de navegação; omita dicas, fórmulas e respostas."
        : "- Desenvolva a autonomia. Explique um princípio ou faça uma pergunta orientadora antes de dar a resolução.");
    }
    lines.push(
      `- Exercício ativo (${ex.source}, tópico "${ex.topicKey}", status="${ex.status}"): ${ex.prompt.slice(0, 320)}`
    );
    if (ex.studentAttempt) {
      lines.push(`- Tentativa do aluno: ${ex.studentAttempt.slice(0, 180)}`);
    }
    if (ex.diagnosticFeedback) {
      lines.push(`- Diagnóstico do erro: ${ex.diagnosticFeedback.slice(0, 220)}`);
    }
    if (ex.source === "calc_practice") {
      const found = CALC_EXERCISES.find((e) => e.id === ex.itemId);
      if (found) {
        lines.push(`- Dica oficial: ${found.hint}`);
        if (ex.status !== "unanswered") {
          lines.push(`- Explicação oficial: ${found.explanation}`);
        } else {
          lines.push(
            `- [VERIFICAÇÃO INTERNA — NÃO ENTREGUE A RESPOSTA PRONTA, GUIE PASSO A PASSO]: ${found.explanation}`
          );
        }
      }
    } else if (ex.source === "fis_practice") {
      const found = PHYSICS_EXERCISES.find((e) => e.id === ex.itemId);
      if (found) {
        lines.push(`- Dica oficial: ${found.hint}`);
        if (ex.status !== "unanswered") {
          lines.push(`- Explicação oficial: ${found.explanation}`);
        } else {
          lines.push(
            `- [VERIFICAÇÃO INTERNA — GUIE SEM ENTREGAR DE CARA]: ${found.explanation}`
          );
        }
      }
    } else if (ex.source === "fis_exam_list") {
      const found = PHYSICS_EXAM_QUESTIONS.find((q) => q.id === ex.itemId);
      if (found) {
        lines.push(`- Enunciado P1/P2: ${found.statement.join(" ").slice(0, 360)}`);
        lines.push(
          `- Etapas verificadas: ${found.steps
            .slice(0, 4)
            .map((st) => `${st.item}: ${st.formula}`)
            .join(" | ")}`
        );
      }
    } else if (ex.expectedSolution) {
      lines.push(
        ex.status === "unanswered"
          ? `- [VERIFICAÇÃO INTERNA]: ${ex.expectedSolution.slice(0, 240)}`
          : `- Solução esperada: ${ex.expectedSolution.slice(0, 240)}`
      );
    }
  }

  if (ctx.reading) {
    if (ctx.subject === "gd") {
      const ch = LESSON_CHAPTERS.find((c) => c.id === ctx.reading?.chapterId);
      if (ch) {
        lines.push(
          `- Lendo apostila GD: "${ch.title}" | Pontos-chave: ${ch.keyTakeaways.slice(0, 3).join("; ")}`
        );
      }
    } else if (ctx.subject === "calc1") {
      const ch = CALC_LESSONS.find((c) => c.id === ctx.reading?.chapterId);
      if (ch) {
        lines.push(
          `- Lendo apostila Cálculo I: "${ch.title}" | Atenção: ${ch.watchOut}`
        );
      }
    }
  }

  if (ctx.lab?.gd && ctx.subject === "gd") {
    const pts = ctx.lab.gd.points
      .slice(0, 6)
      .map((p) => formatPointCoords(p.label, p.x, p.y, p.z))
      .join(", ");
    lines.push(
      `- Lab 3D/Épura aberto: pontos=[${pts || "nenhum"}], rebatimento=${ctx.lab.gd.foldAngle}°, bissetores=${ctx.lab.gd.showBisectors ? "ON" : "OFF"}, planoLateral=${ctx.lab.gd.showLateralPlane ? "ON (π'')" : "OFF"}`
    );
  } else if (ctx.lab?.calc1 && ctx.subject === "calc1") {
    lines.push(
      `- Lab de Funções aberto: subMode="${ctx.lab.calc1.subMode}", kind="${ctx.lab.calc1.kind}", x0=${ctx.lab.calc1.x0}, h=${ctx.lab.calc1.h}`
    );
  } else if (ctx.lab?.fis1 && ctx.subject === "fis1") {
    lines.push(
      `- Lab de Física aberto: subMode="${ctx.lab.fis1.subMode}", boltT=${ctx.lab.fis1.boltTime}s, planarPreset="${ctx.lab.fis1.planarPresetId}"`
    );
  }

  if (ctx.studentProfile) {
    const weak = ctx.studentProfile.weakTopics.slice(0, 4);
    if (weak.length > 0) {
      lines.push(
        `- Dificuldades recentes do aluno nesta disciplina: ${weak
          .map((w) => `${w.topicKey} (${w.correct}/${w.attempts})`)
          .join(", ")}`
      );
    }
    const mistakes = (ctx.studentProfile.recentMistakes ?? []).slice(0, 3);
    if (mistakes.length > 0) {
      lines.push(
        `- Erros recentes: ${mistakes.map((m) => m.summary.slice(0, 90)).join(" ; ")}`
      );
    }
  }

  return lines.join("\n");
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeDirectorCommand(
  raw: unknown
): TutorDirectorCommand | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: TutorDirectorCommand = {};

  if (typeof obj.presetId === "string" && VALID_GD_PRESETS.has(obj.presetId)) {
    out.presetId = obj.presetId;
  }

  if (Array.isArray(obj.points) && obj.points.length > 0) {
    const validPts = obj.points
      .slice(0, 5)
      .map((p, idx) => {
        if (!p || typeof p !== "object") return null;
        const pt = p as Record<string, unknown>;
        if (
          typeof pt.x !== "number" ||
          typeof pt.y !== "number" ||
          typeof pt.z !== "number" ||
          !Number.isFinite(pt.x) ||
          !Number.isFinite(pt.y) ||
          !Number.isFinite(pt.z)
        ) {
          return null;
        }
        const label =
          typeof pt.label === "string" && /^[A-Za-z0-9]{1,3}$/.test(pt.label.trim())
            ? pt.label.trim().toUpperCase()
            : String.fromCharCode(65 + idx);
        return {
          label,
          x: clampNum(pt.x, -5, 5, 0),
          y: clampNum(pt.y, -5, 5, 0),
          z: clampNum(pt.z, -5, 5, 0),
        };
      })
      .filter((x): x is { label: string; x: number; y: number; z: number } => Boolean(x));
    if (validPts.length > 0) out.points = validPts;
  }

  if (typeof obj.connectLine === "boolean") out.connectLine = obj.connectLine;
  if (typeof obj.foldAngle === "number" && Number.isFinite(obj.foldAngle)) {
    out.foldAngle = clampNum(obj.foldAngle, 0, 90, 0);
  }
  if (
    obj.cameraPreset === "iso" ||
    obj.cameraPreset === "profile" ||
    obj.cameraPreset === "front" ||
    obj.cameraPreset === "top"
  ) {
    out.cameraPreset = obj.cameraPreset;
  }
  if (typeof obj.showBisectors === "boolean") out.showBisectors = obj.showBisectors;
  if (typeof obj.showXYZ === "boolean") out.showXYZ = obj.showXYZ;
  if (typeof obj.showLateralPlane === "boolean") out.showLateralPlane = obj.showLateralPlane;

  if (obj.spotlight && typeof obj.spotlight === "object") {
    const sp = obj.spotlight as Record<string, unknown>;
    if (typeof sp.target === "string" && VALID_SPOTLIGHTS.has(sp.target as SpotlightTarget)) {
      out.spotlight = {
        target: sp.target as SpotlightTarget,
        pointLabel:
          typeof sp.pointLabel === "string" ? sp.pointLabel.trim().slice(0, 3) : undefined,
        caption:
          typeof sp.caption === "string" ? sp.caption.trim().slice(0, 48) : "Destaque",
        professor: sp.professor === "epura" ? "epura" : "monge",
      };
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Strictly validates every action returned by the LLM against real timings.json
 * and registered simulator presets so hallucinated links or parameters are dropped.
 */
export function validateTutorActions(
  rawActions: unknown,
  rawDirector: unknown,
  subject: SubjectKey
): { actions: TutorAction[]; director?: TutorDirectorCommand } {
  const director = subject === "gd" ? sanitizeDirectorCommand(rawDirector) : undefined;
  const actions: TutorAction[] = [];

  if (!Array.isArray(rawActions)) {
    return { actions, director };
  }

  for (const item of rawActions.slice(0, 3)) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    const label =
      typeof a.label === "string" && a.label.trim()
        ? a.label.trim().slice(0, 60)
        : "Abrir";

    if (a.type === "jump_video_time") {
      const playerId = a.playerId as VideoPlayerId;
      const episodeId = typeof a.episodeId === "string" ? a.episodeId.trim() : "";
      if (!playerId || !Object.hasOwn(TIMINGS_FILES, playerId) || !episodeId) continue;
      const timing = findEpisodeDuration(playerId, episodeId);
      if (!timing) continue;
      if (
        typeof a.timeSec !== "number" ||
        !Number.isFinite(a.timeSec) ||
        a.timeSec < 0 ||
        a.timeSec > timing.duration
      ) {
        continue;
      }
      const timeSec = Math.min(a.timeSec, Math.max(0, timing.duration - 1));
      actions.push({
        type: "jump_video_time",
        playerId,
        episodeId,
        timeSec: Math.round(timeSec),
        label,
      });
    } else if (a.type === "open_gd_lab") {
      const cmd = sanitizeDirectorCommand(a.command);
      if (cmd) {
        actions.push({ type: "open_gd_lab", label, command: cmd });
      }
    } else if (a.type === "open_calc_lab") {
      const presetId =
        typeof a.presetId === "string" && VALID_CALC_PRESETS.has(a.presetId)
          ? a.presetId
          : undefined;
      const st =
        a.state && typeof a.state === "object"
          ? (a.state as Partial<CalcLabState>)
          : undefined;
      const safeState: Partial<CalcLabState> = {};
      if (st?.subMode === "graph" || st?.subMode === "arrows" || st?.subMode === "intervals") {
        safeState.subMode = st.subMode;
      }
      if (st?.kind && VALID_CALC_KINDS.has(st.kind)) {
        safeState.kind = st.kind;
      }
      if (typeof st?.x0 === "number" && Number.isFinite(st.x0)) {
        safeState.x0 = clampNum(st.x0, -5, 5, 1);
      }
      if (typeof st?.h === "number" && Number.isFinite(st.h)) {
        safeState.h = clampNum(st.h, 0.05, 3, 1);
      }
      if (typeof st?.showTangent === "boolean") safeState.showTangent = st.showTangent;
      if (typeof st?.showSecant === "boolean") safeState.showSecant = st.showSecant;
      if (typeof st?.showDomainImage === "boolean") {
        safeState.showDomainImage = st.showDomainImage;
      }
      if (presetId || Object.keys(safeState).length > 0) {
        actions.push({
          type: "open_calc_lab",
          label,
          presetId,
          state: Object.keys(safeState).length > 0 ? safeState : undefined,
        });
      }
    } else if (a.type === "open_physics_lab") {
      const st =
        a.state && typeof a.state === "object"
          ? (a.state as Partial<PhysicsLabState>)
          : undefined;
      if (!st) continue;
      const safeState: Partial<PhysicsLabState> = {};
      if (st.subMode === "bolt" || st.subMode === "derivative" || st.subMode === "planar2d") {
        safeState.subMode = st.subMode;
      }
      if (typeof st.boltTime === "number" && Number.isFinite(st.boltTime)) {
        safeState.boltTime = clampNum(st.boltTime, 0, 9.58, 2.88);
      }
      if (
        typeof st.planarPresetId === "string" &&
        VALID_PLANAR_PRESETS.has(st.planarPresetId)
      ) {
        safeState.planarPresetId = st.planarPresetId;
      }
      if (Array.isArray(st.polyTerms) && st.polyTerms.length > 0) {
        const cleanTerms = st.polyTerms
          .slice(0, 4)
          .filter(
            (t) =>
              t &&
              typeof t.coef === "number" &&
              typeof t.exp === "number" &&
              Number.isFinite(t.coef) &&
              Number.isFinite(t.exp)
          )
          .map((t) => ({
            coef: clampNum(t.coef, -20, 20, 1),
            exp: clampNum(t.exp, -5, 12, 2),
          }));
        if (cleanTerms.length > 0) safeState.polyTerms = cleanTerms;
      }
      if (Object.keys(safeState).length > 0) {
        actions.push({ type: "open_physics_lab", label, state: safeState });
      }
    }
  }

  return { actions, director };
}
