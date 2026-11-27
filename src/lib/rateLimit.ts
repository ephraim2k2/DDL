import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

const buckets = new Map<string, number[]>();

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let rateLimitTableReady: Promise<void> | null = null;

async function ensureRateLimitTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!rateLimitTableReady) {
    rateLimitTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          key TEXT PRIMARY KEY,
          count INT NOT NULL,
          reset_at BIGINT NOT NULL
        )
      `;
    })().catch((err) => {
      rateLimitTableReady = null;
      throw err;
    });
  }

  await rateLimitTableReady;
  return sql;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): NextResponse | null {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, timestamps);
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
  return null;
}

/**
 * Distributed fixed-window rate limiter backed by Neon Postgres when
 * DATABASE_URL is configured (shared across all Vercel serverless instances),
 * with an automatic in-memory fallback for local development or DB hiccups.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<NextResponse | null> {
  try {
    const sql = await ensureRateLimitTable();
    if (sql) {
      const now = Date.now();
      const nextReset = now + windowMs;
      const rows = (await sql`
        INSERT INTO rate_limits (key, count, reset_at)
        VALUES (${key}, 1, ${nextReset})
        ON CONFLICT (key) DO UPDATE
        SET
          count = CASE
            WHEN rate_limits.reset_at <= ${now} THEN 1
            ELSE rate_limits.count + 1
          END,
          reset_at = CASE
            WHEN rate_limits.reset_at <= ${now} THEN ${nextReset}
            ELSE rate_limits.reset_at
          END
        RETURNING count, reset_at
      `) as Array<{ count: number; reset_at: string | number }>;

      const row = rows[0];
      if (row && Number(row.count) > maxRequests) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((Number(row.reset_at) - now) / 1000)
        );
        return NextResponse.json(
          { error: "Too many requests. Please wait a moment and try again." },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfterSec) },
          }
        );
      }
      return null;
    }
  } catch {
    // Fall back to in-memory limiter if Postgres is temporarily unreachable
  }

  return checkMemoryRateLimit(key, maxRequests, windowMs);
}
