import crypto from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest, NextResponse } from "next/server";

const scryptAsync = promisify(crypto.scrypt);
const DUMMY_SALT = "00112233445566778899aabbccddeeff";
import {
  createDbSession,
  deleteSessionByHash,
  findActiveUserBySessionHash,
  type DbUserRow,
  type UserRole,
} from "./db";

export interface AuthUser {
  id: string;
  /** Kept equal to `id` for backward compatibility with localStorage progress namespaces */
  sub: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  isPrimaryOwner: boolean;
  picture?: string;
}

export const SESSION_COOKIE_NAME = "exataslab_session";
/** @deprecated Google OAuth was replaced by ExatasLab native DB-backed auth. */
export const OAUTH_STATE_COOKIE_NAME = "exataslab_oauth";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function getRequestOrigin(req: Request): string {
  const forwardedProto = req.headers.get("x-forwarded-proto");
  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  const url = new URL(req.url);
  return url.origin;
}

/**
 * Generates a salted async scrypt password hash: `scrypt$<saltHex>$<hashHex>`.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(plainPassword, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

/**
 * Constant-time async scrypt password verification.
 */
export async function verifyPassword(
  plainPassword: string,
  storedHash: string | null
): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = (await scryptAsync(plainPassword, salt, 64)) as Buffer;
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Constant-time dummy scrypt work to neutralize user-existence timing oracles.
 */
export async function verifyDummyPassword(plainPassword: string): Promise<void> {
  try {
    await scryptAsync(plainPassword.slice(0, 128), DUMMY_SALT, 64);
  } catch {
    // ignore
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function toAuthUser(row: DbUserRow): AuthUser {
  return {
    id: row.id,
    sub: row.id,
    username: row.username,
    name: row.username,
    email: row.email,
    role: row.role === "admin" ? "admin" : "student",
    isPrimaryOwner: Number(row.is_primary_owner) === 1,
  };
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const origin = getRequestOrigin(req);
  const isLocalHttp =
    origin.startsWith("http://localhost") ||
    origin.startsWith("http://127.0.0.1");
  return (
    process.env.VERCEL === "1" ||
    proto === "https" ||
    (origin.startsWith("https://") && !isLocalHttp)
  );
}

export async function issueSessionCookie(params: {
  res: NextResponse;
  user: DbUserRow;
  req: Request;
}): Promise<AuthUser> {
  const rawToken = base64UrlEncode(crypto.randomBytes(32));
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await createDbSession({
    tokenHash,
    userId: params.user.id,
    expiresAt,
    userAgent: params.req.headers.get("user-agent")?.slice(0, 180) ?? null,
  });

  const isSecureCookie = isHttpsRequest(params.req);

  params.res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return toAuthUser(params.user);
}

export async function getAuthenticatedUser(req: NextRequest): Promise<AuthUser | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const row = await findActiveUserBySessionHash(tokenHash);
  return row ? toAuthUser(row) : null;
}

export async function revokeSessionFromRequest(req: NextRequest): Promise<void> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return;
  await deleteSessionByHash(hashSessionToken(token)).catch(() => {});
}

/** @deprecated Google OAuth was replaced by ExatasLab native DB-backed auth. */
export function isGoogleAuthConfigured(): boolean {
  return false;
}
