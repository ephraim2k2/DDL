import { NextResponse } from "next/server";
import { PROJECT_CATEGORIES } from "@/data/ddlData";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import { getRecentVerifiedDonations } from "@/lib/donationsDb";
import { readPortalDb, writePortalDb, type PortalDatabase } from "@/lib/serverDb";

const DEFAULT_CATEGORIES = PROJECT_CATEGORIES.filter((c) => c !== "All");

function maskDonorNumber(rawPhone: string | undefined, fallbackId: string): string {
  if (rawPhone) {
    const compact = rawPhone.replace(/[^\d+]/g, "");
    if (compact.length >= 7) {
      const prefixLen = compact.startsWith("+") ? 5 : 4;
      const prefix = compact.slice(0, prefixLen);
      const suffix = compact.slice(-2);
      return `${prefix}*****${suffix}`;
    }
  }
  const tail = fallbackId.replace(/[^A-Za-z0-9]/g, "").slice(-2) || "00";
  return `Donor *****${tail}`;
}

export async function GET() {
  const [db, verifiedList] = await Promise.all([
    readPortalDb(),
    getRecentVerifiedDonations(10),
  ]);
  const recentDonations = verifiedList.map((d) => ({
    id: d.id,
    donorName: maskDonorNumber(d.donorPhone, d.id),
    amount: d.amount,
    currency: d.currency,
    projectTitle: d.projectTitle,
  }));

  const categories =
    Array.isArray(db.categories) && db.categories.length > 0
      ? db.categories
      : DEFAULT_CATEGORIES;

  return NextResponse.json({
    appeal: db.appeal,
    regions: db.regions,
    news: db.news,
    prayerText: db.prayerText,
    faqs: db.faqs,
    settings: db.settings,
    categories,
    recentDonations,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as Partial<
      Pick<
        PortalDatabase,
        | "appeal"
        | "regions"
        | "news"
        | "prayerText"
        | "faqs"
        | "settings"
        | "categories"
      >
    >;

    const db = await readPortalDb();
    if (body.appeal) db.appeal = { ...db.appeal, ...body.appeal };
    if (body.regions) db.regions = body.regions;
    if (body.news) db.news = body.news;
    if (typeof body.prayerText === "string") db.prayerText = body.prayerText;
    if (body.faqs) db.faqs = body.faqs;
    if (body.settings) db.settings = { ...db.settings, ...body.settings };
    if (Array.isArray(body.categories)) {
      const cleaned = Array.from(
        new Set(
          body.categories
            .map((c) => (typeof c === "string" ? c.trim().slice(0, 80) : ""))
            .filter((c) => Boolean(c) && c.toLowerCase() !== "all")
        )
      );
      if (cleaned.length > 0) db.categories = cleaned;
    }

    await writePortalDb(db);
    await recordAuditLog({
      admin: auth.admin,
      action: "portal.update",
      targetType: "portal",
      targetId: "main",
      summary: `Updated portal fields: ${Object.keys(body).join(", ")}`,
    });
    return NextResponse.json({
      appeal: db.appeal,
      regions: db.regions,
      news: db.news,
      prayerText: db.prayerText,
      faqs: db.faqs,
      settings: db.settings,
      categories: db.categories ?? DEFAULT_CATEGORIES,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid portal update payload." },
      { status: 400 }
    );
  }
}
