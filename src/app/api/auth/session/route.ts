import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { DatabaseNotConfiguredError, getDbProvider, isDbConfigured } from "@/lib/db";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const dbProvider = getDbProvider();
  const dbConfigured = isDbConfigured();
  if (!dbConfigured) {
    return NextResponse.json(
      {
        user: null,
        dbConfigured: false,
        dbProvider,
        oauthDeprecated: true,
      },
      { headers: NO_STORE }
    );
  }

  try {
    const user = await getAuthenticatedUser(req);
    return NextResponse.json(
      {
        user,
        dbConfigured: true,
        dbProvider,
        oauthDeprecated: true,
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        {
          user: null,
          dbConfigured: false,
          dbProvider: "unconfigured",
          oauthDeprecated: true,
        },
        { headers: NO_STORE }
      );
    }
    return NextResponse.json(
      {
        user: null,
        dbConfigured: true,
        dbProvider,
        oauthDeprecated: true,
        error: "Não foi possível verificar sua sessão.",
      },
      { status: 500, headers: NO_STORE }
    );
  }
}
