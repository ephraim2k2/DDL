import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";

export async function GET() {
  const db = await readPortalDb();
  return NextResponse.json({ appeal: db.appeal });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as {
      eyebrow?: string;
      title?: string;
      description?: string;
      locationNote?: string;
      targetNgn?: number;
      raisedNgn?: number;
      pinned?: boolean;
    };

    const db = await readPortalDb();
    db.appeal = {
      ...db.appeal,
      ...(typeof body.eyebrow === "string" && { eyebrow: body.eyebrow }),
      ...(typeof body.title === "string" && { title: body.title }),
      ...(typeof body.description === "string" && {
        description: body.description,
      }),
      ...(typeof body.locationNote === "string" && {
        locationNote: body.locationNote,
      }),
      ...(typeof body.targetNgn === "number" && { targetNgn: body.targetNgn }),
      ...(typeof body.raisedNgn === "number" && { raisedNgn: body.raisedNgn }),
      ...(typeof body.pinned === "boolean" && { pinned: body.pinned }),
    };

    await writePortalDb(db);
    await recordAuditLog({
      admin: auth.admin,
      action: "appeal.update",
      targetType: "appeal",
      targetId: "main",
      summary: `Updated urgent appeal "${db.appeal.title}"`,
    });
    return NextResponse.json({ appeal: db.appeal });
  } catch {
    return NextResponse.json(
      { error: "Invalid appeal update payload." },
      { status: 400 }
    );
  }
}
