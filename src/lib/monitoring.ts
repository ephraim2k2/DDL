import { neon } from "@neondatabase/serverless";

const MAX_MESSAGE_CHARS = 1000;
const MAX_STACK_CHARS = 4000;
const ALERT_DEDUPE_MINUTES = 10;
const RETENTION_DAYS = 30;

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let errorLogsTableReady: Promise<void> | null = null;

async function ensureErrorLogsTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!errorLogsTableReady) {
    errorLogsTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS error_logs (
          id BIGSERIAL PRIMARY KEY,
          context TEXT NOT NULL,
          message TEXT NOT NULL,
          stack TEXT,
          meta JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_error_logs_context_created
        ON error_logs (context, created_at DESC)
      `;
    })().catch((err) => {
      errorLogsTableReady = null;
      throw err;
    });
  }

  await errorLogsTableReady;
  return sql;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

async function sendAlert(
  context: string,
  message: string,
  meta?: Record<string, unknown>
): Promise<void> {
  const url = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!url) return;

  const metaText = meta ? ` | ${truncate(JSON.stringify(meta), 500)}` : "";
  const text = `🚨 DDL Portal error [${context}]: ${truncate(message, 400)}${metaText}`;

  // `text` works for Slack-compatible hooks, `content` for Discord.
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, content: text }),
    signal: AbortSignal.timeout(4000),
  });
}

/**
 * Central error reporter. Always logs to the server console (visible in
 * Vercel logs), persists to Postgres when configured, and sends a
 * de-duplicated alert to ALERT_WEBHOOK_URL when set. Never throws, so it is
 * safe to call from inside API route catch blocks.
 *
 * Do not pass secrets or full card/PII data in `meta`.
 */
export async function reportError(
  context: string,
  error: unknown,
  meta?: Record<string, unknown>
): Promise<void> {
  const message = truncate(
    error instanceof Error ? error.message : String(error),
    MAX_MESSAGE_CHARS
  );
  const stack =
    error instanceof Error && error.stack
      ? truncate(error.stack, MAX_STACK_CHARS)
      : null;

  console.error(`[${context}] ${message}`, meta ?? "");

  let shouldAlert = true;

  try {
    const sql = await ensureErrorLogsTable();
    if (sql) {
      await sql`
        INSERT INTO error_logs (context, message, stack, meta)
        VALUES (
          ${context}, ${message}, ${stack},
          ${meta ? JSON.stringify(meta) : null}::jsonb
        )
      `;

      // Alert only on the first occurrence per context within the window
      const rows = (await sql`
        SELECT COUNT(*)::int AS recent
        FROM error_logs
        WHERE context = ${context}
          AND created_at > NOW() - make_interval(mins => ${ALERT_DEDUPE_MINUTES})
      `) as Array<{ recent: number }>;
      shouldAlert = Number(rows[0]?.recent ?? 1) <= 1;

      if (Math.random() < 0.02) {
        await sql`
          DELETE FROM error_logs
          WHERE created_at < NOW() - make_interval(days => ${RETENTION_DAYS})
        `;
      }
    }
  } catch {
    // Storage failure must never mask the original error
  }

  if (!shouldAlert) return;

  try {
    await sendAlert(context, message, meta);
  } catch {
    // Alert delivery is best-effort
  }
}
