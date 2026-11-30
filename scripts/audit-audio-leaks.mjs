/**
 * Audits generated TTS episode audio files for spoken prompt leaks
 * ("leia em português", "voz masculina", "didática", "calma", "pausas naturais", etc.)
 * using Gemini 3.8 Flash multimodal audio understanding + wordCount/duration heuristics.
 *
 * Usage:
 *   node scripts/audit-audio-leaks.mjs
 *   node scripts/audit-audio-leaks.mjs --only-list=fis-ep01,fis-ep02,gd-list-b1
 */

import fs from "node:fs";
import path from "node:path";
import { extractEpisodesFromTs, loadEnvLocal } from "./lib/tts-episode-builder.mjs";

const REPORT_PATH = path.resolve(
  "C:\\Users\\rafae\\.gemini\\antigravity\\brain\\f478be39-41c7-4d45-bf6e-ca8fdb4e4c8f\\scratch\\tts-leak-audit.json"
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function extractJsScriptMap(jsFilePath) {
  // Extracts id -> array of { id, script } from older JS scripts using TypeScript AST?
  // Wait: reuse typescript via simple dynamic evaluation-safe AST or regex since scripts use static object literals.
  return extractEpisodesFromTs({
    tsFilePath: jsFilePath,
    exportName: "EPISODES",
    idField: "id",
  });
}

async function uploadToGeminiFiles(apiKey, filePath, mimeType) {
  const bytes = fs.readFileSync(filePath);
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(bytes.length),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { displayName: path.basename(filePath) } }),
    }
  );
  if (!startRes.ok) {
    throw new Error(`Files start HTTP ${startRes.status}: ${await startRes.text()}`);
  }
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) throw new Error("Missing X-Goog-Upload-URL");

  const upRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(bytes.length),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: bytes,
  });
  if (!upRes.ok) {
    throw new Error(`Files upload HTTP ${upRes.status}: ${await upRes.text()}`);
  }
  const meta = await upRes.json();
  const fileObj = meta.file;
  if (!fileObj?.uri) throw new Error("Missing file.uri after upload");

  // Wait until ACTIVE if needed
  for (let i = 0; i < 15; i++) {
    if (!fileObj.state || fileObj.state === "ACTIVE") break;
    await sleep(1000);
    const poll = await fetch(`${fileObj.uri}?key=${encodeURIComponent(apiKey)}`);
    if (poll.ok) {
      const pJson = await poll.json();
      if (pJson.state === "ACTIVE") return pJson.uri;
    }
  }
  return fileObj.uri;
}

async function inspectAudioWithGemini(apiKey, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = ext === ".wav" ? "audio/wav" : "audio/mpeg";
  const stat = fs.statSync(filePath);

  const instruction = [
    "Você é um auditor rigoroso de qualidade de áudio TTS em português brasileiro.",
    "Ouça ESTE ÁUDIO DO INÍCIO AO FIM com atenção especial aos primeiros segundos de cada bloco/cena e ao final das falas.",
    "Um bug conhecido faz modelos Gemini TTS falarem em voz alta instruções do prompt de estilo que NÃO pertencem à aula, como:",
    '- "Leia em português do Brasil..." / "voz masculina jovem, didática, calma, entusiasmada, super clara..."',
    '- "professor universitário de Física/Cálculo/Geometria Descritiva da UERJ..."',
    '- "com pausas naturais de raciocínio", "em ritmo fluido e claro, sem pausas longas no fim", "orientando o aluno a desenhar..."',
    '- ou qualquer metacomentário onde o locutor descreve COMO ele vai ler ou o estilo da própria voz em vez de dar a aula.',
    "",
    "Retorne ESTRITAMENTE um JSON válido com este formato exato:",
    '{',
    '  "hasPromptLeak": boolean,',
    '  "leakedQuotes": string[],',
    '  "leakedApproxSec": number[],',
    '  "notes": string',
    '}',
    "Regra crítica: só marque hasPromptLeak = true se o locutor REALMENTE falar em voz alta instruções de prompt/estilo/tom ou metacomentário estranho ao roteiro da aula. Saudar alunos normal da aula como 'Fala pessoal da Engenharia da UERJ!' faz parte do roteiro e NÃO é vazamento.",
  ].join("\n");

  let audioPart;
  if (stat.size <= 11 * 1024 * 1024) {
    audioPart = {
      inlineData: {
        mimeType,
        data: fs.readFileSync(filePath).toString("base64"),
      },
    };
  } else {
    const fileUri = await uploadToGeminiFiles(apiKey, filePath, mimeType);
    audioPart = {
      fileData: {
        mimeType,
        fileUri,
      },
    };
  }

  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [audioPart, { text: instruction }],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (res.status === 429 || res.status === 503) {
      const waitMs = 6000 + attempt * 5000;
      console.log(`   ⏳ Audit rate limit (${res.status}) em ${path.basename(filePath)}, aguardando ${waitMs / 1000}s...`);
      await sleep(waitMs);
      continue;
    }

    if (!res.ok) {
      const errTxt = (await res.text()).slice(0, 260);
      throw new Error(`HTTP ${res.status}: ${errTxt}`);
    }

    const json = await res.json();
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    try {
      const parsed = JSON.parse(rawText);
      return {
        hasPromptLeak: Boolean(parsed.hasPromptLeak),
        leakedQuotes: Array.isArray(parsed.leakedQuotes) ? parsed.leakedQuotes : [],
        leakedApproxSec: Array.isArray(parsed.leakedApproxSec) ? parsed.leakedApproxSec : [],
        notes: typeof parsed.notes === "string" ? parsed.notes : "",
      };
    } catch {
      return {
        hasPromptLeak: false,
        leakedQuotes: [],
        leakedApproxSec: [],
        notes: `Unparsed JSON: ${rawText.slice(0, 140)}`,
      };
    }
  }

  throw new Error(`Exceeded retries auditing ${path.basename(filePath)}`);
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function spawn() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, spawn));
  return results;
}

async function main() {
  loadEnvLocal();
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY in .env.local");
    process.exit(1);
  }

  const onlyListArg = process.argv.find((a) => a.startsWith("--only-list="));
  const onlySet = onlyListArg
    ? new Set(onlyListArg.split("=")[1].split(",").map((s) => s.trim()).filter(Boolean))
    : null;

  const datasets = [
    {
      group: "physics",
      dir: "public/audio/physics",
      ext: ".mp3",
      episodes: extractEpisodesFromTs({
        tsFilePath: "src/lib/physics-video-episodes.ts",
        exportName: "PHYSICS_VIDEO_EPISODES",
        idField: "id",
      }),
    },
    {
      group: "gd-list",
      dir: "public/audio/gd-list",
      ext: ".mp3",
      episodes: extractEpisodesFromTs({
        tsFilePath: "src/lib/gd-epura-list.ts",
        exportName: "GD_EPURA_BLOCKS",
        idField: "episodeId",
      }),
    },
    {
      group: "calc-video",
      dir: "public/audio/calc-video",
      ext: ".wav",
      episodes: extractJsScriptMap("scripts/generate-calc-video-episodes.mjs"),
    },
    {
      group: "calc-list",
      dir: "public/audio/calc-list",
      ext: ".mp3",
      episodes: extractJsScriptMap("scripts/generate-calc-list-episodes.mjs"),
    },
    {
      group: "gd-video",
      dir: "public/audio/video",
      ext: ".wav",
      episodes: extractJsScriptMap("scripts/generate-video-episodes.mjs"),
    },
  ];

  const tasks = [];
  for (const ds of datasets) {
    const timingsPath = path.resolve(process.cwd(), ds.dir, "timings.json");
    const timings = fs.existsSync(timingsPath)
      ? JSON.parse(fs.readFileSync(timingsPath, "utf8"))
      : {};

    for (const ep of ds.episodes) {
      if (onlySet && !onlySet.has(ep.id)) continue;
      const audioPath = path.resolve(process.cwd(), ds.dir, `${ep.id}${ds.ext}`);
      if (!fs.existsSync(audioPath)) continue;

      const tEp = timings[ep.id];
      const durationAnomalies = [];
      if (tEp?.scenes?.length) {
        for (let i = 0; i < ep.scenes.length; i++) {
          const sc = ep.scenes[i];
          const ts = tEp.scenes.find((x) => x.id === sc.id) ?? tEp.scenes[i];
          if (!ts) continue;
          const dur = Number((ts.endSec - ts.startSec).toFixed(2));
          const words = sc.script.trim().split(/\s+/).length;
          const threshold = Number((words / 1.6).toFixed(1));
          if (dur > threshold) {
            durationAnomalies.push({
              sceneId: sc.id,
              durationSec: dur,
              words,
              thresholdSec: threshold,
              ratioWordsPerSec: Number((words / dur).toFixed(2)),
            });
          }
        }
      }

      tasks.push({
        group: ds.group,
        id: ep.id,
        audioPath,
        durationSec: tEp?.duration ?? null,
        durationAnomalies,
      });
    }
  }

  console.log(`🔎 Auditando ${tasks.length} arquivos de áudio com Gemini 3.8 Flash...`);

  const findings = await runPool(tasks, 3, async (task, idx) => {
    const res = await inspectAudioWithGemini(apiKey, task.audioPath);
    const flag = res.hasPromptLeak ? "🚨 LEAK" : task.durationAnomalies.length > 0 ? "⚠️ LONG" : "✓ OK";
    console.log(
      `[${idx + 1}/${tasks.length}] ${flag} ${task.group}/${task.id}` +
        (res.hasPromptLeak ? ` -> ${JSON.stringify(res.leakedQuotes)}` : "")
    );
    return {
      ...task,
      audioPath: path.relative(process.cwd(), task.audioPath),
      ...res,
    };
  });

  const leaked = findings.filter((f) => f.hasPromptLeak);
  const longOnly = findings.filter((f) => !f.hasPromptLeak && f.durationAnomalies.length > 0);

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  const summary = {
    generatedAt: new Date().toISOString(),
    totalAudited: findings.length,
    leakedCount: leaked.length,
    leakedIds: leaked.map((l) => ({ group: l.group, id: l.id, quotes: l.leakedQuotes, sec: l.leakedApproxSec })),
    durationAnomalyCount: longOnly.length,
    findings,
  };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(summary, null, 2) + "\n");

  console.log("\n=== RESUMO AUDITORIA TTS ===");
  console.log(`Total auditado: ${findings.length}`);
  console.log(`Com vazamento de prompt: ${leaked.length}`);
  if (leaked.length > 0) {
    for (const l of leaked) {
      console.log(`  - ${l.group}/${l.id}: ${l.leakedQuotes.join(" | ")} @ ${l.leakedApproxSec.join(",")}s`);
    }
  }
  console.log(`Relatório salvo em: ${REPORT_PATH}`);
}

main().catch((err) => {
  console.error("Erro na auditoria:", err);
  process.exit(1);
});
