import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  deleteWhitelistUser,
  findUserByEmail,
  findUserByIdentifier,
  inviteWhitelistUser,
  listAllUsers,
  updateWhitelistUserStatus,
  type UserRole,
} from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireAdminUser(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return {
      errorRes: NextResponse.json({ error: "Autenticação necessária." }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      errorRes: NextResponse.json(
        { error: "Apenas administradores podem gerenciar a whitelist." },
        { status: 403 }
      ),
    };
  }
  return { admin: user };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;
    const users = await listAllUsers();
    return NextResponse.json({ ok: true, users });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Erro ao listar whitelist." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const body = (await req.json()) as {
      username?: string;
      email?: string;
      role?: UserRole;
    };

    const username = (body.username ?? "").trim();
    const email = (body.email ?? "").trim();
    const role: UserRole = body.role === "admin" ? "admin" : "student";

    if (username.length < 2 || username.length > 40 || username.includes("@")) {
      return NextResponse.json(
        { error: "Informe um nome de usuário válido (2–40 caracteres, sem '@')." },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    if (await findUserByEmail(email)) {
      return NextResponse.json(
        { error: "Este e-mail já está cadastrado na whitelist." },
        { status: 409 }
      );
    }

    if (await findUserByIdentifier(username)) {
      return NextResponse.json(
        { error: "Este nome de usuário já está em uso." },
        { status: 409 }
      );
    }

    const user = await inviteWhitelistUser({
      username,
      email,
      role,
      invitedBy: auth.admin.username,
    });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Erro ao liberar usuário na whitelist." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const body = (await req.json()) as {
      id?: string;
      action?: "revoke" | "activate" | "reset_first_access" | "set_role";
      role?: UserRole;
    };

    if (!body.id || !body.action) {
      return NextResponse.json(
        { error: "Informe 'id' e 'action' válidos." },
        { status: 400 }
      );
    }

    if (!["revoke", "activate", "reset_first_access", "set_role"].includes(body.action)) {
      return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    }

    const updated = await updateWhitelistUserStatus({
      id: body.id,
      action: body.action,
      role: body.role,
    });

    if (!updated) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_MODIFY_PRIMARY_OWNER") {
      return NextResponse.json(
        { error: "A conta do proprietário principal (Rafael) não pode ser revogada ou alterada por aqui." },
        { status: 403 }
      );
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Erro ao atualizar usuário." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Informe ?id= para remover." }, { status: 400 });
    }

    const removed = await deleteWhitelistUser(id);
    if (!removed) {
      return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_DELETE_PRIMARY_OWNER") {
      return NextResponse.json(
        { error: "A conta do proprietário principal (Rafael) não pode ser removida." },
        { status: 403 }
      );
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Erro ao remover usuário." }, { status: 500 });
  }
}
