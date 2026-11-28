import { neon } from "@neondatabase/serverless";
import {
  readPortalDb,
  writePortalDb,
  type PortalContactInquiry,
} from "@/lib/serverDb";

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let inquiriesTableReady: Promise<void> | null = null;

interface DbInquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  topic: string;
  message: string;
  status: string;
  date_label: string;
}

function mapRowToInquiry(row: DbInquiryRow): PortalContactInquiry {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    ...(row.phone ? { phone: row.phone } : {}),
    topic: row.topic,
    message: row.message,
    status: row.status === "Replied" ? "Replied" : "Unread",
    createdAt: row.date_label,
  };
}

async function ensureInquiriesTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!inquiriesTableReady) {
    inquiriesTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS inquiries (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          topic TEXT NOT NULL,
          message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Unread',
          date_label TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
        ON inquiries (created_at DESC)
      `;

      // One-time automatic migration of any legacy inquiries in portal_state JSONB
      const legacyCheck = (await sql`
        SELECT jsonb_array_length(COALESCE(data->'inquiries', '[]'::jsonb)) AS cnt
        FROM portal_state
        WHERE id = 'main'
        LIMIT 1
      `) as Array<{ cnt: number | null }>;

      const legacyCount = Number(legacyCheck[0]?.cnt ?? 0);
      if (legacyCount > 0) {
        const db = await readPortalDb();
        if (Array.isArray(db.inquiries) && db.inquiries.length > 0) {
          const ordered = [...db.inquiries].reverse();
          for (const inq of ordered) {
            await sql`
              INSERT INTO inquiries (
                id, name, email, phone, topic, message, status, date_label
              )
              VALUES (
                ${inq.id}, ${inq.name}, ${inq.email}, ${inq.phone ?? null},
                ${inq.topic}, ${inq.message}, ${inq.status}, ${inq.createdAt}
              )
              ON CONFLICT (id) DO NOTHING
            `;
          }
          db.inquiries = [];
          await writePortalDb(db);
        }
      }
    })().catch((err) => {
      inquiriesTableReady = null;
      throw err;
    });
  }

  await inquiriesTableReady;
  return sql;
}

export async function listInquiries(
  limit = 500
): Promise<PortalContactInquiry[]> {
  const sql = await ensureInquiriesTable();
  if (sql) {
    const rows = (await sql`
      SELECT id, name, email, phone, topic, message, status, date_label
      FROM inquiries
      ORDER BY created_at DESC
      LIMIT ${limit}
    `) as DbInquiryRow[];
    return rows.map(mapRowToInquiry);
  }

  const db = await readPortalDb();
  return (db.inquiries ?? []).slice(0, limit);
}

export async function insertInquiry(
  inquiry: PortalContactInquiry
): Promise<void> {
  const sql = await ensureInquiriesTable();
  if (sql) {
    await sql`
      INSERT INTO inquiries (
        id, name, email, phone, topic, message, status, date_label
      )
      VALUES (
        ${inquiry.id}, ${inquiry.name}, ${inquiry.email},
        ${inquiry.phone ?? null}, ${inquiry.topic}, ${inquiry.message},
        ${inquiry.status}, ${inquiry.createdAt}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    return;
  }

  const db = await readPortalDb();
  db.inquiries = [inquiry, ...(db.inquiries ?? [])];
  await writePortalDb(db);
}

export async function updateInquiryStatus(
  id: string,
  status: "Unread" | "Replied"
): Promise<PortalContactInquiry | null> {
  const sql = await ensureInquiriesTable();
  if (sql) {
    const rows = (await sql`
      UPDATE inquiries
      SET status = ${status}
      WHERE id = ${id}
      RETURNING id, name, email, phone, topic, message, status, date_label
    `) as DbInquiryRow[];
    return rows[0] ? mapRowToInquiry(rows[0]) : null;
  }

  const db = await readPortalDb();
  const idx = db.inquiries.findIndex((i) => i.id === id);
  if (idx === -1) return null;

  db.inquiries[idx].status = status;
  await writePortalDb(db);
  return db.inquiries[idx];
}
