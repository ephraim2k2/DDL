import { neon } from "@neondatabase/serverless";
import type { AdminProject } from "@/components/admin/adminMockData";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

let projectsTableReady: Promise<void> | null = null;

interface DbProjectRow {
  id: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  target_ngn: string | number;
  raised_ngn: string | number;
  status: string;
  featured: boolean;
  completed: boolean;
  thumbnail: string;
  payout_account_id: string | null;
}

function mapRowToProject(row: DbProjectRow): AdminProject {
  return {
    id: row.id,
    title: row.title,
    category: row.category as AdminProject["category"],
    summary: row.summary,
    description: row.description,
    targetNgn: Number(row.target_ngn),
    raisedNgn: Number(row.raised_ngn),
    status: row.status === "Draft" ? "Draft" : "Published",
    featured: Boolean(row.featured),
    completed: Boolean(row.completed),
    thumbnail: row.thumbnail,
    ...(row.payout_account_id
      ? { payoutAccountId: row.payout_account_id }
      : {}),
  };
}

async function ensureProjectsTable() {
  const sql = getNeonSql();
  if (!sql) return null;

  if (!projectsTableReady) {
    projectsTableReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          summary TEXT NOT NULL,
          description TEXT NOT NULL,
          target_ngn NUMERIC NOT NULL DEFAULT 0,
          raised_ngn NUMERIC NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'Published',
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          completed BOOLEAN NOT NULL DEFAULT FALSE,
          thumbnail TEXT NOT NULL,
          payout_account_id TEXT,
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_projects_status_sort
        ON projects (status, sort_order ASC, created_at DESC)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_projects_title_lower
        ON projects (LOWER(title))
      `;

      // One-time automatic migration of any legacy projects in portal_state JSONB
      const legacyCheck = (await sql`
        SELECT jsonb_array_length(COALESCE(data->'projects', '[]'::jsonb)) AS cnt
        FROM portal_state
        WHERE id = 'main'
        LIMIT 1
      `) as Array<{ cnt: number | null }>;

      const legacyCount = Number(legacyCheck[0]?.cnt ?? 0);
      if (legacyCount > 0) {
        const db = await readPortalDb();
        if (Array.isArray(db.projects) && db.projects.length > 0) {
          for (let i = 0; i < db.projects.length; i++) {
            const p = db.projects[i];
            await sql`
              INSERT INTO projects (
                id, title, category, summary, description,
                target_ngn, raised_ngn, status, featured, completed,
                thumbnail, payout_account_id, sort_order
              )
              VALUES (
                ${p.id}, ${p.title}, ${p.category}, ${p.summary},
                ${p.description}, ${p.targetNgn}, ${p.raisedNgn},
                ${p.status}, ${Boolean(p.featured)}, ${Boolean(p.completed)},
                ${p.thumbnail}, ${p.payoutAccountId ?? null}, ${i}
              )
              ON CONFLICT (id) DO NOTHING
            `;
          }
          db.projects = [];
          await writePortalDb(db);
        }
      }
    })().catch((err) => {
      projectsTableReady = null;
      throw err;
    });
  }

  await projectsTableReady;
  return sql;
}

export async function listProjects(
  publishedOnly = false
): Promise<AdminProject[]> {
  const sql = await ensureProjectsTable();
  if (sql) {
    const rows = (
      publishedOnly
        ? await sql`
            SELECT
              id, title, category, summary, description,
              target_ngn, raised_ngn, status, featured, completed,
              thumbnail, payout_account_id
            FROM projects
            WHERE status = 'Published'
            ORDER BY sort_order ASC, created_at DESC
          `
        : await sql`
            SELECT
              id, title, category, summary, description,
              target_ngn, raised_ngn, status, featured, completed,
              thumbnail, payout_account_id
            FROM projects
            ORDER BY sort_order ASC, created_at DESC
          `
    ) as DbProjectRow[];
    return rows.map(mapRowToProject);
  }

  const db = await readPortalDb();
  return publishedOnly
    ? db.projects.filter((p) => p.status === "Published")
    : db.projects;
}

export async function findProjectByTitle(
  title: string
): Promise<AdminProject | null> {
  const normalized = title.trim().toLowerCase();
  if (!normalized) return null;

  const sql = await ensureProjectsTable();
  if (sql) {
    const rows = (await sql`
      SELECT
        id, title, category, summary, description,
        target_ngn, raised_ngn, status, featured, completed,
        thumbnail, payout_account_id
      FROM projects
      WHERE LOWER(title) = ${normalized}
      LIMIT 1
    `) as DbProjectRow[];
    return rows[0] ? mapRowToProject(rows[0]) : null;
  }

  const db = await readPortalDb();
  return (
    db.projects.find((p) => p.title.toLowerCase() === normalized) ?? null
  );
}

export async function insertProject(project: AdminProject): Promise<void> {
  const sql = await ensureProjectsTable();
  if (sql) {
    await sql`
      INSERT INTO projects (
        id, title, category, summary, description,
        target_ngn, raised_ngn, status, featured, completed,
        thumbnail, payout_account_id, sort_order
      )
      VALUES (
        ${project.id}, ${project.title}, ${project.category},
        ${project.summary}, ${project.description}, ${project.targetNgn},
        ${project.raisedNgn}, ${project.status}, ${Boolean(project.featured)},
        ${Boolean(project.completed)}, ${project.thumbnail},
        ${project.payoutAccountId ?? null}, -1
      )
    `;
    return;
  }

  const db = await readPortalDb();
  db.projects = [project, ...db.projects];
  await writePortalDb(db);
}

export async function updateProjectById(
  id: string,
  patch: Partial<AdminProject>
): Promise<AdminProject | null> {
  const sql = await ensureProjectsTable();
  if (sql) {
    const hasPayoutKey = Object.prototype.hasOwnProperty.call(
      patch,
      "payoutAccountId"
    );
    const rows = (await sql`
      UPDATE projects
      SET
        title = COALESCE(${patch.title ?? null}, title),
        category = COALESCE(${patch.category ?? null}, category),
        summary = COALESCE(${patch.summary ?? null}, summary),
        description = COALESCE(${patch.description ?? null}, description),
        target_ngn = COALESCE(${
          typeof patch.targetNgn === "number" ? patch.targetNgn : null
        }, target_ngn),
        raised_ngn = COALESCE(${
          typeof patch.raisedNgn === "number" ? patch.raisedNgn : null
        }, raised_ngn),
        status = COALESCE(${patch.status ?? null}, status),
        featured = COALESCE(${
          typeof patch.featured === "boolean" ? patch.featured : null
        }, featured),
        completed = COALESCE(${
          typeof patch.completed === "boolean" ? patch.completed : null
        }, completed),
        thumbnail = COALESCE(${patch.thumbnail ?? null}, thumbnail),
        payout_account_id = CASE
          WHEN ${hasPayoutKey} THEN ${patch.payoutAccountId ?? null}
          ELSE payout_account_id
        END
      WHERE id = ${id}
      RETURNING
        id, title, category, summary, description,
        target_ngn, raised_ngn, status, featured, completed,
        thumbnail, payout_account_id
    `) as DbProjectRow[];
    return rows[0] ? mapRowToProject(rows[0]) : null;
  }

  const db = await readPortalDb();
  const index = db.projects.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const updated: AdminProject = {
    ...db.projects[index],
    ...patch,
  };
  db.projects[index] = updated;
  await writePortalDb(db);
  return updated;
}

export async function deleteProjectById(id: string): Promise<boolean> {
  const sql = await ensureProjectsTable();
  if (sql) {
    const rows = (await sql`
      DELETE FROM projects
      WHERE id = ${id}
      RETURNING id
    `) as Array<{ id: string }>;
    return rows.length > 0;
  }

  const db = await readPortalDb();
  const before = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== id);
  if (db.projects.length === before) return false;
  await writePortalDb(db);
  return true;
}

export async function clearPayoutAccountFromProjects(
  payoutAccountId: string
): Promise<void> {
  const sql = await ensureProjectsTable();
  if (sql) {
    await sql`
      UPDATE projects
      SET payout_account_id = NULL
      WHERE payout_account_id = ${payoutAccountId}
    `;
    return;
  }

  const db = await readPortalDb();
  db.projects = db.projects.map((p) =>
    p.payoutAccountId === payoutAccountId
      ? { ...p, payoutAccountId: undefined }
      : p
  );
  await writePortalDb(db);
}

/**
 * Atomically increments raised_ngn in SQL so concurrent Paystack webhooks
 * never overwrite each other's updates.
 */
export async function creditProjectRaisedAtomic(
  projectTitle: string,
  amountNgn: number
): Promise<void> {
  if (!Number.isFinite(amountNgn) || amountNgn <= 0) return;
  const normalized = projectTitle.trim().toLowerCase();
  if (!normalized) return;

  const sql = await ensureProjectsTable();
  if (sql) {
    await sql`
      UPDATE projects
      SET raised_ngn = raised_ngn + ${amountNgn}
      WHERE LOWER(title) = ${normalized}
    `;
    return;
  }

  const db = await readPortalDb();
  const idx = db.projects.findIndex(
    (p) => p.title.toLowerCase() === normalized
  );
  if (idx !== -1) {
    db.projects[idx] = {
      ...db.projects[idx],
      raisedNgn: db.projects[idx].raisedNgn + amountNgn,
    };
    await writePortalDb(db);
  }
}
