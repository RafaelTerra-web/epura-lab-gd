import { NextResponse } from "next/server";

/**
 * @deprecated Google OAuth 2.0 was deprecated in favor of ExatasLab's own
 * closed-whitelist database authentication system.
 */
export function GET() {
  return NextResponse.json(
    {
      ok: false,
      deprecated: true,
      error: "O login via Google OAuth foi descontinuado. Utilize o login próprio do ExatasLab.",
    },
    { status: 410 }
  );
}
