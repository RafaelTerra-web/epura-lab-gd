import { NextRequest, NextResponse } from "next/server";
import { DatabaseNotConfiguredError, findUserByEmail } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`fa-check:${ip}`, 15, 15 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas. Aguarde ${rl.retryAfterSec}s.` },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(rl.retryAfterSec) },
        }
      );
    }

    const body = (await req.json()) as { email?: unknown };
    const email =
      typeof body.email === "string" ? body.email.trim().slice(0, 160) : "";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Digite um e-mail válido." },
        { status: 400, headers: NO_STORE }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        {
          error:
            "Este e-mail ainda não foi liberado. Peça ao administrador para liberar seu acesso.",
          code: "NOT_WHITELISTED",
        },
        { status: 403, headers: NO_STORE }
      );
    }

    if (user.status === "revoked") {
      return NextResponse.json(
        {
          error: "Este acesso foi revogado pelo administrador.",
          code: "REVOKED",
        },
        { status: 403, headers: NO_STORE }
      );
    }

    if (user.status === "active" && user.password_hash) {
      return NextResponse.json(
        {
          error:
            "Este e-mail já concluiu o primeiro acesso. Faça login normalmente na aba 'Entrar' com sua senha.",
          code: "ALREADY_ACTIVATED",
        },
        { status: 409, headers: NO_STORE }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        eligible: true,
        email: user.email,
        username: user.username,
        role: user.role,
        isPrimaryOwner: Number(user.is_primary_owner) === 1,
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível verificar o e-mail agora." },
      { status: 500, headers: NO_STORE }
    );
  }
}
