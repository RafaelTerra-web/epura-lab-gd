/**
 * Shared Gemini 3.8 Flash TTS ("Charon") Studio Audio Builder for ExatasLab
 * - Single source of truth: parses TypeScript episode definitions directly via compiler AST
 * - Resumable per episode (skips existing MP3 + timings.json entry unless --force)
 * - Supports --dry-run, --only=<id>, and --force
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import ts from "typescript";

export function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

function resolvePythonExe() {
  if (process.env.PYTHON_EXE && fs.existsSync(process.env.PYTHON_EXE)) {
    return process.env.PYTHON_EXE;
  }
  if (process.platform === "win32" && fs.existsSync("D:\\Python314\\python.exe")) {
    return "D:\\Python314\\python.exe";
  }
  return "python";
}

function readStringExpr(node) {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isParenthesizedExpression(node)) {
    return readStringExpr(node.expression);
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const left = readStringExpr(node.left);
    const right = readStringExpr(node.right);
    if (left !== null && right !== null) return left + right;
  }
  return null;
}

function getPropInitializer(objLit, propName) {
  for (const prop of objLit.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const name = ts.isIdentifier(prop.name)
      ? prop.name.text
      : ts.isStringLiteral(prop.name)
        ? prop.name.text
        : null;
    if (name === propName) return prop.initializer;
  }
  return null;
}

export function extractEpisodesFromTs({ tsFilePath, exportName, idField = "id" }) {
  const absPath = path.resolve(process.cwd(), tsFilePath);
  const srcText = fs.readFileSync(absPath, "utf8");
  const sf = ts.createSourceFile(absPath, srcText, ts.ScriptTarget.Latest, true);

  let targetArray = null;
  ts.forEachChild(sf, (node) => {
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        if (
          ts.isIdentifier(decl.name) &&
          decl.name.text === exportName &&
          decl.initializer &&
          ts.isArrayLiteralExpression(decl.initializer)
        ) {
          targetArray = decl.initializer;
        }
      }
    }
  });

  if (!targetArray) {
    throw new Error(`Could not find array export '${exportName}' in ${tsFilePath}`);
  }

  const episodes = [];
  for (const elem of targetArray.elements) {
    if (!ts.isObjectLiteralExpression(elem)) continue;
    const epId = readStringExpr(getPropInitializer(elem, idField));
    const scenesInit = getPropInitializer(elem, "scenes");
    if (!epId || !scenesInit || !ts.isArrayLiteralExpression(scenesInit)) {
      throw new Error(`Invalid episode entry in ${exportName} (id=${epId})`);
    }
    const scenes = [];
    for (const scNode of scenesInit.elements) {
      if (!ts.isObjectLiteralExpression(scNode)) continue;
      const scId = readStringExpr(getPropInitializer(scNode, "id"));
      const label = readStringExpr(getPropInitializer(scNode, "label"));
      const subtitle = readStringExpr(getPropInitializer(scNode, "subtitle"));
      const script = readStringExpr(getPropInitializer(scNode, "script"));
      if (!scId || !label || !subtitle || !script) {
        throw new Error(
          `Missing scene fields in ${epId}/${scId} inside ${tsFilePath}`
        );
      }
      scenes.push({ id: scId, label, subtitle, script });
    }
    episodes.push({ id: epId, scenes });
  }

  return episodes;
}

function stripWavHeaderIfNeeded(buf) {
  if (buf.length > 44 && buf.toString("ascii", 0, 4) === "RIFF") {
    return buf.subarray(44);
  }
  return buf;
}

function cleanGeminiTtsPcm(pcmBuffer, sampleRate = 24000) {
  const totalSamples = Math.floor(pcmBuffer.length / 2);
  if (totalSamples < sampleRate * 0.25) return pcmBuffer;

  const win = Math.floor(0.02 * sampleRate);
  const checkStart = Math.max(0, totalSamples - Math.floor(0.95 * sampleRate));
  const windows = [];

  for (let s = checkStart; s + win <= totalSamples; s += win) {
    let sumSq = 0;
    for (let i = s; i < s + win; i++) {
      const v = pcmBuffer.readInt16LE(i * 2) / 32768;
      sumSq += v * v;
    }
    windows.push({ s, rms: Math.sqrt(sumSq / win) });
  }

  let cutSample = totalSamples;
  for (let i = windows.length - 1; i >= 3; i--) {
    const tFromEnd = (totalSamples - windows[i].s) / sampleRate;
    if (tFromEnd <= 0.5 && windows[i].rms > 0.05) {
      let j = i - 1;
      while (j >= 0 && windows[j].rms > 0.018) j--;
      const gapEnd = j;
      while (j >= 0 && windows[j].rms <= 0.018) j--;
      if (gapEnd - j >= 2) {
        cutSample = Math.min(
          totalSamples,
          windows[j + 1].s + Math.floor(0.06 * sampleRate)
        );
        break;
      }
    }
  }

  const out = Buffer.from(pcmBuffer.subarray(0, cutSample * 2));
  const nSamples = Math.floor(out.length / 2);
  const fadeIn = Math.min(nSamples, Math.floor(0.01 * sampleRate));
  for (let i = 0; i < fadeIn; i++) {
    out.writeInt16LE(Math.round(out.readInt16LE(i * 2) * (i / fadeIn)), i * 2);
  }
  const fadeOut = Math.min(nSamples, Math.floor(0.03 * sampleRate));
  for (let i = 0; i < fadeOut; i++) {
    const idx = nSamples - fadeOut + i;
    const g = 0.5 * (1 + Math.cos((Math.PI * i) / fadeOut));
    out.writeInt16LE(Math.round(out.readInt16LE(idx * 2) * g), idx * 2);
  }
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchScenePcm(apiKey, scriptText, model) {
  const words = scriptText.trim().split(/\s+/).length;
  const maxAllowedSec = Math.max(14, words / 1.45);
  let lastValidPcm = null;

  for (let sanityTry = 1; sanityTry <= 2; sanityTry++) {
    let scenePcm = null;
    for (let attempt = 1; attempt <= 8; attempt++) {
      const activeModel = model;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            // Pure spoken text only: never prepend style/persona instructions inside parts[0].text
            contents: [{ parts: [{ text: scriptText }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: "Charon" },
                },
              },
            },
          }),
        }
      );

      if (res.status === 429 || res.status === 503) {
        const waitMs = 15000 + attempt * 10000;
        console.log(
          `   ⏳ Rate limit (${res.status}) em ${activeModel}, aguardando ${Math.round(waitMs / 1000)}s...`
        );
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) {
        const details = await res.json().catch(() => null);
        throw new Error(`Gemini TTS: HTTP ${res.status} ${details?.error?.status ?? ""}`);
      }
      const j = await res.json();
      const inline = j.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData?.data
      )?.inlineData;
      if (!inline?.data) throw new Error("Empty audio payload");
      const raw = Buffer.from(inline.data, "base64");
      scenePcm = cleanGeminiTtsPcm(stripWavHeaderIfNeeded(raw));
      break;
    }

    if (!scenePcm) {
      throw new Error("Exceeded retry attempts after HTTP 429/503");
    }

    lastValidPcm = scenePcm;
    const pcmDurationSec = scenePcm.length / (24000 * 2);
    if (pcmDurationSec <= maxAllowedSec) {
      return scenePcm;
    }
    console.log(
      `   ⚠️ Cena anormalmente longa (${pcmDurationSec.toFixed(1)}s > ${maxAllowedSec.toFixed(1)}s para ${words} palavras) — regerando (tentativa ${sanityTry}/2)...`
    );
    await sleep(3000);
  }

  return lastValidPcm;
}

export async function runEpisodeTtsBuild({
  tsFilePath,
  exportName,
  idField = "id",
  outSubdir,
  audioBaseUrl,
  bannerTitle,
  useSegmentCache = false,
}) {
  loadEnvLocal();
  const episodes = extractEpisodesFromTs({ tsFilePath, exportName, idField });
  const totalScenes = episodes.reduce((acc, ep) => acc + ep.scenes.length, 0);
  console.log(
    `📚 ${bannerTitle}: ${episodes.length} episódios (${totalScenes} cenas) extraídos de ${tsFilePath}`
  );

  if (process.argv.includes("--dry-run")) {
    for (const ep of episodes) {
      console.log(`   - ${ep.id}: ${ep.scenes.length} cenas`);
    }
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY in .env.local");
    process.exitCode = 1;
    return;
  }

  const pythonExe = resolvePythonExe();
  const model = "gemini-3.8-flash-tts";
  const sampleRate = 24000;
  const bytesPerSec = sampleRate * 2;
  const pauseBuf = Buffer.alloc(Math.round(0.42 * bytesPerSec));

  const outDir = path.resolve(process.cwd(), "public", "audio", outSubdir);
  fs.mkdirSync(outDir, { recursive: true });
  const encoderScript = path.resolve(process.cwd(), "scripts", "pcm-to-mp3.py");

  const timingsPath = path.join(outDir, "timings.json");
  const timings = fs.existsSync(timingsPath)
    ? JSON.parse(fs.readFileSync(timingsPath, "utf8"))
    : {};

  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlyId = onlyArg ? onlyArg.split("=")[1] : null;
  const force = process.argv.includes("--force");
  const cacheDir = path.resolve(".tts-cache", outSubdir);
  if (useSegmentCache) fs.mkdirSync(cacheDir, { recursive: true });

  for (const ep of episodes) {
    if (onlyId && ep.id !== onlyId) continue;
    const outMp3 = path.join(outDir, `${ep.id}.mp3`);
    if (!force && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 4096 && timings[ep.id]) {
      console.log(`• ${ep.id} já existe (${timings[ep.id].duration}s)`);
      continue;
    }

    console.log(
      `\n🎬 Gerando ${ep.id} (${ep.scenes.length} cenas · Gemini 3.8 TTS Charon -> MP3)...`
    );
    const pcmChunks = [];
    const sceneCues = [];
    let cursorSec = 0;

    for (let i = 0; i < ep.scenes.length; i++) {
      const sc = ep.scenes[i];
      const hash = createHash("sha256").update(JSON.stringify([model, "Charon", sampleRate, sc.script])).digest("hex");
      const cachedSegment = path.join(cacheDir, `${hash}.pcm`);
      let pcm = useSegmentCache && !force && fs.existsSync(cachedSegment)
        ? fs.readFileSync(cachedSegment)
        : null;
      if (!pcm || pcm.length < bytesPerSec / 2 || pcm.length % 2 !== 0) {
        pcm = await fetchScenePcm(apiKey, sc.script, model);
        if (pcm.length < bytesPerSec / 2 || pcm.length % 2 !== 0) {
          throw new Error(`Segmento de áudio inválido: ${ep.id}/${sc.id}`);
        }
        if (useSegmentCache) {
          const temp = `${cachedSegment}.${process.pid}.tmp`;
          fs.writeFileSync(temp, pcm);
          fs.renameSync(temp, cachedSegment);
        }
        await sleep(5500);
      }
      const scDur = pcm.length / bytesPerSec;
      const startSec = Number(cursorSec.toFixed(3));
      cursorSec += scDur;
      pcmChunks.push(pcm);

      if (i < ep.scenes.length - 1) {
        pcmChunks.push(pauseBuf);
        cursorSec += pauseBuf.length / bytesPerSec;
      }

      const endSec = Number(cursorSec.toFixed(3));
      sceneCues.push({
        id: sc.id,
        label: sc.label,
        subtitle: sc.subtitle,
        startSec,
        endSec,
      });
      console.log(
        `   ✓ [${i + 1}/${ep.scenes.length}] ${sc.id}: ${startSec.toFixed(2)}s → ${endSec.toFixed(2)}s (${scDur.toFixed(1)}s)`
      );
    }

    const totalPcm = Buffer.concat(pcmChunks);
    const tmpPcm = path.join(outDir, `${ep.id}.tmp.pcm`);
    fs.writeFileSync(tmpPcm, totalPcm);
    try {
      execFileSync(pythonExe, [encoderScript, tmpPcm, outMp3, String(sampleRate)], {
        stdio: "inherit",
      });
    } finally {
      fs.unlinkSync(tmpPcm);
    }

    const mp3SizeKb = Math.round(fs.statSync(outMp3).size / 1024);
    const totalDuration = Number((totalPcm.length / bytesPerSec).toFixed(2));
    timings[ep.id] = {
      audioSrc: `${audioBaseUrl}/${ep.id}.mp3`,
      duration: totalDuration,
      scenes: sceneCues,
    };
    fs.writeFileSync(timingsPath, JSON.stringify(timings, null, 2) + "\n");
    console.log(
      `✅ ${ep.id}.mp3 salvo (${mp3SizeKb} KB · ${totalDuration}s exatos!)`
    );
  }

  console.log(`\n🎉 ${bannerTitle}: geração concluída!`);
}
