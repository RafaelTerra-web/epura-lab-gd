import { NextRequest, NextResponse } from "next/server";
import { issueSessionCookie, toAuthUser, verifyPassword } from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  findUserByIdentifier,
  touchUserLogin,
} from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      identifier?: string;
      password?: string;
    };

    const identifier = (body.identifier ?? "").trim();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Informe seu usuário ou e-mail vinculado e a senha." },
        { status: 400 }
      );
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return NextResponse.json(
        { error: "Usuário/e-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    if (user.status === "revoked") {
      return NextResponse.json(
        { error: "Seu acesso foi revogado pelo administrador." },
        { status: 403 }
      );
    }

    if (user.status === "pending_first_access" || !user.password_hash) {
      return NextResponse.json(
        {
          error:
            "Você ainda não definiu sua senha. Clique em 'Primeiro Acesso' e informe seu e-mail vinculado.",
          code: "FIRST_ACCESS_REQUIRED",
          email: user.email,
          username: user.username,
          isPrimaryOwner: Number(user.is_primary_owner) === 1,
        },
        { status: 409 }
      );
    }

    if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Usuário/e-mail ou senha inválidos." },
        { status: 401 }
      );
    }

    await touchUserLogin(user.id);
    const res = NextResponse.json({ ok: true, user: toAuthUser(user) });
    await issueSessionCookie({ res, user, req });
    return res;
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível autenticar no momento." },
      { status: 500 }
    );
  }
}
