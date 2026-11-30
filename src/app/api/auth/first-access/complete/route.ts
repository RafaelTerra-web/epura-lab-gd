import { NextRequest, NextResponse } from "next/server";
import { hashPassword, issueSessionCookie, toAuthUser } from "@/lib/auth";
import {
  completeUserFirstAccess,
  DatabaseNotConfiguredError,
  findUserByEmail,
} from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      confirmPassword?: string;
    };

    const email = (body.email ?? "").trim();
    const password = body.password ?? "";
    const confirmPassword = body.confirmPassword;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "E-mail inválido para ativação de primeiro acesso." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "A senha deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return NextResponse.json(
        { error: "As senhas digitadas não coincidem." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        {
          error: "E-mail não liberado na whitelist fechada do ExatasLab.",
          code: "NOT_WHITELISTED",
        },
        { status: 403 }
      );
    }

    if (user.status === "revoked") {
      return NextResponse.json(
        { error: "Este acesso foi revogado pelo administrador.", code: "REVOKED" },
        { status: 403 }
      );
    }

    if (user.status !== "pending_first_access" || user.password_hash) {
      return NextResponse.json(
        {
          error: "Este usuário já ativou a senha. Entre normalmente na aba 'Entrar'.",
          code: "ALREADY_ACTIVATED",
        },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const updatedUser = await completeUserFirstAccess({
      email: user.email,
      passwordHash,
    });

    const res = NextResponse.json({ ok: true, user: toAuthUser(updatedUser) });
    await issueSessionCookie({ res, user: updatedUser, req });
    return res;
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível concluir o primeiro acesso." },
      { status: 500 }
    );
  }
}
