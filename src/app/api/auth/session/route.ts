import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { DatabaseNotConfiguredError, getDbProvider, isDbConfigured } from "@/lib/db";

export async function GET(req: NextRequest) {
  const dbProvider = getDbProvider();
  const dbConfigured = isDbConfigured();
  if (!dbConfigured) {
    return NextResponse.json({
      user: null,
      dbConfigured: false,
      dbProvider,
      oauthDeprecated: true,
    });
  }

  try {
    const user = await getAuthenticatedUser(req);
    return NextResponse.json({
      user,
      dbConfigured: true,
      dbProvider,
      oauthDeprecated: true,
    });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({
        user: null,
        dbConfigured: false,
        dbProvider: "unconfigured",
        oauthDeprecated: true,
      });
    }
    return NextResponse.json(
      {
        user: null,
        dbConfigured: true,
        dbProvider,
        oauthDeprecated: true,
        error: "Falha ao verificar sessão no banco de dados.",
      },
      { status: 500 }
    );
  }
}
