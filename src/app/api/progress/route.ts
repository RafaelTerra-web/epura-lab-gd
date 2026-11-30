import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  getDbProvider,
  getUserProgressJson,
  upsertUserProgressJson,
} from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ ok: true, storageMode: "guest", data: null });
    }
    const raw = await getUserProgressJson(user.id);
    const data = raw ? JSON.parse(raw) : null;
    return NextResponse.json({
      ok: true,
      storageMode: getDbProvider(),
      data,
    });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ ok: false, storageMode: "unconfigured", data: null }, { status: 503 });
    }
    return NextResponse.json({ ok: false, storageMode: "error", data: null }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Não autenticado" }, { status: 401 });
    }
    const payload = await req.json();
    const syncedAt = await upsertUserProgressJson(user.id, JSON.stringify(payload));
    return NextResponse.json({
      ok: true,
      storageMode: getDbProvider(),
      syncedAt,
    });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 503 });
    }
    return NextResponse.json({ ok: false, error: "Falha ao sincronizar progresso" }, { status: 400 });
  }
}
