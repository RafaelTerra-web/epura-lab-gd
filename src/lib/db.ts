import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

export type UserRole = "admin" | "student";
export type UserStatus = "pending_first_access" | "active" | "revoked";
export type DbProvider = "postgres" | "sqlite" | "unconfigured";

export interface DbUserRow {
  id: string;
  username: string;
  email: string;
  password_hash: string | null;
  role: UserRole;
  status: UserStatus;
  is_primary_owner: number;
  invited_by: string | null;
  created_at: string;
  activated_at: string | null;
  last_login_at: string | null;
}

export interface SafeUserRecord {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isPrimaryOwner: boolean;
  invitedBy: string | null;
  createdAt: string;
  activatedAt: string | null;
  lastLoginAt: string | null;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "O login está indisponível no momento. Tente novamente em alguns minutos."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export const PRIMARY_OWNER_SEED = {
  id: "usr-rafael-owner",
  username: process.env.EXATASLAB_OWNER_USERNAME?.trim() || "Rafael",
  email: process.env.EXATASLAB_OWNER_EMAIL?.trim() || "rafaelmodiecai@gmail.com",
  role: "admin" as UserRole,
  status: "pending_first_access" as UserStatus,
  isPrimaryOwner: 1,
};

function getPostgresConnectionString(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_POOLED,
    process.env.NEON_DATABASE_URL,
  ];
  for (const c of candidates) {
    if (c && c.trim().length > 0) return c.trim();
  }
  return null;
}

export function getDbProvider(): DbProvider {
  if (getPostgresConnectionString()) return "postgres";
  if (process.env.VERCEL === "1" && !process.env.EXATASLAB_SQLITE_PATH) {
    return "unconfigured";
  }
  return "sqlite";
}

export function isDbConfigured(): boolean {
  return getDbProvider() !== "unconfigured";
}

interface SqlDriver {
  provider: "postgres" | "sqlite";
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  execute(text: string, params?: unknown[]): Promise<void>;
}

interface SqliteStatement {
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): unknown;
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

let cachedDriver: SqlDriver | null = null;
let cachedPostgresUrl: string | null = null;
let cachedSqlitePath: string | null = null;
let schemaPromise: Promise<void> | null = null;
let schemaTargetKey: string | null = null;

function createSqliteDriver(dbPath: string): SqlDriver {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const reqFn = createRequire(import.meta.url) as (id: string) => {
    DatabaseSync: new (path: string) => SqliteDatabase;
  };
  const { DatabaseSync } = reqFn("node:sqlite");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");

  // Convert PostgreSQL positional placeholders ($1, $2...) to SQLite '?' bindings cleanly
  const toSqliteParams = (sql: string, params: unknown[]) => {
    const ordered: unknown[] = [];
    const rewritten = sql.replace(/\$(\d+)/g, (_, numStr: string) => {
      const idx = Number(numStr) - 1;
      ordered.push(params[idx] ?? null);
      return "?";
    });
    return { rewritten, ordered };
  };

  return {
    provider: "sqlite",
    async query<T>(text: string, params: unknown[] = []): Promise<T[]> {
      const { rewritten, ordered } = toSqliteParams(text, params);
      const stmt = db.prepare(rewritten);
      return stmt.all(...ordered) as T[];
    },
    async execute(text: string, params: unknown[] = []): Promise<void> {
      const { rewritten, ordered } = toSqliteParams(text, params);
      if (!ordered.length && !/\$\d+/.test(text) && text.includes(";")) {
        db.exec(text);
        return;
      }
      const stmt = db.prepare(rewritten);
      stmt.run(...ordered);
    },
  };
}

function createPostgresDriver(connectionString: string): SqlDriver {
  const sql = neon(connectionString);
  return {
    provider: "postgres",
    async query<T>(text: string, params: unknown[] = []): Promise<T[]> {
      const rows = (await sql.query(text, params)) as T[];
      return rows;
    },
    async execute(text: string, params: unknown[] = []): Promise<void> {
      await sql.query(text, params);
    },
  };
}

function getDriver(): SqlDriver {
  const pgUrl = getPostgresConnectionString();
  if (pgUrl) {
    if (!cachedDriver || cachedDriver.provider !== "postgres" || cachedPostgresUrl !== pgUrl) {
      cachedDriver = createPostgresDriver(pgUrl);
      cachedPostgresUrl = pgUrl;
      cachedSqlitePath = null;
      schemaPromise = null;
    }
    return cachedDriver;
  }

  const sqliteOverride = process.env.EXATASLAB_SQLITE_PATH?.trim();
  if (process.env.VERCEL === "1" && !sqliteOverride) {
    throw new DatabaseNotConfiguredError();
  }

  const resolvedPath = sqliteOverride
    ? path.resolve(sqliteOverride)
    : path.join(process.cwd(), "data", "exataslab.db");

  if (!cachedDriver || cachedDriver.provider !== "sqlite" || cachedSqlitePath !== resolvedPath) {
    cachedDriver = createSqliteDriver(resolvedPath);
    cachedSqlitePath = resolvedPath;
    cachedPostgresUrl = null;
    schemaPromise = null;
  }
  return cachedDriver;
}

async function initSchemaAndSeed(driver: SqlDriver): Promise<void> {
  await driver.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      status TEXT NOT NULL DEFAULT 'pending_first_access',
      is_primary_owner INTEGER NOT NULL DEFAULT 0,
      invited_by TEXT,
      created_at TEXT NOT NULL,
      activated_at TEXT,
      last_login_at TEXT
    )
  `);

  await driver
    .execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_lower_email_uniq ON users (LOWER(email))`)
    .catch(() =>
      driver.execute(`CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email))`)
    );
  await driver
    .execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_lower_username_uniq ON users (LOWER(username))`)
    .catch(() =>
      driver.execute(`CREATE INDEX IF NOT EXISTS idx_users_lower_username ON users (LOWER(username))`)
    );

  await driver.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      user_agent TEXT
    )
  `);
  await driver.execute(`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id)`);
  await driver.execute(`CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at)`);

  await driver.execute(`
    CREATE TABLE IF NOT EXISTS user_progress (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  const now = new Date().toISOString();
  // Idempotent owner seed: inserts Rafael ONLY if email doesn't already exist
  const existing = await driver.query<{ id: string }>(
    `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [PRIMARY_OWNER_SEED.email]
  );

  if (existing.length === 0) {
    await driver.execute(
      `INSERT INTO users (id, username, email, password_hash, role, status, is_primary_owner, invited_by, created_at)
       VALUES ($1, $2, $3, NULL, $4, $5, $6, 'system-seed', $7)
       ON CONFLICT DO NOTHING`,
      [
        PRIMARY_OWNER_SEED.id,
        PRIMARY_OWNER_SEED.username,
        PRIMARY_OWNER_SEED.email,
        PRIMARY_OWNER_SEED.role,
        PRIMARY_OWNER_SEED.status,
        PRIMARY_OWNER_SEED.isPrimaryOwner,
        now,
      ]
    );
  }
}

export async function ensureSchema(): Promise<SqlDriver> {
  const driver = getDriver();
  const key =
    driver.provider === "postgres"
      ? `pg:${cachedPostgresUrl}`
      : `sqlite:${cachedSqlitePath}`;
  if (!schemaPromise || schemaTargetKey !== key) {
    schemaTargetKey = key;
    schemaPromise = initSchemaAndSeed(driver).catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
  return driver;
}

export function mapSafeUser(row: DbUserRow): SafeUserRecord {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role === "admin" ? "admin" : "student",
    status:
      row.status === "active" || row.status === "revoked"
        ? row.status
        : "pending_first_access",
    isPrimaryOwner: Number(row.is_primary_owner) === 1,
    invitedBy: row.invited_by ?? null,
    createdAt: row.created_at,
    activatedAt: row.activated_at ?? null,
    lastLoginAt: row.last_login_at ?? null,
  };
}

export async function findUserByIdentifier(identifier: string): Promise<DbUserRow | null> {
  const driver = await ensureSchema();
  const trimmed = identifier.trim();
  if (!trimmed) return null;
  const rows = await driver.query<DbUserRow>(
    `SELECT * FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1) LIMIT 1`,
    [trimmed]
  );
  return rows[0] ?? null;
}

export async function findUserByEmail(email: string): Promise<DbUserRow | null> {
  const driver = await ensureSchema();
  const trimmed = email.trim();
  if (!trimmed) return null;
  const rows = await driver.query<DbUserRow>(
    `SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [trimmed]
  );
  return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<DbUserRow | null> {
  const driver = await ensureSchema();
  const rows = await driver.query<DbUserRow>(
    `SELECT * FROM users WHERE id = $1 LIMIT 1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function listAllUsers(): Promise<SafeUserRecord[]> {
  const driver = await ensureSchema();
  const rows = await driver.query<DbUserRow>(
    `SELECT * FROM users ORDER BY is_primary_owner DESC, created_at ASC`
  );
  return rows.map(mapSafeUser);
}

export async function completeUserFirstAccess(params: {
  email: string;
  passwordHash: string;
  username?: string;
}): Promise<DbUserRow> {
  const driver = await ensureSchema();
  const now = new Date().toISOString();
  const user = await findUserByEmail(params.email);
  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }
  const nextUsername =
    Number(user.is_primary_owner) === 1
      ? user.username
      : params.username?.trim() || user.username;

  const updatedRows = await driver.query<DbUserRow>(
    `UPDATE users
     SET password_hash = $1,
         username = $2,
         status = 'active',
         activated_at = COALESCE(activated_at, $3),
         last_login_at = $3
     WHERE id = $4 AND status = 'pending_first_access' AND password_hash IS NULL
     RETURNING *`,
    [params.passwordHash, nextUsername, now, user.id]
  );
  const updated = updatedRows[0];
  if (!updated) throw new Error("ALREADY_ACTIVATED");
  return updated;
}

export async function touchUserLogin(userId: string): Promise<void> {
  const driver = await ensureSchema();
  const now = new Date().toISOString();
  await driver.execute(`UPDATE users SET last_login_at = $1 WHERE id = $2`, [now, userId]);
}

export async function createDbSession(params: {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  userAgent?: string | null;
}): Promise<void> {
  const driver = await ensureSchema();
  const id = `ses_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await driver.execute(
    `DELETE FROM sessions WHERE expires_at <= $1`,
    [now]
  ).catch(() => {});
  await driver.execute(
    `INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, params.tokenHash, params.userId, params.expiresAt, now, params.userAgent ?? null]
  );
}

export async function findActiveUserBySessionHash(tokenHash: string): Promise<DbUserRow | null> {
  const driver = await ensureSchema();
  const now = new Date().toISOString();
  const rows = await driver.query<DbUserRow>(
    `SELECT u.*
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > $2 AND u.status = 'active'
     LIMIT 1`,
    [tokenHash, now]
  );
  return rows[0] ?? null;
}

export async function deleteSessionByHash(tokenHash: string): Promise<void> {
  const driver = await ensureSchema();
  await driver.execute(`DELETE FROM sessions WHERE token_hash = $1`, [tokenHash]);
}

export async function revokeUserSessions(userId: string): Promise<void> {
  const driver = await ensureSchema();
  await driver.execute(`DELETE FROM sessions WHERE user_id = $1`, [userId]);
}

export async function inviteWhitelistUser(params: {
  username: string;
  email: string;
  role: UserRole;
  invitedBy: string;
}): Promise<SafeUserRecord> {
  const driver = await ensureSchema();
  const id = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await driver.execute(
    `INSERT INTO users (id, username, email, password_hash, role, status, is_primary_owner, invited_by, created_at)
     VALUES ($1, $2, $3, NULL, $4, 'pending_first_access', 0, $5, $6)`,
    [id, params.username.trim(), params.email.trim(), params.role, params.invitedBy, now]
  );
  const created = await findUserById(id);
  if (!created) throw new Error("FAILED_CREATE_USER");
  return mapSafeUser(created);
}

export async function updateWhitelistUserStatus(params: {
  id: string;
  action: "revoke" | "activate" | "reset_first_access" | "set_role";
  role?: UserRole;
}): Promise<SafeUserRecord | null> {
  const driver = await ensureSchema();
  const existing = await findUserById(params.id);
  if (!existing) return null;

  if (Number(existing.is_primary_owner) === 1) {
    throw new Error("CANNOT_MODIFY_PRIMARY_OWNER");
  }

  if (params.action === "revoke") {
    await driver.execute(`UPDATE users SET status = 'revoked' WHERE id = $1`, [params.id]);
    await revokeUserSessions(params.id);
  } else if (params.action === "activate") {
    const nextStatus = existing.password_hash ? "active" : "pending_first_access";
    await driver.execute(`UPDATE users SET status = $1 WHERE id = $2`, [nextStatus, params.id]);
  } else if (params.action === "reset_first_access") {
    await driver.execute(
      `UPDATE users SET status = 'pending_first_access', password_hash = NULL, activated_at = NULL WHERE id = $1`,
      [params.id]
    );
    await revokeUserSessions(params.id);
  } else if (params.action === "set_role") {
    const nextRole: UserRole = params.role === "admin" ? "admin" : "student";
    await driver.execute(`UPDATE users SET role = $1 WHERE id = $2`, [nextRole, params.id]);
  }

  const updated = await findUserById(params.id);
  return updated ? mapSafeUser(updated) : null;
}

export async function deleteWhitelistUser(id: string): Promise<boolean> {
  const driver = await ensureSchema();
  const existing = await findUserById(id);
  if (!existing) return false;
  if (Number(existing.is_primary_owner) === 1) {
    throw new Error("CANNOT_DELETE_PRIMARY_OWNER");
  }
  await driver.execute(`DELETE FROM users WHERE id = $1`, [id]);
  return true;
}

export async function getUserProgressJson(userId: string) {
  const driver = await ensureSchema();
  const rows = await driver.query<{ data_json: string; updated_at: string }>(
    `SELECT data_json, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function upsertUserProgressJson(
  userId: string,
  dataJson: string,
  expectedRevision?: string | null
): Promise<string | null> {
  const driver = await ensureSchema();
  const expectedTime = expectedRevision ? Date.parse(expectedRevision) : NaN;
  const now = new Date(Math.max(Date.now(), Number.isFinite(expectedTime) ? expectedTime + 1 : 0)).toISOString();
  // A legacy caller omitting the revision retains the original upsert behavior.
  const condition = expectedRevision === undefined ? "" : "WHERE user_progress.updated_at = $4";
  const params = expectedRevision === undefined
    ? [userId, dataJson, now]
    : [userId, dataJson, now, expectedRevision];
  const rows = await driver.query<{ updated_at: string }>(
    `INSERT INTO user_progress (user_id, data_json, updated_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET data_json = EXCLUDED.data_json, updated_at = EXCLUDED.updated_at
     ${condition} RETURNING updated_at`,
    params
  );
  return rows[0]?.updated_at ?? null;
}
