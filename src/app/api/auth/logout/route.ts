import { NextRequest, NextResponse } from "next/server";
import { revokeSessionFromRequest, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await revokeSessionFromRequest(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
