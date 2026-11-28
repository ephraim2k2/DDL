import { promises as fs } from "fs";
import crypto from "node:crypto";
import path from "path";
import { neon } from "@neondatabase/serverless";
import {
  INITIAL_ADMIN_FAQS,
  INITIAL_ADMIN_PROJECTS,
  INITIAL_ADMIN_REGIONS,
  INITIAL_NEWS_ITEMS,
  type AdminDonation,
  type AdminFaq,
  type AdminProject,
  type AdminRegion,
  type NewsItem,
  type PayoutAccount,
} from "@/components/admin/adminMockData";
import { DEFAULT_APPEAL, type AppealSettings } from "@/lib/adminStore";

export interface PortalContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  status: "Unread" | "Replied";
  createdAt: string;
}

export interface PortalSettings {
  address: string;
  phones: string;
  email: string;
  showLocalBank: boolean;
  showIntlBank: boolean;
  enableSocialLinks: boolean;
  superiorGeneral: string;
  devOfficeStaff: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "owner" | "admin";
  createdAt: string;
}

export interface PortalDatabase {
  projects: AdminProject[];
  donations: AdminDonation[];
  inquiries: PortalContactInquiry[];
  regions: AdminRegion[];
  appeal: AppealSettings & { targetNgn: number; raisedNgn: number; pinned: boolean };
  news: NewsItem[];
  prayerText: string;
  faqs: AdminFaq[];
  settings: PortalSettings;
  adminAccounts: AdminAccount[];
  payoutAccounts?: PayoutAccount[];
  categories?: string[];
  paystackPlans?: Record<string, string>;
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "portal-db.json");

function createDefaultOwnerAccount(): AdminAccount {
  const email = (process.env.ADMIN_EMAIL || "ddldevoff@gmail.com")
    .trim()
    .toLowerCase();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const password =
    envPasscode ||
    (process.env.NODE_ENV === "production"
      ? crypto.randomBytes(24).toString("hex")
      : "DDL1969");
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return {
    id: "admin-owner",
    name: "Sr. Mary Diana Eneduanya",
    email,
    passwordHash: `${salt}:${hash}`,
    role: "owner",
    createdAt: "Primary Account",
  };
}

const INITIAL_DB: PortalDatabase = {
  projects: INITIAL_ADMIN_PROJECTS,
  donations: [],
  inquiries: [],
  regions: INITIAL_ADMIN_REGIONS,
  appeal: {
    ...DEFAULT_APPEAL,
    targetNgn: 45000000,
    raisedNgn: 28800000,
    pinned: true,
  },
  news: INITIAL_NEWS_ITEMS,
  prayerText:
    "Lord Jesus Christ, Divine Love Incarnate, bless the Daughters of Divine Love and all who generously partner in our mission of compassion, healing, and liberation.",
  faqs: INITIAL_ADMIN_FAQS,
  settings: {
    address: "P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria",
    phones: "08037717508, 08104629455",
    email: "ddldevoff@gmail.com",
    showLocalBank: false,
    showIntlBank: false,
    enableSocialLinks: false,
    superiorGeneral: "Rev. Mother Mary Anastasia Dike",
    devOfficeStaff: "Sr. Mary Diana Eneduanya (since 2021)",
  },
  adminAccounts: [createDefaultOwnerAccount()],
};

let dbQueue: Promise<unknown> = Promise.resolve();

function enqueueDbOp<T>(fn: () => Promise<T>): Promise<T> {
  const next = dbQueue.then(fn, fn);
  dbQueue = next.catch(() => undefined);
  return next;
}

let neonTableReady = false;

function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}

async function ensureNeonTable() {
  const sql = getNeonSql();
  if (!sql) return null;
  if (!neonTableReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS portal_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    neonTableReady = true;
  }
  return sql;
}

async function readLocalSeedOrInitial(): Promise<PortalDatabase> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as PortalDatabase;
    if (
      !Array.isArray(parsed.adminAccounts) ||
      parsed.adminAccounts.length === 0
    ) {
      parsed.adminAccounts = [createDefaultOwnerAccount()];
    }
    return parsed;
  } catch {
    return INITIAL_DB;
  }
}

export async function readPortalDb(): Promise<PortalDatabase> {
  return enqueueDbOp(async () => {
    const sql = await ensureNeonTable();
    if (sql) {
      const rows = (await sql`
        SELECT data FROM portal_state WHERE id = 'main' LIMIT 1
      `) as Array<{ data: PortalDatabase }>;
      if (rows.length > 0 && rows[0]?.data) {
        const parsed = rows[0].data;
        if (
          !Array.isArray(parsed.adminAccounts) ||
          parsed.adminAccounts.length === 0
        ) {
          parsed.adminAccounts = [createDefaultOwnerAccount()];
          await writeNeonState(parsed);
        }
        return parsed;
      }
      const seed = await readLocalSeedOrInitial();
      await writeNeonState(seed);
      return seed;
    }

    try {
      const raw = await fs.readFile(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as PortalDatabase;
      if (
        !Array.isArray(parsed.adminAccounts) ||
        parsed.adminAccounts.length === 0
      ) {
        parsed.adminAccounts = [createDefaultOwnerAccount()];
        await writeFileAtomic(parsed);
      }
      return parsed;
    } catch {
      await writeFileAtomic(INITIAL_DB);
      return INITIAL_DB;
    }
  });
}

async function writeNeonState(db: PortalDatabase): Promise<void> {
  const sql = await ensureNeonTable();
  if (!sql) return;
  await sql`
    INSERT INTO portal_state (id, data, updated_at)
    VALUES ('main', ${JSON.stringify(db)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE
    SET data = EXCLUDED.data, updated_at = NOW()
  `;
}

async function writeFileAtomic(db: PortalDatabase): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmpFile, DB_FILE);
}

export async function writePortalDb(db: PortalDatabase): Promise<void> {
  return enqueueDbOp(async () => {
    if (getNeonSql()) {
      await writeNeonState(db);
      return;
    }
    await writeFileAtomic(db);
  });
}
