import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";
import type { AdminProject } from "@/components/admin/adminMockData";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const publishedOnly = searchParams.get("publishedOnly") === "true";

  if (!publishedOnly) {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
  }

  const db = await readPortalDb();
  const projects = publishedOnly
    ? db.projects.filter((p) => p.status === "Published")
    : db.projects;

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as Partial<AdminProject>;
    if (!body.title?.trim() || !body.category) {
      return NextResponse.json(
        { error: "Project title and category are required." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const created: AdminProject = {
      id: `adm-proj-${Date.now()}`,
      title: body.title.trim(),
      category: body.category,
      summary: body.summary?.trim() || "New apostolic ministry project.",
      description: body.description?.trim() || body.summary?.trim() || "",
      targetNgn: Number(body.targetNgn) || 0,
      raisedNgn: Number(body.raisedNgn) || 0,
      status: body.status === "Draft" ? "Draft" : "Published",
      featured: Boolean(body.featured),
      completed: Boolean(body.completed),
      thumbnail: body.thumbnail || "/images/ddl-water-outreach.jpg",
      ...(typeof body.payoutAccountId === "string" && body.payoutAccountId.trim()
        ? { payoutAccountId: body.payoutAccountId.trim() }
        : {}),
    };

    db.projects = [created, ...db.projects];
    await writePortalDb(db);

    return NextResponse.json({ project: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as Partial<AdminProject> & {
      id?: string;
    };
    if (!body.id) {
      return NextResponse.json(
        { error: "Project id is required." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const index = db.projects.findIndex((p) => p.id === body.id);
    if (index === -1) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const existing = db.projects[index];
    db.projects[index] = {
      ...existing,
      ...(typeof body.title === "string" && body.title.trim()
        ? { title: body.title.trim().slice(0, 160) }
        : {}),
      ...(body.category ? { category: body.category } : {}),
      ...(typeof body.summary === "string"
        ? { summary: body.summary.trim().slice(0, 500) }
        : {}),
      ...(typeof body.description === "string"
        ? { description: body.description.trim().slice(0, 4000) }
        : {}),
      ...(typeof body.targetNgn === "number" && Number.isFinite(body.targetNgn)
        ? { targetNgn: Math.max(0, body.targetNgn) }
        : {}),
      ...(typeof body.raisedNgn === "number" && Number.isFinite(body.raisedNgn)
        ? { raisedNgn: Math.max(0, body.raisedNgn) }
        : {}),
      ...(body.status === "Draft" || body.status === "Published"
        ? { status: body.status }
        : {}),
      ...(typeof body.featured === "boolean"
        ? { featured: body.featured }
        : {}),
      ...(typeof body.completed === "boolean"
        ? { completed: body.completed }
        : {}),
      ...(typeof body.thumbnail === "string" && body.thumbnail.trim()
        ? { thumbnail: body.thumbnail.trim() }
        : {}),
      ...(typeof body.payoutAccountId === "string"
        ? { payoutAccountId: body.payoutAccountId.trim() || undefined }
        : {}),
    };
    await writePortalDb(db);

    return NextResponse.json({ project: db.projects[index] });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "Project id query parameter is required." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const before = db.projects.length;
    db.projects = db.projects.filter((p) => p.id !== id);
    if (db.projects.length === before) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    await writePortalDb(db);
    return NextResponse.json({ deleted: id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete project." },
      { status: 400 }
    );
  }
}
