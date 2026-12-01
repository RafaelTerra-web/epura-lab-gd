/**
 * Extracts verbatim spoken scripts from the 3 static audio builder scripts
 * into src/lib/server/video-transcripts.json (server-only, 0 client bundle cost)
 * and verifies lightweight catalog metadata counts for SubjectPortal.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function extractEpisodesArray(filePath) {
  const src = fs.readFileSync(filePath, "utf8");
  const marker = src.indexOf("const EPISODES = [");
  if (marker === -1) {
    throw new Error(`Could not find const EPISODES = [ in ${filePath}`);
  }
  // Find matching closing ]; by tracking bracket depth and strings
  const start = src.indexOf("[", marker);
  let depth = 0;
  let inStr = null;
  let escaped = false;
  let end = -1;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === inStr) {
        inStr = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inStr = ch;
    } else if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end === -1) throw new Error(`Unclosed EPISODES array in ${filePath}`);
  const expr = src.slice(start, end);
  return vm.runInNewContext(`(${expr})`);
}

const files = [
  "scripts/generate-video-episodes.mjs",
  "scripts/generate-calc-video-episodes.mjs",
  "scripts/generate-calc-list-episodes.mjs",
];

const transcripts = {};
let count = 0;
for (const rel of files) {
  const full = path.resolve(process.cwd(), rel);
  const episodes = extractEpisodesArray(full);
  for (const ep of episodes) {
    for (const sc of ep.scenes || []) {
      if (ep.id && sc.id && sc.script) {
        transcripts[`${ep.id}:${sc.id}`] = String(sc.script).trim();
        count++;
      }
    }
  }
}

const outPath = path.resolve(process.cwd(), "src/lib/server/video-transcripts.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(transcripts, null, 2), "utf8");
console.log(`Extracted ${count} scene transcripts -> ${outPath}`);

// Also extract exact catalog IDs for src/lib/catalog-meta.ts
function matchAll(file, regex) {
  const s = fs.readFileSync(path.resolve(process.cwd(), file), "utf8");
  return [...s.matchAll(regex)].map((m) => m[1]);
}

const gdListPoints = matchAll("src/lib/gd-epura-list.ts", /id:\s*"(pt-[^"]+)"/g);
const fisExamIds = matchAll("src/lib/physics-exam-lists.ts", /id:\s*"(p[12]-q\d+)"/g);
const calcTopicIds = matchAll("src/lib/calc-curriculum.ts", /id:\s*"(u\d+-[^"]+)"/g);

const catalogMeta = `/**
 * Lightweight catalog metadata for SubjectPortal & Progress summaries (~1.5 kB).
 * Decouples SubjectPortal from importing 257 kB of full episode scripts and exam solutions.
 */
export const CATALOG_META = {
  gd: {
    motionEpisodeCount: ${matchAll("src/lib/video-episodes.ts", /id:\s*"(ep\d+-[^"]+)"/g).length},
    epuraBlockCount: ${matchAll("src/lib/gd-epura-list.ts", /episodeId:\s*"(gd-list-[^"]+)"/g).length},
    epuraPointIds: ${JSON.stringify(gdListPoints)} as readonly string[],
    chapterCount: 6,
  },
  calc1: {
    videoEpisodeCount: ${matchAll("src/lib/calc-video-episodes.ts", /id:\s*"(calc-ep\d+-[^"]+)"/g).length},
    listEpisodeCount: ${matchAll("src/lib/calc-list-episodes.ts", /id:\s*"(list-q\d+)"/g).length},
    syllabusTopicIds: ${JSON.stringify(calcTopicIds)} as readonly string[],
    chapterCount: 8,
  },
  fis1: {
    videoEpisodeCount: ${matchAll("src/lib/physics-video-episodes.ts", /id:\s*"(fis-ep\d+)"/g).length},
    examQuestionIds: ${JSON.stringify(fisExamIds)} as readonly string[],
  },
} as const;
`;

fs.writeFileSync(
  path.resolve(process.cwd(), "src/lib/catalog-meta.ts"),
  catalogMeta,
  "utf8"
);
console.log("Generated src/lib/catalog-meta.ts");
