import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { acquireConcurrencySlot, checkRateLimit } from "@/lib/rate-limit";
import {
  formatTextForSpeech,
  type SpeechSubject,
} from "@/lib/speech-formatter";

function cleanGeminiTtsPcm(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const totalSamples = Math.floor(pcmBuffer.length / 2);
  if (totalSamples < sampleRate * 0.25) return pcmBuffer;

  const win = Math.floor(0.02 * sampleRate);
  const checkStart = Math.max(0, totalSamples - Math.floor(0.95 * sampleRate));
  const windows: Array<{ s: number; rms: number }> = [];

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

function pcm16ToWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

type TtsTier = "gemini-3.8-flash-tts" | "gemini-3.8-flash-lite-tts";

interface CachedTtsEntry {
  audioBase64: string;
  mimeType: string;
  modelUsed: string;
  voiceName: string;
}

const MAX_SERVER_TTS_CACHE = 48;
const serverTtsCache = new Map<string, CachedTtsEntry>();

function cacheGet(key: string): CachedTtsEntry | undefined {
  const val = serverTtsCache.get(key);
  if (!val) return undefined;
  // Refresh LRU order
  serverTtsCache.delete(key);
  serverTtsCache.set(key, val);
  return val;
}

function cacheSet(key: string, entry: CachedTtsEntry): void {
  if (serverTtsCache.has(key)) serverTtsCache.delete(key);
  serverTtsCache.set(key, entry);
  if (serverTtsCache.size > MAX_SERVER_TTS_CACHE) {
    const oldest = serverTtsCache.keys().next().value;
    if (oldest) serverTtsCache.delete(oldest);
  }
}

export async function POST(req: NextRequest) {
  let releaseSlot: (() => void) | null = null;
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Autenticação necessária." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rl = checkRateLimit(`tts:${user.id}`, 60, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          fallback: true,
          reason: "rate_limited",
          retryAfterSec: rl.retryAfterSec,
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(rl.retryAfterSec),
          },
        }
      );
    }

    const rawBodyText = await req.text();
    if (Buffer.byteLength(rawBodyText, "utf8") > 16 * 1024) {
      return NextResponse.json({ fallback: true, reason: "text_too_long" }, { status: 413 });
    }
    let body: {
      text?: unknown;
      professor?: "monge" | "epura" | "dialogue";
      subject?: SpeechSubject;
      modelTier?: TtsTier;
    };
    try {
      const parsed = JSON.parse(rawBodyText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
      }
      body = parsed as typeof body;
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    if (!rawText) {
      return NextResponse.json({ error: "Texto vazio" }, { status: 400 });
    }

    const subject: SpeechSubject | undefined =
      body.subject === "fis1" || body.subject === "calc1" || body.subject === "gd"
        ? body.subject
        : undefined;

    if (rawText.length > 4000) {
      return NextResponse.json({ fallback: true, reason: "text_too_long" }, { status: 413 });
    }

    const spoken = formatTextForSpeech(rawText, subject);
    if (!spoken) {
      return NextResponse.json({ error: "Texto vazio após formatação" }, { status: 400 });
    }
    if (spoken.length > 1200) {
      // The copilot submits one short segment at a time. Other callers can speak
      // the full passage using their existing local fallback.
      return NextResponse.json({ fallback: true, reason: "segment_too_long" });
    }

    // Server-managed Gemini credentials only
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        { fallback: true, reason: "no_api_key" },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const preferredTier: TtsTier =
      body.modelTier === "gemini-3.8-flash-lite-tts"
        ? "gemini-3.8-flash-lite-tts"
        : "gemini-3.8-flash-tts";

    // Preserve consistent warm male professor voice ("Charon")
    const voiceName = "Charon";

    const cacheKey = crypto
      .createHash("sha256")
      .update(`${preferredTier}:${voiceName}:${spoken}`)
      .digest("hex");

    const hit = cacheGet(cacheKey);
    if (hit) {
      return NextResponse.json(
        { fallback: false, ...hit, cached: true },
        { headers: { "Cache-Control": "private, max-age=3600" } }
      );
    }

    releaseSlot = acquireConcurrencySlot(`tts-inflight:${user.id}`, 3);
    if (!releaseSlot) {
      return NextResponse.json(
        { fallback: true, reason: "rate_limited", retryAfterSec: 1 },
        { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "1" } }
      );
    }

    const modelsToTry =
      preferredTier === "gemini-3.8-flash-lite-tts"
        ? ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"]
        : ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];

    const speechConfig = {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName,
        },
      },
    };

    let lastStatus = 0;

    for (const model of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const timeoutSignal = AbortSignal.timeout(18_000);
      const signal =
        typeof AbortSignal.any === "function"
          ? AbortSignal.any([req.signal, timeoutSignal])
          : timeoutSignal;

      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: spoken }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig,
            },
          }),
        });
      } catch (err) {
        if (req.signal.aborted) {
          return NextResponse.json(
            { fallback: true, reason: "aborted" },
            { status: 499 }
          );
        }
        const isTimeout = err instanceof Error && err.name === "TimeoutError";
        lastStatus = isTimeout ? 504 : 502;
        continue;
      }

      if (!res.ok) {
        lastStatus = res.status;
        // Short-circuit on invalid key, billing, or quota errors (do not waste a 2nd call)
        if (
          res.status === 400 ||
          res.status === 401 ||
          res.status === 402 ||
          res.status === 403 ||
          res.status === 429
        ) {
          break;
        }
        continue;
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { data?: string; mimeType?: string };
            }>;
          };
        }>;
      };

      const inline = json.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData?.data
      )?.inlineData;

      if (!inline?.data) continue;

      const rawBytes = Buffer.from(inline.data, "base64");
      const mime = inline.mimeType || "audio/L16;rate=24000";

      let outBuffer: Buffer = rawBytes;
      let outMime = mime;
      if (
        mime.toLowerCase().includes("l16") ||
        mime.toLowerCase().includes("pcm")
      ) {
        const rateMatch = mime.match(/rate=(\d+)/i);
        const parsedRate = rateMatch ? Number(rateMatch[1]) : 0;
        const rate = parsedRate >= 8000 && parsedRate <= 192000 ? parsedRate : 24000;
        const cleanPcm = cleanGeminiTtsPcm(rawBytes, rate);
        outBuffer = pcm16ToWav(cleanPcm, rate, 1);
        outMime = "audio/wav";
      }

      const entry: CachedTtsEntry = {
        audioBase64: outBuffer.toString("base64"),
        mimeType: outMime,
        modelUsed: model,
        voiceName,
      };
      cacheSet(cacheKey, entry);

      return NextResponse.json(
        { fallback: false, ...entry },
        {
          headers: {
            "Cache-Control": "private, max-age=3600",
          },
        }
      );
    }

    const reason =
      lastStatus === 402
        ? "credits_depleted"
        : lastStatus === 429
          ? "quota_exceeded"
          : lastStatus === 401 || lastStatus === 403 || lastStatus === 400
            ? "auth_error"
            : lastStatus === 504
              ? "upstream_timeout"
              : lastStatus
                ? `gemini_http_${lastStatus}`
                : "empty_audio_payload";

    return NextResponse.json(
      { fallback: true, reason },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { fallback: true, reason: "tts_internal_error" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } finally {
    releaseSlot?.();
  }
}
