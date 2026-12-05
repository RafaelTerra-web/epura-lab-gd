import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizeP1Attempts } from "@/lib/physics-roadmap";
import {
  DatabaseNotConfiguredError,
  getDbProvider,
  getUserProgressJson,
  upsertUserProgressJson,
} from "@/lib/db";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_PROGRESS_BYTES = 196 * 1024; // 196 KB cap

function sanitizeProgressObject(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const safeNum = (v: unknown, min = 0, max = 1_000_000): number =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0;
  const safeStrArr = (v: unknown, maxLen = 240): string[] =>
    Array.isArray(v)
      ? v
          .filter((x): x is string => typeof x === "string" && x.length <= 120)
          .slice(0, maxLen)
      : [];
  const safeBoolMap = (v: unknown): Record<string, boolean> => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, boolean> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>).slice(0, 400)) {
      if (k.length <= 120 && typeof val === "boolean") out[k] = val;
    }
    return out;
  };

  let prefs: Record<string, unknown> = {};
  if (obj.preferences && typeof obj.preferences === "object" && !Array.isArray(obj.preferences)) {
    prefs = { ...(obj.preferences as Record<string, unknown>) };
    delete prefs.customGeminiKey;
  }

  return {
    ...obj,
    schemaVersion: 2,
    xp: safeNum(obj.xp),
    streak: safeNum(obj.streak),
    bestStreak: safeNum(obj.bestStreak),
    totalAnswered: safeNum(obj.totalAnswered),
    totalCorrect: safeNum(obj.totalCorrect),
    completedLessons: safeStrArr(obj.completedLessons),
    watchedEpisodes: safeStrArr(obj.watchedEpisodes),
    gdListWatchedEpisodes: safeStrArr(obj.gdListWatchedEpisodes),
    calcCompletedLessons: safeStrArr(obj.calcCompletedLessons),
    calcWatchedEpisodes: safeStrArr(obj.calcWatchedEpisodes),
    fisCompletedLessons: safeStrArr(obj.fisCompletedLessons),
    fisWatchedEpisodes: safeStrArr(obj.fisWatchedEpisodes),
    gdEpuraChecklist: safeBoolMap(obj.gdEpuraChecklist),
    uerjChecklist: safeBoolMap(obj.uerjChecklist),
    calcChecklist: safeBoolMap(obj.calcChecklist),
    fisChecklist: safeBoolMap(obj.fisChecklist),
    fisExamChecklist: safeBoolMap(obj.fisExamChecklist),
    fisP1Attempts: normalizeP1Attempts(obj.fisP1Attempts),
    rewardedItems: safeBoolMap(obj.rewardedItems),
    recentMistakes: Array.isArray(obj.recentMistakes) ? obj.recentMistakes.slice(0, 20) : [],
    savedSnapshots: Array.isArray(obj.savedSnapshots) ? obj.savedSnapshots.slice(0, 20) : [],
    preferences: prefs,
  };
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { ok: true, storageMode: "guest", data: null },
        { headers: NO_STORE }
      );
    }
    const raw = await getUserProgressJson(user.id);
    const parsed = raw ? JSON.parse(raw.data_json) : null;
    const data = parsed ? sanitizeProgressObject(parsed) : null;
    return NextResponse.json(
      {
        ok: true,
        storageMode: getDbProvider(),
        data,
        revision: raw?.updated_at ?? null,
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, storageMode: "unconfigured", data: null },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { ok: false, storageMode: "error", data: null },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Não autenticado" },
        { status: 401, headers: NO_STORE }
      );
    }

    const rl = checkRateLimit(`progress:${user.id}`, 60, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: `Muitas sincronizações. Aguarde ${rl.retryAfterSec}s.` },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(rl.retryAfterSec) },
        }
      );
    }

    const expectedAccount = req.headers.get("x-progress-account");
    if (expectedAccount && expectedAccount !== user.id) {
      return NextResponse.json({ ok: false, error: "Sessão alterada." }, { status: 409, headers: NO_STORE });
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_PROGRESS_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Payload de progresso excede o limite permitido." },
        { status: 413, headers: NO_STORE }
      );
    }

    const sanitized = sanitizeProgressObject(JSON.parse(rawText));
    if (!sanitized) {
      return NextResponse.json(
        { ok: false, error: "Formato de progresso inválido." },
        { status: 400, headers: NO_STORE }
      );
    }

    const syncedAt = await upsertUserProgressJson(
      user.id,
      JSON.stringify(sanitized),
      req.headers.get("x-progress-revision") === "new"
        ? null : req.headers.get("x-progress-revision") ?? undefined
    );
    if (syncedAt === null) {
      return NextResponse.json({ ok: false, error: "Progresso alterado em outra sessão." }, { status: 409, headers: NO_STORE });
    }
    return NextResponse.json(
      {
        ok: true,
        storageMode: getDbProvider(),
        syncedAt,
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { ok: false, error: err.message },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Falha ao sincronizar progresso" },
      { status: 400, headers: NO_STORE }
    );
  }
}
