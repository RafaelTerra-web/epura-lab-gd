import { NextRequest, NextResponse } from "next/server";
import {
  issueSessionCookie,
  toAuthUser,
  verifyDummyPassword,
  verifyPassword,
} from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  findUserByIdentifier,
  touchUserLogin,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      identifier?: unknown;
      password?: unknown;
    };

    const identifier =
      typeof body.identifier === "string" ? body.identifier.trim().slice(0, 160) : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Informe seu usuário ou e-mail vinculado e a senha." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (password.length > 128) {
      return NextResponse.json(
        { error: "Usuário/e-mail ou senha inválidos." },
        { status: 401, headers: NO_STORE }
      );
    }

    const ip = getClientIp(req);
    const ipRl = checkRateLimit(`login-ip:${ip}`, 40, 15 * 60_000);
    if (!ipRl.allowed) {
      return NextResponse.json(
        {
          error: `Muitas tentativas deste endereço. Aguarde ${ipRl.retryAfterSec}s e tente novamente.`,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(ipRl.retryAfterSec) },
        }
      );
    }

    const rl = checkRateLimit(
      `login:${ip}:${identifier.toLowerCase()}`,
      15,
      15 * 60_000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: `Muitas tentativas. Aguarde ${rl.retryAfterSec}s e tente novamente.`,
        },
        {
          status: 429,
          headers: { ...NO_STORE, "Retry-After": String(rl.retryAfterSec) },
        }
      );
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      await verifyDummyPassword(password);
      return NextResponse.json(
        { error: "Usuário/e-mail ou senha inválidos." },
        { status: 401, headers: NO_STORE }
      );
    }

    if (user.status === "revoked") {
      await verifyDummyPassword(password);
      return NextResponse.json(
        { error: "Seu acesso foi revogado pelo administrador." },
        { status: 403, headers: NO_STORE }
      );
    }

    if (user.status === "pending_first_access" || !user.password_hash) {
      await verifyDummyPassword(password);
      // Never leak private email when caller only supplied a username
      const callerGaveEmail =
        identifier.toLowerCase() === user.email.toLowerCase();
      return NextResponse.json(
        {
          error:
            "Você ainda não criou sua senha. Use 'Primeiro acesso' com seu e-mail.",
          code: "FIRST_ACCESS_REQUIRED",
          ...(callerGaveEmail ? { email: user.email } : {}),
        },
        { status: 409, headers: NO_STORE }
      );
    }

    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      return NextResponse.json(
        { error: "Usuário/e-mail ou senha inválidos." },
        { status: 401, headers: NO_STORE }
      );
    }

    await touchUserLogin(user.id);
    const res = NextResponse.json(
      { ok: true, user: toAuthUser(user) },
      { headers: NO_STORE }
    );
    await issueSessionCookie({ res, user, req });
    return res;
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível autenticar no momento." },
      { status: 500, headers: NO_STORE }
    );
  }
}
