import { neon } from "@neondatabase/serverless";
import type { AdminDonation } from "@/components/admin/adminMockData";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";

export interface DonationStats {
  verifiedNgn: number;
  pendingNgn: number;
  totalCount: number;
}

export interface DonationQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface DonationQueryResult {
  donations: AdminDonation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: DonationStats;
}

export function normalizePhoneDigits(phone?: string): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length >= 13) {
    return digits.slice(3);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let donationsTableReady: Promise<void> | null = null;

interface DbDonationRow {
  id: string;
  donor_name: string;
  donor_email: string;
  donor_phone: string | null;
  project_title: string;
  amount: string | number;
  currency: string;
  channel: string;
  payout_account_id: string | null;
  payout_account_label: string | null;
  status: string;
  date: string;
  receipt_sent: boolean;
}

function mapRowToDonation(row: DbDonationRow): AdminDonation {
  return {
    id: row.id,
    date: row.date,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    ...(row.donor_phone ? { donorPhone: row.donor_phone } : {}),
    projectTitle: row.project_title,
    channel: row.channel as AdminDonation["channel"],
    currency: row.currency === "USD" ? "USD" : "NGN",
    amount: Number(row.amount),
    status:
      row.status === "Verified" ? "Verified" : "Pending Verification",
    receiptSent: Boolean(row.receipt_sent),
    ...(row.payout_account_id
      ? { payoutAccountId: row.payout_account_id }
      : {}),
    ...(row.payout_account_label
      ? { payoutAccountLabel: row.payout_account_label }
      : {}),
  };
}

async function ensureDonationsTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!donationsTableReady) {
    donationsTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS donations (
          id TEXT PRIMARY KEY,
          donor_name TEXT NOT NULL,
          donor_email TEXT NOT NULL,
          donor_phone TEXT,
          phone_digits TEXT,
          project_title TEXT NOT NULL,
          amount NUMERIC NOT NULL,
          currency TEXT NOT NULL DEFAULT 'NGN',
          channel TEXT NOT NULL,
          payout_account_id TEXT,
          payout_account_label TEXT,
          status TEXT NOT NULL,
          date TEXT NOT NULL,
          receipt_sent BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_donations_created_at
        ON donations (created_at DESC)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_donations_status
        ON donations (status)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_donations_phone_digits
        ON donations (phone_digits)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_donations_email_lower
        ON donations (LOWER(donor_email))
      `;

      // One-time automatic migration of any legacy donations stored in portal_state JSONB
      const legacyCheck = (await sql`
        SELECT jsonb_array_length(COALESCE(data->'donations', '[]'::jsonb)) AS cnt
        FROM portal_state
        WHERE id = 'main'
        LIMIT 1
      `) as Array<{ cnt: number | null }>;

      const legacyCount = Number(legacyCheck[0]?.cnt ?? 0);
      if (legacyCount > 0) {
        const db = await readPortalDb();
        if (Array.isArray(db.donations) && db.donations.length > 0) {
          // Insert oldest first so created_at ordering stays natural
          const ordered = [...db.donations].reverse();
          for (const d of ordered) {
            const digits = normalizePhoneDigits(d.donorPhone);
            await sql`
              INSERT INTO donations (
                id, donor_name, donor_email, donor_phone, phone_digits,
                project_title, amount, currency, channel,
                payout_account_id, payout_account_label,
                status, date, receipt_sent
              )
              VALUES (
                ${d.id}, ${d.donorName}, ${d.donorEmail}, ${d.donorPhone ?? null},
                ${digits || null}, ${d.projectTitle}, ${d.amount}, ${d.currency},
                ${d.channel}, ${d.payoutAccountId ?? null}, ${d.payoutAccountLabel ?? null},
                ${d.status}, ${d.date}, ${Boolean(d.receiptSent)}
              )
              ON CONFLICT (id) DO NOTHING
            `;
          }
          db.donations = [];
          await writePortalDb(db);
        }
      }
    })().catch((err) => {
      donationsTableReady = null;
      throw err;
    });
  }

  await donationsTableReady;
  return sql;
}

export async function queryDonations(
  params: DonationQueryParams = {}
): Promise<DonationQueryResult> {
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(10000, Math.max(1, Math.floor(params.limit ?? 25)));
  const status =
    params.status && params.status !== "ALL" ? params.status : null;
  const search = params.search?.trim() ?? "";

  const sql = await ensureDonationsTable();
  if (sql) {
    const pattern = search ? `%${search}%` : null;

    const statsRows = (await sql`
      SELECT
        COUNT(*)::int AS total_count,
        COALESCE(SUM(CASE WHEN currency = 'NGN' AND status = 'Verified' THEN amount ELSE 0 END), 0)::numeric AS verified_ngn,
        COALESCE(SUM(CASE WHEN currency = 'NGN' AND status = 'Pending Verification' THEN amount ELSE 0 END), 0)::numeric AS pending_ngn
      FROM donations
    `) as Array<{
      total_count: number;
      verified_ngn: string | number;
      pending_ngn: string | number;
    }>;

    const countRows = (await sql`
      SELECT COUNT(*)::int AS filtered_count
      FROM donations
      WHERE (${status}::text IS NULL OR status = ${status})
        AND (
          ${pattern}::text IS NULL
          OR donor_name ILIKE ${pattern}
          OR id ILIKE ${pattern}
          OR donor_email ILIKE ${pattern}
          OR project_title ILIKE ${pattern}
        )
    `) as Array<{ filtered_count: number }>;

    const total = Number(countRows[0]?.filtered_count ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const rows = (await sql`
      SELECT
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
      FROM donations
      WHERE (${status}::text IS NULL OR status = ${status})
        AND (
          ${pattern}::text IS NULL
          OR donor_name ILIKE ${pattern}
          OR id ILIKE ${pattern}
          OR donor_email ILIKE ${pattern}
          OR project_title ILIKE ${pattern}
        )
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `) as DbDonationRow[];

    return {
      donations: rows.map(mapRowToDonation),
      total,
      page: safePage,
      limit,
      totalPages,
      stats: {
        totalCount: Number(statsRows[0]?.total_count ?? 0),
        verifiedNgn: Number(statsRows[0]?.verified_ngn ?? 0),
        pendingNgn: Number(statsRows[0]?.pending_ngn ?? 0),
      },
    };
  }

  // Local JSON fallback
  const db = await readPortalDb();
  const all = db.donations ?? [];
  const stats: DonationStats = {
    totalCount: all.length,
    verifiedNgn: all
      .filter((d) => d.currency === "NGN" && d.status === "Verified")
      .reduce((sum, d) => sum + d.amount, 0),
    pendingNgn: all
      .filter(
        (d) => d.currency === "NGN" && d.status === "Pending Verification"
      )
      .reduce((sum, d) => sum + d.amount, 0),
  };

  const lower = search.toLowerCase();
  const filtered = all.filter((d) => {
    const matchesStatus = !status || d.status === status;
    const matchesSearch =
      !lower ||
      d.donorName.toLowerCase().includes(lower) ||
      d.id.toLowerCase().includes(lower) ||
      d.donorEmail.toLowerCase().includes(lower) ||
      d.projectTitle.toLowerCase().includes(lower);
    return matchesStatus && matchesSearch;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;

  return {
    donations: filtered.slice(offset, offset + limit),
    total,
    page: safePage,
    limit,
    totalPages,
    stats,
  };
}

export async function getRecentVerifiedDonations(
  limit = 10
): Promise<AdminDonation[]> {
  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      SELECT
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
      FROM donations
      WHERE status = 'Verified'
      ORDER BY created_at DESC
      LIMIT ${limit}
    `) as DbDonationRow[];
    return rows.map(mapRowToDonation);
  }

  const db = await readPortalDb();
  return (db.donations ?? [])
    .filter((d) => d.status === "Verified")
    .slice(0, limit);
}

export async function findDonationById(
  id: string
): Promise<AdminDonation | null> {
  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      SELECT
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
      FROM donations
      WHERE id = ${id}
      LIMIT 1
    `) as DbDonationRow[];
    return rows[0] ? mapRowToDonation(rows[0]) : null;
  }

  const db = await readPortalDb();
  return (db.donations ?? []).find((d) => d.id === id) ?? null;
}

export async function findLatestDonationByEmail(
  email: string
): Promise<AdminDonation | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      SELECT
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
      FROM donations
      WHERE LOWER(donor_email) = ${normalized}
      ORDER BY created_at DESC
      LIMIT 1
    `) as DbDonationRow[];
    return rows[0] ? mapRowToDonation(rows[0]) : null;
  }

  const db = await readPortalDb();
  return (
    (db.donations ?? []).find(
      (d) => d.donorEmail.toLowerCase() === normalized
    ) ?? null
  );
}

export async function findVerifiedDonationByPhone(
  phone: string
): Promise<{ donorName: string; donorEmail: string } | null> {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 10) return null;

  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      SELECT donor_name, donor_email
      FROM donations
      WHERE status = 'Verified' AND phone_digits = ${digits}
      ORDER BY created_at DESC
      LIMIT 1
    `) as Array<{ donor_name: string; donor_email: string }>;
    if (!rows[0]) return null;
    return {
      donorName: rows[0].donor_name,
      donorEmail: rows[0].donor_email,
    };
  }

  const db = await readPortalDb();
  const match = (db.donations ?? []).find((d) => {
    if (d.status !== "Verified" || !d.donorPhone) return false;
    const dDigits = normalizePhoneDigits(d.donorPhone);
    return dDigits.length >= 10 && dDigits === digits;
  });
  return match
    ? { donorName: match.donorName, donorEmail: match.donorEmail }
    : null;
}

export async function insertDonation(record: AdminDonation): Promise<void> {
  const sql = await ensureDonationsTable();
  if (sql) {
    const digits = normalizePhoneDigits(record.donorPhone);
    await sql`
      INSERT INTO donations (
        id, donor_name, donor_email, donor_phone, phone_digits,
        project_title, amount, currency, channel,
        payout_account_id, payout_account_label,
        status, date, receipt_sent
      )
      VALUES (
        ${record.id}, ${record.donorName}, ${record.donorEmail},
        ${record.donorPhone ?? null}, ${digits || null},
        ${record.projectTitle}, ${record.amount}, ${record.currency},
        ${record.channel}, ${record.payoutAccountId ?? null},
        ${record.payoutAccountLabel ?? null}, ${record.status},
        ${record.date}, ${Boolean(record.receiptSent)}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    return;
  }

  const db = await readPortalDb();
  if (!db.donations.some((d) => d.id === record.id)) {
    db.donations = [record, ...db.donations];
    await writePortalDb(db);
  }
}

export async function updateDonationById(
  id: string,
  patch: {
    status?: "Verified" | "Pending Verification";
    receiptSent?: boolean;
    channel?: AdminDonation["channel"];
  }
): Promise<AdminDonation | null> {
  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      UPDATE donations
      SET
        status = COALESCE(${patch.status ?? null}, status),
        receipt_sent = COALESCE(${
          typeof patch.receiptSent === "boolean" ? patch.receiptSent : null
        }, receipt_sent),
        channel = COALESCE(${patch.channel ?? null}, channel)
      WHERE id = ${id}
      RETURNING
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
    `) as DbDonationRow[];
    return rows[0] ? mapRowToDonation(rows[0]) : null;
  }

  const db = await readPortalDb();
  const idx = db.donations.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const next = { ...db.donations[idx] };
  if (patch.status) next.status = patch.status;
  if (typeof patch.receiptSent === "boolean") {
    next.receiptSent = patch.receiptSent;
  }
  if (patch.channel) next.channel = patch.channel;
  db.donations[idx] = next;
  await writePortalDb(db);
  return next;
}

/**
 * Atomically transitions a donation to 'Verified' only if it is not already
 * Verified, preventing concurrent webhooks from double-crediting a project.
 */
export async function markDonationVerifiedAtomic(
  id: string,
  channel: AdminDonation["channel"]
): Promise<AdminDonation | null> {
  const sql = await ensureDonationsTable();
  if (sql) {
    const rows = (await sql`
      UPDATE donations
      SET status = 'Verified', channel = ${channel}
      WHERE id = ${id} AND status <> 'Verified'
      RETURNING
        id, donor_name, donor_email, donor_phone, project_title,
        amount, currency, channel, payout_account_id, payout_account_label,
        status, date, receipt_sent
    `) as DbDonationRow[];
    return rows[0] ? mapRowToDonation(rows[0]) : null;
  }

  const db = await readPortalDb();
  const idx = db.donations.findIndex((d) => d.id === id);
  if (idx === -1 || db.donations[idx].status === "Verified") return null;

  const updated: AdminDonation = {
    ...db.donations[idx],
    channel,
    status: "Verified",
  };
  db.donations[idx] = updated;
  await writePortalDb(db);
  return updated;
}
