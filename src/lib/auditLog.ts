import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import type { AdminAccount } from "@/lib/serverDb";

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

const AUDIT_FILE = path.join(process.cwd(), "data", "audit-logs.json");

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let auditTableReady: Promise<void> | null = null;

async function ensureAuditTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!auditTableReady) {
    auditTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS audit_logs (
          id TEXT PRIMARY KEY,
          actor_id TEXT NOT NULL,
          actor_name TEXT NOT NULL,
          actor_email TEXT NOT NULL,
          action TEXT NOT NULL,
          target_type TEXT NOT NULL,
          target_id TEXT NOT NULL,
          summary TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
        ON audit_logs (created_at DESC)
      `;
    })().catch((err) => {
      auditTableReady = null;
      throw err;
    });
  }

  await auditTableReady;
  return sql;
}

export async function recordAuditLog(params: {
  admin: Pick<AdminAccount, "id" | "name" | "email">;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const entry: AuditLogEntry = {
    id: `AUD-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    actorId: params.admin.id,
    actorName: params.admin.name,
    actorEmail: params.admin.email,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    summary: params.summary.slice(0, 300),
    createdAt: new Date().toISOString(),
  };

  try {
    const sql = await ensureAuditTable();
    if (sql) {
      await sql`
        INSERT INTO audit_logs (
          id, actor_id, actor_name, actor_email,
          action, target_type, target_id, summary
        )
        VALUES (
          ${entry.id}, ${entry.actorId}, ${entry.actorName}, ${entry.actorEmail},
          ${entry.action}, ${entry.targetType}, ${entry.targetId}, ${entry.summary}
        )
      `;
      return;
    }

    let existing: AuditLogEntry[] = [];
    try {
      const raw = await fs.readFile(AUDIT_FILE, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = parsed as AuditLogEntry[];
    } catch {
      // No audit file yet
    }
    const next = [entry, ...existing].slice(0, 1000);
    await fs.mkdir(path.dirname(AUDIT_FILE), { recursive: true });
    await fs.writeFile(AUDIT_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Audit logging must never break primary admin actions
  }
}

export async function listAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  const safeLimit = Math.min(500, Math.max(1, Math.floor(limit)));
  try {
    const sql = await ensureAuditTable();
    if (sql) {
      const rows = (await sql`
        SELECT
          id, actor_id, actor_name, actor_email,
          action, target_type, target_id, summary, created_at
        FROM audit_logs
        ORDER BY created_at DESC
        LIMIT ${safeLimit}
      `) as Array<{
        id: string;
        actor_id: string;
        actor_name: string;
        actor_email: string;
        action: string;
        target_type: string;
        target_id: string;
        summary: string;
        created_at: string | Date;
      }>;

      return rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorName: r.actor_name,
        actorEmail: r.actor_email,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        summary: r.summary,
        createdAt:
          r.created_at instanceof Date
            ? r.created_at.toISOString()
            : String(r.created_at),
      }));
    }

    const raw = await fs.readFile(AUDIT_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed as AuditLogEntry[]).slice(0, safeLimit)
      : [];
  } catch {
    return [];
  }
}
