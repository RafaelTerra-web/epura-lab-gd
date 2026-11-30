/**
 * Quota-resilient 2D Sprite Frame Generator (Gemini 3.1 Flash Image -> Artifact Scratch)
 * Keeps Frame 1 character identity, scale, facing direction, and #00FF00 background locked
 * while synthesizing Frames 2, 3, and 4 for a full 4-frame sprint loop.
 */

import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR =
  "C:\\Users\\rafae\\.gemini\\antigravity\\brain\\f478be39-41c7-4d45-bf6e-ca8fdb4e4c8f";
const SCRATCH_DIR = path.join(ARTIFACT_DIR, "scratch");
const REF_FRAME_1 = path.join(ARTIFACT_DIR, "frame_1_raw_1795994164039.jpg");

function loadEnvLocal() {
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

const FRAMES_TO_GENERATE = [
  {
    id: "frame-2",
    outPath: path.join(SCRATCH_DIR, "bolt_f2_raw.png"),
    prompt:
      "Using the character in the reference image, generate animation Frame 2 of a 4-frame sprint run cycle. CRITICAL: Keep the EXACT same character design, face, hair, bright yellow singlet, emerald-green shorts, white-and-yellow shoes, lighting, proportions, camera distance, strict RIGHT-facing 2D side profile, and 100% FLAT SOLID UNIFORM #00FF00 chroma-green background with ZERO shadow, ZERO floor, ZERO text. Change ONLY the limb pose into an upright passing stride pose: weight passing over the front leg directly beneath the torso, rear knee lifting forward-upward beneath the hip, elbows bent closer beside waist switching direction. Maintain ~15% chroma-green margin on all 4 sides.",
  },
  {
    id: "frame-3",
    outPath: path.join(SCRATCH_DIR, "bolt_f3_raw.png"),
    prompt:
      "Using the character in the reference image, generate animation Frame 3 of a 4-frame sprint run cycle (the OPPOSITE half-stride of Frame 1). CRITICAL: Keep the EXACT same character design, face, hair, bright yellow singlet, emerald-green shorts, white-and-yellow shoes, lighting, proportions, camera distance, strict RIGHT-facing 2D side profile, and 100% FLAT SOLID UNIFORM #00FF00 chroma-green background with ZERO shadow, ZERO floor, ZERO text. Change ONLY the limb pose into a wide mid-air flight scissor stride with opposite limbs: far-side LEFT leg reaching forward in front of torso, near-side RIGHT leg stretched far back behind hip, near-side RIGHT arm swinging forward-up in front of chest, far-side LEFT arm extending back behind waist. Maintain ~15% chroma-green margin on all 4 sides.",
  },
  {
    id: "frame-4",
    outPath: path.join(SCRATCH_DIR, "bolt_f4_raw.png"),
    prompt:
      "Using the character in the reference image, generate animation Frame 4 of a 4-frame sprint run cycle (recovery/drive before looping back to Frame 1). CRITICAL: Keep the EXACT same character design, face, hair, bright yellow singlet, emerald-green shorts, white-and-yellow shoes, lighting, proportions, camera distance, strict RIGHT-facing 2D side profile, and 100% FLAT SOLID UNIFORM #00FF00 chroma-green background with ZERO shadow, ZERO floor, ZERO text. Change ONLY the limb pose into left-leg push-off / recovery: far-side LEFT leg bent pushing backward under the hip, near-side RIGHT thigh driving forward-up with knee high toward the chest preparing next stride, near RIGHT arm pulling back, far LEFT arm forward. Maintain ~15% chroma-green margin on all 4 sides.",
  },
];

async function generateFrame(apiKey, refB64, spec) {
  const models = ["gemini-3.1-flash-image", "gemini-2.5-flash-image"];
  let lastErr = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { inlineData: { mimeType: "image/jpeg", data: refB64 } },
                  { text: spec.prompt },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["IMAGE"],
            },
          }),
        }
      );

      if (res.status === 429 || res.status === 503) {
        lastErr = `HTTP ${res.status} on ${model}`;
        console.log(`   ⏳ ${spec.id} got ${res.status} on ${model}, trying fallback/wait...`);
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      if (!res.ok) {
        const txt = await res.text();
        lastErr = `HTTP ${res.status} on ${model}: ${txt.slice(0, 200)}`;
        break;
      }
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data)?.inlineData;
      if (!imgPart?.data) {
        lastErr = `No image data returned by ${model}`;
        continue;
      }
      const buf = Buffer.from(imgPart.data, "base64");
      fs.writeFileSync(spec.outPath, buf);
      console.log(`✅ ${spec.id} salvo via ${model} (${Math.round(buf.length / 1024)} KB)`);
      return true;
    }
  }
  throw new Error(`Failed ${spec.id}: ${lastErr}`);
}

async function main() {
  loadEnvLocal();
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in .env.local");
  }
  fs.mkdirSync(SCRATCH_DIR, { recursive: true });
  const refB64 = fs.readFileSync(REF_FRAME_1).toString("base64");

  for (const spec of FRAMES_TO_GENERATE) {
    if (process.argv.includes("--force") || !fs.existsSync(spec.outPath)) {
      await generateFrame(apiKey, refB64, spec);
    } else {
      console.log(`• ${spec.id} já existe em scratch.`);
    }
  }
}

main().catch((err) => {
  console.error("Erro:", err.message);
  process.exitCode = 1;
});
