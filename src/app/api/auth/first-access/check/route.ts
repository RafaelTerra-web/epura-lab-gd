import { NextRequest, NextResponse } from "next/server";
import { DatabaseNotConfiguredError, findUserByEmail } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email ?? "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Digite um e-mail válido." },
        { status: 400 }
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
        { status: 403 }
      );
    }

    if (user.status === "revoked") {
      return NextResponse.json(
        {
          error: "Este acesso foi revogado pelo administrador.",
          code: "REVOKED",
        },
        { status: 403 }
      );
    }

    if (user.status === "active" && user.password_hash) {
      return NextResponse.json(
        {
          error:
            "Este e-mail já concluiu o primeiro acesso. Faça login normalmente na aba 'Entrar' com sua senha.",
          code: "ALREADY_ACTIVATED",
          username: user.username,
          email: user.email,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      eligible: true,
      email: user.email,
      username: user.username,
      role: user.role,
      isPrimaryOwner: Number(user.is_primary_owner) === 1,
    });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, dbConfigured: false },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Não foi possível verificar o e-mail agora." },
      { status: 500 }
    );
  }
}
