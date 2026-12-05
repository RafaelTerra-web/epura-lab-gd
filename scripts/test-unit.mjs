import test from "node:test";
import assert from "node:assert/strict";
import { gradeP1Field } from "../src/lib/physics-p1-grading.ts";
import { formatP1Value, generateP1Exam, generateP1Problem } from "../src/lib/physics-p1-practice.ts";
import { P1_FAMILIES, P1_HISTORICAL, P1_OCCURRENCES, PHYSICS_PLAYLIST } from "../src/lib/physics-p1-sources.ts";
import { evaluateRoadmap, mergeP1Attempts, normalizeP1Attempts, p1AttemptKey, PHYSICS_ROADMAP, recommendPhysicsNode } from "../src/lib/physics-roadmap.ts";

test("Física P1: dependências acíclicas e estrutura histórica conferida", () => {
  const nodes = new Map(PHYSICS_ROADMAP.map((node) => [node.id, node]));
  assert.equal(nodes.size, PHYSICS_ROADMAP.length);
  for (const node of nodes.values()) {
    for (const prerequisite of node.prerequisites) {
      assert.ok(nodes.get(prerequisite).column < node.column, `${prerequisite} → ${node.id}`);
    }
  }
  assert.equal(PHYSICS_PLAYLIST.length, 20);
  assert.equal(P1_HISTORICAL.length, 16);
  assert.equal(P1_OCCURRENCES.length, 64);
  assert.equal(P1_OCCURRENCES.flatMap((entry) => entry.items).length, 320);
  const frequencies = Object.fromEntries(Object.keys(P1_FAMILIES).map(
    (family) => [family, P1_OCCURRENCES.filter((entry) => entry.family === family).length],
  ));
  assert.deepEqual(frequencies, { kinematics: 16, pendulum: 4, dome: 4, loop: 4, bowl: 4, painter: 8, chain: 8, ramp: 16 });
});

test("Física P1: variações, domínios físicos e correção matemática", () => {
  for (let seed = 0; seed < 128; seed++) {
    assert.deepEqual(generateP1Exam(seed).map(({ family }) => P1_FAMILIES[family].question), [1, 2, 3, 4]);
    for (const family of Object.keys(P1_FAMILIES)) {
      const question = generateP1Problem(family, seed);
      assert.deepEqual(question, generateP1Problem(family, seed));
      assert.equal(question.items.length, 5);
      const fields = question.items.flatMap((item) => item.fields);
      for (const field of fields) {
        const answer = formatP1Value(field.expected);
        assert.equal(gradeP1Field(field, answer), "correct", `${family}/${seed} ${field.label}: ${answer}`);
      }
      if (family === "kinematics") assert.ok(question.parameters.peak > 0 && question.parameters.peak < question.parameters.hit);
      if (["pendulum", "dome", "loop", "bowl"].includes(family)) {
        assert.ok(question.parameters.support >= 0);
        assert.ok(question.parameters.startHeight >= question.parameters.height);
      }
    }
  }
  const field = { label: "vᵧ", unit: "m/s", expected: [{ coef: 8, exp: 1 }, { coef: -1.5, exp: 2 }] };
  assert.equal(gradeP1Field(field, "t(8−3t/2) m/s"), "correct");
  assert.equal(gradeP1Field(field, "8t−1,5t² m/s²"), "unit");
  assert.equal(gradeP1Field(field, "t(3t/2−8)"), "sign");
  assert.equal(gradeP1Field(field, "1/0"), "syntax");
  assert.equal(gradeP1Field({ label: "ângulo", unit: "°", expected: 60 }, "60°"), "correct");
});

test("Física P1: prática independente, revisão e sincronização de tentativas", () => {
  const now = 1_800_000_000_000;
  assert.equal(recommendPhysicsNode(evaluateRoadmap({}, ["fis-p1-decifrando"], now)).node.id, "symbols");
  const records = [1, 2].map((variant) => ({ node: "kinematics", variant, correct: 5, total: 5, usedHints: false, at: now - variant }));
  const a = { [p1AttemptKey(records[0])]: records[0] };
  const b = { [p1AttemptKey(records[1])]: records[1], spam: { ...records[1], node: "invalid" } };
  const merged = mergeP1Attempts(a, b);
  assert.equal(Object.keys(normalizeP1Attempts(merged)).length, 2);
  assert.equal(evaluateRoadmap(a, [], now).find(({ node }) => node.id === "kinematics").state, "started");
  assert.equal(evaluateRoadmap(merged, [], now).find(({ node }) => node.id === "kinematics").state, "mastered");
  assert.equal(evaluateRoadmap(merged, [], now + 8 * 86_400_000).find(({ node }) => node.id === "kinematics").state, "review");
  const combined = mergeUserProgress({ ...DEFAULT_PROGRESS, fisP1Attempts: a }, { fisP1Attempts: b });
  assert.deepEqual(combined.fisP1Attempts, merged);
});
import fs from "node:fs";
import path from "node:path";

import {
  formatTextForSpeech,
  segmentTextForTts,
  IncrementalSentenceExtractor,
} from "../src/lib/speech-formatter.ts";
import { audioCoordinator } from "../src/lib/audio-coordinator.ts";
import {
  DEFAULT_PROGRESS,
  mergeUserProgress,
  stripSensitiveFields,
} from "../src/lib/storage.ts";
import {
  acquireConcurrencySlot,
  checkRateLimit,
} from "../src/lib/rate-limit.ts";
import {
  sanitizeDirectorCommand,
  sanitizeTutorContext,
  validateTutorActions,
} from "../src/lib/server/tutor-context-resolver.ts";
import {
  classifyTriedro,
  getLineProjectionLabels,
  getProjectionLabels,
} from "../src/lib/gd-math.ts";
import { getSceneLink, readSharedScene } from "../src/lib/scene-link.ts";
import {
  DEFAULT_CHECKPOINT_COUNTDOWN_SEC,
  resolveCheckpointTimeSec,
  VIDEO_CHECKPOINTS,
} from "../src/lib/video-checkpoints.ts";

import { PHYSICS_EXERCISES } from "../src/lib/physics-exercises.ts";
import { PLANAR_PRESETS, evalPlanarAvg, evalPlanarPreset, normalizePlanarInterval } from "../src/lib/physics-math.ts";

test("Physics Lab keeps an ordered interval as the start slider passes the old end", () => {
  const preset = PLANAR_PRESETS.find((p) => p.id === "board-curve");
  const shifted = normalizePlanarInterval(preset, 2.5, 1);
  assert.deepEqual(shifted, { t1: 2.5, t2: 3 });
  assert.deepEqual(normalizePlanarInterval(preset, 999, 1), { t1: 2.9, t2: 3.4 });
  assert.deepEqual(normalizePlanarInterval(preset, -10, 999), { t1: 0.6, t2: 3.4 });
  assert.equal(evalPlanarAvg(preset, shifted.t1, shifted.t2).vyMed, -2.75);
});

test("Physics practice opens the exact interval used in existing question explanations", () => {
  for (const [id, start, end, expected] of [
    ["fv-1", 1, 3, [2, -0.5]],
    ["fp-2", 0, 2, [6, -10]],
  ]) {
    const { labState } = PHYSICS_EXERCISES.find((exercise) => exercise.id === id);
    const preset = PLANAR_PRESETS.find((p) => p.id === labState.planarPresetId);
    assert.deepEqual([labState.planarT1, labState.planarT2], [start, end]);
    const avg = evalPlanarAvg(preset, start, end);
    assert.deepEqual(id === "fv-1" ? [avg.vxMed, avg.vyMed] : [avg.axMed, avg.ayMed], expected);
  }
});

test("Physics vector extension includes four distinct keys and consistent numerical results", () => {
  const items = PHYSICS_EXERCISES.filter(({ id }) => ["fv-3", "fv-4", "fv-5", "fv-6"].includes(id));
  assert.equal(items.length, 4);
  assert.ok(items.every(({ track, options, hint, explanation }) =>
    track === "fis_vetores2d" && new Set(options).size === 4 && hint && explanation));
  assert.deepEqual(items.map(({ correctIndex }) => correctIndex), [1, 2, 3, 0]);

  const preset = PLANAR_PRESETS.find((p) => p.id === "p1-q11");
  const avg = evalPlanarAvg(preset, 1, 3);
  const top = evalPlanarPreset(preset, 3);
  assert.deepEqual([avg.vxMed, avg.vyMed, top.vx, top.vy], [40, 10, 40, 0]);
  assert.deepEqual([top.ax, top.ay, top.vx * top.ax + top.vy * top.ay], [0, -10, 0]);
});

test("speech-formatter: LaTeX nested braces, GD notations, calculus & physics", () => {
  const frac = formatTextForSpeech(String.raw`$\frac{x^{2}+1}{x-1}$`);
  assert.match(frac, /x ao quadrado\s*\+\s*1 sobre x\s*-\s*1/);

  const root = formatTextForSpeech(String.raw`$\sqrt{x^{2}+1}$`);
  assert.match(root, /raiz quadrada de x ao quadrado\s*\+\s*1/);

  const gd = formatTextForSpeech("O ponto (A)(+2; -5; +3) está no 4º Diedro, e π' é vertical.");
  assert.match(gd, /ponto A de coordenadas mais 2, menos 5 e mais 3/);
  assert.match(gd, /quarto Diedro/);
  assert.match(gd, /pi linha/);
  assert.doesNotMatch(gd, /ponto ponto/i);

  const calc = formatTextForSpeech("Se g'(x) = 3x² e D_f = ℝ, veja (por ex., x > 0) e 2 * 3 * 4.");
  assert.match(calc, /g linha de \(x\)/);
  assert.match(calc, /domínio de f/);
  assert.doesNotMatch(calc, /por por exemplo/);
  assert.match(calc, /2 \* 3 \* 4/);

  const phys = formatTextForSpeech("A v_{méd} = Δx/Δt em m/s².");
  assert.match(phys, /velocidade média/);
  assert.match(phys, /delta x sobre delta t/);
  assert.match(phys, /metros por segundo ao quadrado/);
});

test("speech-formatter: long response (>1400 chars) segments without truncation and O(N) speed", () => {
  const longText = Array.from(
    { length: 22 },
    (_, i) => `Na etapa ${i + 1}, calculamos a derivada de x elevado a ${i + 2} usando a regra da potência.`
  ).join(" ");
  assert.ok(longText.length > 1400);

  const segs = segmentTextForTts(longText, { maxChars: 540 });
  assert.ok(segs.length >= 3);
  const rejoined = segs.map((s) => s.spokenText).join(" ");
  assert.match(rejoined, /etapa 1\b/);
  assert.match(rejoined, /etapa 22\b/);

  // O(N) performance check on 50 KB input
  const huge = "Passo seguinte com x² + 1. ".repeat(1800);
  const t0 = performance.now();
  const hugeSegs = segmentTextForTts(huge);
  const elapsedMs = performance.now() - t0;
  assert.ok(hugeSegs.length > 10);
  assert.ok(elapsedMs < 500, `Expected <500ms, got ${elapsedMs}ms`);
});

test("IncrementalSentenceExtractor: protects p. ex. and emits complete sentences", () => {
  const ext = new IncrementalSentenceExtractor();
  const c1 = ext.push("Veja, p. ex. o caso de derivada de x ao cubo. ");
  assert.equal(c1.length, 1);
  assert.match(c1[0], /p\. ex\./);
  const c2 = ext.push("Depois aplicamos o tombo no expoente.");
  assert.equal(c2.length, 0);
  const tail = ext.flush();
  assert.equal(tail.length, 1);
});

test("audioCoordinator: mutual exclusion and manual pause never auto-resumes", () => {
  let videoPaused = 0;
  let videoResumed = 0;
  let profStopped = 0;

  audioCoordinator.stopAll("test_reset");
  audioCoordinator.claim({
    kind: "video",
    id: "gd_motion",
    label: "EP. 01",
    stop: () => { videoPaused++; },
    pause: () => { videoPaused++; },
    resume: () => { videoResumed++; },
    meta: {
      episodeId: "ep01",
      episodeTitle: "EP. 01",
      getCurrentTime: () => 42,
      durationSec: 120,
    },
  });

  // Professor speaks while video playing -> pauses video & records pausedLesson
  audioCoordinator.claim({
    kind: "professor",
    id: "prof-1",
    label: "Professor IA",
    stop: () => { profStopped++; },
  });
  assert.equal(videoPaused, 1);
  assert.equal(audioCoordinator.getSnapshot().pausedLesson?.episodeId, "ep01");

  // Professor releases naturally -> video must NOT auto-resume
  audioCoordinator.release("professor", "prof-1");
  assert.equal(videoResumed, 0);
  assert.equal(profStopped, 0);

  // Explicit resume works
  assert.equal(audioCoordinator.resumePausedLesson(), true);
  assert.equal(videoResumed, 1);

  // Manual video pause clears pausedLesson so "(>) Continuar aula" never appears
  audioCoordinator.notifyManualVideoPause("gd_motion");
  audioCoordinator.claim({
    kind: "professor",
    id: "prof-2",
    label: "Professor IA",
    stop: () => {},
  });
  assert.equal(audioCoordinator.getSnapshot().pausedLesson, null);
  audioCoordinator.stopAll("cleanup");
});

test("storage: strips customGeminiKey and union-merges progress without empty overwrite", () => {
  const dirty = {
    ...DEFAULT_PROGRESS,
    xp: 120,
    preferences: {
      ...DEFAULT_PROGRESS.preferences,
      customGeminiKey: "AIza-secret-should-never-persist",
    },
  };

  const clean = stripSensitiveFields(dirty);
  assert.equal("customGeminiKey" in clean.preferences, false);

  const remote = {
    ...DEFAULT_PROGRESS,
    xp: 250,
    streak: 5,
    watchedEpisodes: ["ep01"],
    rewardedItems: { "gd-ep:ep01": true },
    preferences: { ...DEFAULT_PROGRESS.preferences, voiceRate: 1.25 },
    updatedAt: "2026-01-01T10:00:00.000Z",
  };
  // Fresh empty local profile must NEVER overwrite remote preferences/streak
  const merged = mergeUserProgress(DEFAULT_PROGRESS, remote);
  assert.equal(merged.streak, 5);
  assert.equal(merged.preferences.voiceRate, 1.25);
  assert.deepEqual(merged.watchedEpisodes, ["ep01"]);
  assert.equal(merged.rewardedItems["gd-ep:ep01"], true);
});

test("rate-limit: sliding window and bounded concurrency slots", () => {
  const key = `unit-rl-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
  const blocked = checkRateLimit(key, 2, 10_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  const s1 = acquireConcurrencySlot("unit-conc", 1);
  assert.ok(s1);
  assert.equal(acquireConcurrencySlot("unit-conc", 1), null);
  s1();
  const s2 = acquireConcurrencySlot("unit-conc", 1);
  assert.ok(s2);
  s2();
});

test("tutor-context-resolver: sanitizes hostile context and validates timestamps/director", () => {
  const sanitized = sanitizeTutorContext(
    {
      subject: 999,
      video: { playerId: "gd_motion", episodeId: "fake", episodeScenes: [null] },
      exercise: { prompt: {} },
      studentProfile: { weakTopics: [null] },
    },
    "gd"
  );
  assert.equal(sanitized?.subject, "gd");
  assert.equal(sanitized?.video?.episodeScenes?.length ?? 0, 0);

  const dir = sanitizeDirectorCommand({
    points: [{ label: "A", x: 999, y: -999, z: 2 }],
    foldAngle: 500,
    cameraPreset: "iso",
  });
  assert.equal(dir?.points?.[0].x, 5);
  assert.equal(dir?.points?.[0].y, -5);
  assert.equal(dir?.foldAngle, 90);

  const { actions: validActions } = validateTutorActions(
    [
      {
        type: "jump_video_time",
        playerId: "gd_motion",
        episodeId: "ep01-monge",
        timeSec: 12,
        label: "Ir para 0:12",
      },
      {
        type: "jump_video_time",
        playerId: "gd_motion",
        episodeId: "ep01-monge",
        timeSec: 99999,
        label: "Alucinado",
      },
    ],
    undefined,
    "gd"
  );
  assert.equal(validActions.length, 1);
  assert.equal(validActions[0].type, "jump_video_time");
});

test("gd-math & scene-link: Triedro (π'') labels, classification, speech, and shared scene round-trip", () => {
  const uerjPt = getProjectionLabels("A", "uerj");
  assert.equal(uerjPt.lateral, "A''");
  assert.equal(uerjPt.plShort, "π''");
  const isoPt = getProjectionLabels("A", "iso");
  assert.equal(isoPt.lateral, "A₃");
  assert.equal(isoPt.plShort, "π₃");

  assert.equal(getLineProjectionLabels("r", "uerj").lateral, "r''");
  assert.equal(getLineProjectionLabels("r", "iso").lateral, "r₃");

  const t1 = classifyTriedro(3, 4, 2, "A", "uerj");
  assert.equal(t1.badge, "1º Triedro");
  assert.match(t1.lateralDescription, /A''/);

  const tNeg = classifyTriedro(-2, 3, 1, "B", "uerj");
  assert.match(tNeg.sideOfLateral, /esquerda/);

  const tOnPl = classifyTriedro(0, 2, 3, "C", "uerj");
  assert.match(tOnPl.badge, /Sobre π''/);

  const spoken = formatTextForSpeech("No plano π'', a projeção A'' e r'' ficam à esquerda.");
  assert.match(spoken, /pi duas linhas/);
  assert.match(spoken, /A duas linhas/);
  assert.match(spoken, /r duas linhas/);

  const baseScene = {
    points: [{ id: "a", label: "A", x: 3, y: 4, z: 2, color: "#1E56A0" }],
    segments: [],
    foldAngle: 45,
    notation: "uerj",
    showXYZ: true,
    showBisectors: false,
  };
  const legacyUrl = new URL(getSceneLink("https://exataslab.uerj.br/", baseScene));
  const decodedLegacy = readSharedScene(legacyUrl.hash);
  assert.ok(decodedLegacy);
  assert.equal(decodedLegacy.showLateralPlane, undefined);

  const triedroUrl = new URL(
    getSceneLink("https://exataslab.uerj.br/", { ...baseScene, showLateralPlane: true })
  );
  const decodedTriedro = readSharedScene(triedroUrl.hash);
  assert.ok(decodedTriedro);
  assert.equal(decodedTriedro.showLateralPlane, true);
});

test("video-checkpoints: 18s countdown, rhetorical/doubt anchors, and valid audio timings", () => {
  assert.equal(DEFAULT_CHECKPOINT_COUNTDOWN_SEC, 18);
  assert.ok(VIDEO_CHECKPOINTS.length >= 15);

  const timingsFiles = [
    "public/audio/video/timings.json",
    "public/audio/gd-list/timings.json",
    "public/audio/calc-video/timings.json",
    "public/audio/calc-list/timings.json",
    "public/audio/physics/timings.json",
  ];
  const timingsByEp = {};
  for (const relPath of timingsFiles) {
    const abs = path.resolve(process.cwd(), relPath);
    if (!fs.existsSync(abs)) continue;
    Object.assign(timingsByEp, JSON.parse(fs.readFileSync(abs, "utf8")));
  }

  const seenIds = new Set();
  for (const cp of VIDEO_CHECKPOINTS) {
    assert.equal(seenIds.has(cp.id), false, `Duplicate checkpoint id: ${cp.id}`);
    seenIds.add(cp.id);
    assert.equal(cp.countdownSec, 18, `Expected 18s countdown on ${cp.id}`);
    assert.ok(
      cp.triggerKind === "rhetorical_question" || cp.triggerKind === "common_doubt",
      `Invalid triggerKind on ${cp.id}`
    );
    assert.ok(cp.anchorPhrase && cp.anchorPhrase.trim().length >= 8, `Missing anchorPhrase on ${cp.id}`);
    assert.equal(
      cp.options.filter((o) => o.correct).length,
      1,
      `Expected exactly 1 correct option on ${cp.id}`
    );

    const epTiming = timingsByEp[cp.episodeId];
    assert.ok(epTiming, `Missing timings.json entry for episode ${cp.episodeId}`);
    const sc = epTiming.scenes.find((s) => s.id === cp.sceneId);
    assert.ok(sc, `Missing scene ${cp.sceneId} in ${cp.episodeId}`);
    const resolved = resolveCheckpointTimeSec(cp, epTiming.scenes);
    assert.ok(
      resolved >= sc.startSec && resolved <= sc.endSec,
      `${cp.id}: trigger ${resolved}s outside [${sc.startSec}, ${sc.endSec}]`
    );
  }
});
