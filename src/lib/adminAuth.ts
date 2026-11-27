import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readPortalDb, type AdminAccount } from "@/lib/serverDb";

export const ADMIN_COOKIE_NAME = "ddl_admin_session";
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let cachedDbSecret: string | null = null;
let secretPromise: Promise<string> | null = null;
let revokedTableReady: Promise<void> | null = null;

async function getSessionSecret(): Promise<string> {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (cachedDbSecret) return cachedDbSecret;

  const sql = getNeonSql();
  if (!sql) return EPHEMERAL_FALLBACK_SECRET;

  if (!secretPromise) {
    secretPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS app_secrets (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `;
      const candidate = crypto.randomBytes(32).toString("hex");
      await sql`
        INSERT INTO app_secrets (key, value)
        VALUES ('admin_session_secret', ${candidate})
        ON CONFLICT (key) DO NOTHING
      `;
      const rows = (await sql`
        SELECT value FROM app_secrets WHERE key = 'admin_session_secret' LIMIT 1
      `) as Array<{ value: string }>;
      const resolved = rows[0]?.value || candidate;
      cachedDbSecret = resolved;
      return resolved;
    })().catch(() => {
      secretPromise = null;
      return EPHEMERAL_FALLBACK_SECRET;
    });
  }

  return secretPromise;
}

async function ensureRevokedTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!revokedTableReady) {
    revokedTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS revoked_tokens (
          jti TEXT PRIMARY KEY,
          exp BIGINT NOT NULL
        )
      `;
    })().catch((err) => {
      revokedTableReady = null;
      throw err;
    });
  }

  await revokedTableReady;
  return sql;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const REVOKED_FILE = path.join(process.cwd(), "data", "revoked-tokens.json");

function loadRevokedTokens(): Map<string, number> {
  const map = new Map<string, number>();
  try {
    const raw = fs.readFileSync(REVOKED_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    for (const [jti, exp] of Object.entries(parsed)) {
      if (typeof exp === "number" && exp > now) {
        map.set(jti, exp);
      }
    }
  } catch {
    // No persisted revocations yet
  }
  return map;
}

const revokedTokens = loadRevokedTokens();

function saveRevokedTokens(): void {
  try {
    fs.mkdirSync(path.dirname(REVOKED_FILE), { recursive: true });
    fs.writeFileSync(
      REVOKED_FILE,
      JSON.stringify(Object.fromEntries(revokedTokens.entries())),
      "utf8"
    );
  } catch {
    // Ignore write failure on read-only FS
  }
}

function pruneRevokedTokens() {
  const now = Date.now();
  let changed = false;
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
      changed = true;
    }
  }
  if (changed) saveRevokedTokens();
}

async function isTokenRevoked(jti: string): Promise<boolean> {
  try {
    const sql = await ensureRevokedTable();
    if (sql) {
      const now = Date.now();
      const rows = (await sql`
        SELECT jti FROM revoked_tokens
        WHERE jti = ${jti} AND exp > ${now}
        LIMIT 1
      `) as Array<{ jti: string }>;
      return rows.length > 0;
    }
  } catch {
    // Fallback to local map
  }

  pruneRevokedTokens();
  return revokedTokens.has(jti);
}

export async function signSessionToken(accountId: string): Promise<string> {
  const secret = await getSessionSecret();
  const exp = Date.now() + SESSION_TTL_MS;
  const jti = crypto.randomBytes(12).toString("hex");
  const payload = `${accountId}.${exp}.${jti}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined
): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [accountId, expStr, jti, sig] = parts;
  if (!accountId || !expStr || !jti || !sig) return null;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;

  if (await isTokenRevoked(jti)) return null;

  const secret = await getSessionSecret();
  const payload = `${accountId}.${expStr}.${jti}`;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return accountId;
}

export async function revokeSessionToken(
  token: string | undefined
): Promise<void> {
  if (!token) return;
  const parts = token.split(".");
  if (parts.length !== 4) return;
  const [, expStr, jti] = parts;
  const exp = Number(expStr);
  if (!jti || !Number.isFinite(exp) || exp <= Date.now()) return;

  try {
    const sql = await ensureRevokedTable();
    if (sql) {
      await sql`
        INSERT INTO revoked_tokens (jti, exp)
        VALUES (${jti}, ${exp})
        ON CONFLICT (jti) DO NOTHING
      `;
      await sql`DELETE FROM revoked_tokens WHERE exp <= ${Date.now()}`;
      return;
    }
  } catch {
    // Fallback to local file
  }

  pruneRevokedTokens();
  revokedTokens.set(jti, exp);
  saveRevokedTokens();
}

export async function getAuthenticatedAdmin(): Promise<AdminAccount | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const accountId = await verifySessionToken(token);
  if (!accountId) return null;

  const db = await readPortalDb();
  return db.adminAccounts.find((acc) => acc.id === accountId) ?? null;
}

export async function requireAdmin(): Promise<
  { admin: AdminAccount; error?: never } | { admin?: never; error: NextResponse }
> {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return {
      error: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }
  return { admin };
}

export function sanitizeAccount(acc: AdminAccount) {
  return {
    id: acc.id,
    name: acc.name,
    email: acc.email,
    role: acc.role,
    createdAt: acc.createdAt,
  };
}
