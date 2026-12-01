import { NextRequest, NextResponse } from "next/server";
import { hashPassword, issueSessionCookie, toAuthUser } from "@/lib/auth";
import {
  completeUserFirstAccess,
  DatabaseNotConfiguredError,
  findUserByEmail,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`fa-complete:${ip}`, 15, 15 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Muitas tentativas. Aguarde ${rl.retryAfterSec}s.` },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(rl.retryAfterSec) },
        }
      );
    }

    const body = (await req.json()) as {
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
    };

    const email =
      typeof body.email === "string" ? body.email.trim().slice(0, 160) : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body.confirmPassword === "string" ? body.confirmPassword : undefined;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "E-mail inválido." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "A senha deve ter entre 6 e 128 caracteres." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return NextResponse.json(
        { error: "As senhas digitadas não coincidem." },
        { status: 400, headers: NO_STORE }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        {
          error: "Este e-mail ainda não foi liberado.",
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

    if (user.status !== "pending_first_access" || user.password_hash) {
      return NextResponse.json(
        {
          error: "Você já criou sua senha. Entre na aba 'Entrar'.",
          code: "ALREADY_ACTIVATED",
        },
        { status: 409, headers: NO_STORE }
      );
    }

    const passwordHash = await hashPassword(password);
    const updatedUser = await completeUserFirstAccess({
      email: user.email,
      passwordHash,
    });

    const res = NextResponse.json(
      { ok: true, user: toAuthUser(updatedUser) },
      { headers: NO_STORE }
    );
    await issueSessionCookie({ res, user: updatedUser, req });
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "ALREADY_ACTIVATED") {
      return NextResponse.json(
        {
          error: "Você já criou sua senha. Entre na aba 'Entrar'.",
          code: "ALREADY_ACTIVATED",
        },
        { status: 409, headers: NO_STORE }
      );
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível concluir o primeiro acesso." },
      { status: 500, headers: NO_STORE }
    );
  }
}
