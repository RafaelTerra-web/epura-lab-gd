import fs from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { loadEnvLocal } from "./lib/tts-episode-builder.mjs";

loadEnvLocal();
const apiKey = process.env.GEMINI_API_KEY?.trim();
if (!apiKey) throw new Error("Configure GEMINI_API_KEY");

const directory = "public/audio/physics";
const timings = JSON.parse(await fs.readFile(path.join(directory, "timings.json"), "utf8"));
const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);
const force = process.argv.includes("--force");
let lastRequest = 0;

function groupWords(words, duration) {
  const cues = [];
  let start = 0;
  let end = 0;
  let text = "";
  const flush = () => {
    if (text) cues.push({ start, end, text });
    text = "";
  };
  for (const word of words) {
    const from = Number.parseFloat(word.start_offset);
    const to = Math.min(duration, Number.parseFloat(word.end_offset));
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || to < end - 0.2 || !word.text?.trim()) continue;
    if (text && (text.length + word.text.length > 77 || to - start > 5 || from - end > 0.6 || /[.!?]$/u.test(text) && to - start > 2)) flush();
    if (!text) start = Math.max(end, from);
    text += (text ? " " : "") + word.text.trim();
    end = Math.max(start + 0.04, to);
  }
  flush();
  return cues;
}

for (const [id, { duration }] of Object.entries(timings)) {
  if (!id.startsWith("fis-p1-") || only && id !== only) continue;
  const output = path.join(directory, `${id}.captions.json`);
  if (!force && await fs.stat(output).then(() => true, () => false)) continue;
  const audio = await fs.readFile(path.join(directory, `${id}.mp3`));
  await delay(Math.max(0, lastRequest + 22_000 - Date.now()));
  lastRequest = Date.now();
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    signal: AbortSignal.timeout(120_000),
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model: "gemini-3.5-transcribe",
      store: false,
      input: [{ type: "audio", mime_type: "audio/mpeg", data: audio.toString("base64") }],
      generation_config: {
        transcription_config: { language_codes: ["pt-BR"], mode: { type: "verbatim", timestamp_granularities: ["word"] } },
      },
    }),
  });
  const result = await response.json();
  if (!response.ok || result.status !== "completed") {
    throw new Error(`Transcrição de ${id}: HTTP ${response.status} ${result.error?.status ?? result.status ?? ""}`);
  }
  const words = (result.steps ?? []).flatMap((step) => step.content ?? [])
    .flatMap((content) => content.annotations ?? []).filter((annotation) => annotation.type === "word_info");
  const cues = groupWords(words, duration);
  if (!cues.length || duration - cues.at(-1).end > 5) throw new Error(`Transcrição incompleta: ${id}`);
  await fs.writeFile(output, JSON.stringify(cues, null, 2) + "\n");
  console.log(`${id}: ${cues.length} legendas · ${cues.at(-1).end.toFixed(2)} / ${duration.toFixed(2)} s`);
}
