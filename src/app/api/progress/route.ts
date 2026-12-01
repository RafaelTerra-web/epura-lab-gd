import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  getDbProvider,
  getUserProgressJson,
  upsertUserProgressJson,
} from "@/lib/db";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_PROGRESS_BYTES = 196 * 1024; // 196 KB cap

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
    const data = raw ? JSON.parse(raw.data_json) : null;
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

    const payload = JSON.parse(rawText) as Record<string, unknown>;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json(
        { ok: false, error: "Formato de progresso inválido." },
        { status: 400, headers: NO_STORE }
      );
    }

    // Never persist user API keys in server DB
    if (
      payload.preferences &&
      typeof payload.preferences === "object" &&
      !Array.isArray(payload.preferences)
    ) {
      const prefs = { ...(payload.preferences as Record<string, unknown>) };
      delete prefs.customGeminiKey;
      payload.preferences = prefs;
    }

    const syncedAt = await upsertUserProgressJson(
      user.id,
      JSON.stringify(payload),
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
