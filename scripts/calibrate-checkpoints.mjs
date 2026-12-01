/**
 * Calibrates exact `triggerSec` timestamps for VIDEO_CHECKPOINTS in `src/lib/video-checkpoints.ts`
 * by listening to the clean generated MP3/WAV files with `gemini-3.8-flash`.
 *
 * For each checkpoint, finds the exact second right AFTER the professor asks the question
 * and BEFORE giving away the answer!
 *
 * Usage:
 *   node scripts/calibrate-checkpoints.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { loadEnvLocal } from "./lib/tts-episode-builder.mjs";

const AUDIO_MAP = [
  { group: "physics", dir: "public/audio/physics", ext: ".mp3" },
  { group: "gd-list", dir: "public/audio/gd-list", ext: ".mp3" },
  { group: "calc-video", dir: "public/audio/calc-video", ext: ".wav" },
  { group: "calc-list", dir: "public/audio/calc-list", ext: ".mp3" },
  { group: "video", dir: "public/audio/video", ext: ".wav" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function resolveEpisodeAudio(episodeId) {
  for (const entry of AUDIO_MAP) {
    const p = path.resolve(process.cwd(), entry.dir, `${episodeId}${entry.ext}`);
    const tPath = path.resolve(process.cwd(), entry.dir, "timings.json");
    if (fs.existsSync(p)) {
      const timings = fs.existsSync(tPath)
        ? JSON.parse(fs.readFileSync(tPath, "utf8"))[episodeId]
        : null;
      return { filePath: p, ext: entry.ext, timings };
    }
  }
  return null;
}

function parseCheckpointsFromTs(tsPath) {
  const src = fs.readFileSync(tsPath, "utf8");
  const blocks = [
    ...src.matchAll(
      /\{\s*id:\s*"(cp-[^"]+)"[\s\S]*?episodeId:\s*"([^"]+)"[\s\S]*?sceneId:\s*"([^"]+)"[\s\S]*?anchorPhrase:\s*"([^"]+)"[\s\S]*?triggerSceneRatio:\s*([0-9.]+)[\s\S]*?prompt:\s*"([^"]+)"/g
    ),
  ];
  return blocks.map((m) => ({
    id: m[1],
    episodeId: m[2],
    sceneId: m[3],
    anchorPhrase: m[4],
    triggerSceneRatio: Number(m[5]),
    prompt: m[6],
  }));
}

async function calibrateEpisode(apiKey, episodeId, cps) {
  const resolved = resolveEpisodeAudio(episodeId);
  if (!resolved) return {};

  const { filePath, ext, timings } = resolved;
  const stat = fs.statSync(filePath);
  if (stat.size > 11.5 * 1024 * 1024) {
    // Fallback cleanly to scene timings when raw WAV is oversized
    const out = {};
    for (const cp of cps) {
      const sc = timings?.scenes?.find((s) => s.id === cp.sceneId);
      if (sc) {
        out[cp.id] = Number(
          (sc.startSec + (sc.endSec - sc.startSec) * cp.triggerSceneRatio).toFixed(2)
        );
      }
    }
    return out;
  }

  const mimeType = ext === ".wav" ? "audio/wav" : "audio/mpeg";
  const b64 = fs.readFileSync(filePath).toString("base64");

  const sceneWindowText = cps
    .map((cp) => {
      const sc = timings?.scenes?.find((s) => s.id === cp.sceneId);
      const range = sc ? `[${sc.startSec.toFixed(1)}s .. ${sc.endSec.toFixed(1)}s]` : "[unknown]";
      return `- id: "${cp.id}" | cena: "${cp.sceneId}" ${range} | frase-âncora falada: "${cp.anchorPhrase}" | pergunta do card: "${cp.prompt}"`;
    })
    .join("\n");

  const instruction = [
    "Ouça este áudio de aula e encontre o instante EXATO em segundos (número decimal com 1 casa, ex.: 18.4) para pausar o vídeo em cada checkpoint abaixo.",
    "REGRA CRÍTICA: o timestamp deve cair EXATAMENTE 0.1s–0.3s APÓS o locutor TERMINAR de pronunciar a 'frase-âncora falada' (a pergunta retórica ou dúvida), e STRICTAMENTE ANTES de pronunciar a próxima frase (a resposta ou explicação)!",
    "Use as janelas de cena fornecidas como referência obrigatória (triggerSec precisa estar dentro da janela [startSec .. endSec] daquela cena!).",
    "",
    "Checkpoints para localizar:",
    sceneWindowText,
    "",
    "Responda ESTRITAMENTE em JSON no formato: { \"<id>\": number }.",
  ].join("\n");

  for (let attempt = 1; attempt <= 5; attempt++) {
    let res;
    try {
      res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: AbortSignal.timeout(60000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType, data: b64 } },
                  { text: instruction },
                ],
              },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
            },
          }),
        }
      );
    } catch (err) {
      console.log(`   ⚠️ ${episodeId} tentativa ${attempt}: ${err.message}`);
      await sleep(3000 * attempt);
      continue;
    }

    if (res.status === 429 || res.status === 503) {
      const waitMs = 5000 + attempt * 4000;
      console.log(`   ⏳ ${episodeId} rate limit (${res.status}), aguardando ${Math.round(waitMs / 1000)}s...`);
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }

    const j = await res.json();
    const raw = j.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    try {
      const parsed = JSON.parse(raw);
      const clamped = {};
      for (const cp of cps) {
        const sc = timings?.scenes?.find((s) => s.id === cp.sceneId);
        let val = Number(parsed[cp.id]);
        if (!Number.isFinite(val) && sc) {
          val = sc.startSec + (sc.endSec - sc.startSec) * cp.triggerSceneRatio;
        }
        if (sc) {
          const minSec = sc.startSec + 0.8;
          const maxSec = Math.max(minSec, sc.endSec - 0.15);
          val = Math.max(minSec, Math.min(maxSec, val));
        }
        if (Number.isFinite(val)) {
          clamped[cp.id] = Number(val.toFixed(2));
        }
      }
      return clamped;
    } catch {
      return {};
    }
  }
  return {};
}

async function main() {
  loadEnvLocal();
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const tsPath = path.resolve(process.cwd(), "src/lib/video-checkpoints.ts");
  const checkpoints = parseCheckpointsFromTs(tsPath);
  const byEpisode = new Map();
  for (const cp of checkpoints) {
    if (!byEpisode.has(cp.episodeId)) byEpisode.set(cp.episodeId, []);
    byEpisode.get(cp.episodeId).push(cp);
  }

  console.log(`⏱️ Calibrando ${checkpoints.length} checkpoints em ${byEpisode.size} episódios via Gemini 3.8 Flash...`);

  const allCalibrated = {};
  for (const [epId, cps] of byEpisode.entries()) {
    const res = await calibrateEpisode(apiKey, epId, cps);
    Object.assign(allCalibrated, res);
    console.log(`   ✓ ${epId}: ${JSON.stringify(res)}`);
    await sleep(600);
  }

  let tsText = fs.readFileSync(tsPath, "utf8");
  for (const [cpId, sec] of Object.entries(allCalibrated)) {
    const pattern = new RegExp(
      `(id:\\s*"${cpId}",[\\s\\S]*?anchorPhrase:\\s*"[^"]+",\\s*)(?:triggerSec:\\s*[0-9.]+,\\s*)?(triggerSceneRatio:)`,
      "m"
    );
    tsText = tsText.replace(pattern, `$1triggerSec: ${sec},\n    $2`);
  }
  fs.writeFileSync(tsPath, tsText, "utf8");
  console.log("✅ triggerSec atualizado em src/lib/video-checkpoints.ts!");
}

main().catch((err) => {
  console.error("Erro:", err);
  process.exit(1);
});
