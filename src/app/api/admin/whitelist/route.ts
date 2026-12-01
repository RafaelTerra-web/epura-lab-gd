import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  DatabaseNotConfiguredError,
  deleteWhitelistUser,
  findUserByEmail,
  findUserById,
  findUserByIdentifier,
  inviteWhitelistUser,
  listAllUsers,
  updateWhitelistUserStatus,
  type UserRole,
} from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NO_STORE = { "Cache-Control": "no-store" };

async function requireAdminUser(req: NextRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return {
      errorRes: NextResponse.json(
        { error: "Autenticação necessária." },
        { status: 401, headers: NO_STORE }
      ),
    };
  }
  if (user.role !== "admin") {
    return {
      errorRes: NextResponse.json(
        { error: "Apenas administradores podem gerenciar acessos." },
        { status: 403, headers: NO_STORE }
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
    return NextResponse.json({ ok: true, users }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Erro ao listar acessos." },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const body = (await req.json()) as {
      username?: unknown;
      email?: unknown;
      role?: unknown;
    };

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().slice(0, 160) : "";
    const requestedRole: UserRole = body.role === "admin" ? "admin" : "student";
    // Only primary owner can invite new admins
    const role: UserRole =
      requestedRole === "admin" && !auth.admin.isPrimaryOwner
        ? "student"
        : requestedRole;

    if (username.length < 2 || username.length > 40 || username.includes("@")) {
      return NextResponse.json(
        { error: "Informe um nome de usuário válido (2–40 caracteres, sem '@')." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (!EMAIL_RE.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (await findUserByEmail(email)) {
      return NextResponse.json(
        { error: "Este e-mail já está na lista." },
        { status: 409, headers: NO_STORE }
      );
    }

    if (await findUserByIdentifier(username)) {
      return NextResponse.json(
        { error: "Este nome de usuário já está em uso." },
        { status: 409, headers: NO_STORE }
      );
    }

    const user = await inviteWhitelistUser({
      username,
      email,
      role,
      invitedBy: auth.admin.username,
    });
    return NextResponse.json(
      { ok: true, user },
      { status: 201, headers: NO_STORE }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Erro ao liberar usuário." },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const body = (await req.json()) as {
      id?: unknown;
      action?: unknown;
      role?: unknown;
    };

    const id = typeof body.id === "string" ? body.id.trim() : "";
    const action = typeof body.action === "string" ? body.action : "";

    if (!id || !action) {
      return NextResponse.json(
        { error: "Informe 'id' e 'action' válidos." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (
      !["revoke", "activate", "reset_first_access", "set_role"].includes(action)
    ) {
      return NextResponse.json(
        { error: "Ação inválida." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (id === auth.admin.id && (action === "revoke" || action === "reset_first_access")) {
      return NextResponse.json(
        { error: "Você não pode revogar ou resetar sua própria conta." },
        { status: 400, headers: NO_STORE }
      );
    }

    const target = await findUserById(id);
    if (!target) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404, headers: NO_STORE }
      );
    }

    if (
      !auth.admin.isPrimaryOwner &&
      (target.role === "admin" || action === "set_role")
    ) {
      return NextResponse.json(
        { error: "Apenas o proprietário principal pode alterar permissões de administradores." },
        { status: 403, headers: NO_STORE }
      );
    }

    const updated = await updateWhitelistUserStatus({
      id,
      action: action as "revoke" | "activate" | "reset_first_access" | "set_role",
      role: body.role === "admin" ? "admin" : "student",
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404, headers: NO_STORE }
      );
    }
    return NextResponse.json({ ok: true, user: updated }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_MODIFY_PRIMARY_OWNER") {
      return NextResponse.json(
        {
          error:
            "A conta do proprietário principal não pode ser revogada ou alterada por aqui.",
        },
        { status: 403, headers: NO_STORE }
      );
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar usuário." },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if ("errorRes" in auth) return auth.errorRes;

    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Informe ?id= para remover." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (id === auth.admin.id) {
      return NextResponse.json(
        { error: "Você não pode remover sua própria conta." },
        { status: 400, headers: NO_STORE }
      );
    }

    const target = await findUserById(id);
    if (!target) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404, headers: NO_STORE }
      );
    }
    if (target.role === "admin" && !auth.admin.isPrimaryOwner) {
      return NextResponse.json(
        { error: "Apenas o proprietário principal pode remover outro administrador." },
        { status: 403, headers: NO_STORE }
      );
    }

    const removed = await deleteWhitelistUser(id);
    if (!removed) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404, headers: NO_STORE }
      );
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof Error && err.message === "CANNOT_DELETE_PRIMARY_OWNER") {
      return NextResponse.json(
        { error: "A conta do proprietário principal não pode ser removida." },
        { status: 403, headers: NO_STORE }
      );
    }
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: NO_STORE }
      );
    }
    return NextResponse.json(
      { error: "Erro ao remover usuário." },
      { status: 500, headers: NO_STORE }
    );
  }
}
