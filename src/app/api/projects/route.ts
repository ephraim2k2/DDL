import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import {
  deleteProjectById,
  insertProject,
  listProjects,
  updateProjectById,
} from "@/lib/projectsDb";
import type { AdminProject } from "@/components/admin/adminMockData";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const publishedOnly = searchParams.get("publishedOnly") === "true";

  if (!publishedOnly) {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;
  }

  const projects = await listProjects(publishedOnly);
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

    await insertProject(created);
    await recordAuditLog({
      admin: auth.admin,
      action: "project.create",
      targetType: "project",
      targetId: created.id,
      summary: `Created project "${created.title}" (${created.status})`,
    });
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

    const updated = await updateProjectById(body.id, {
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
    });

    if (!updated) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    await recordAuditLog({
      admin: auth.admin,
      action: "project.update",
      targetType: "project",
      targetId: updated.id,
      summary: `Updated project "${updated.title}"`,
    });
    return NextResponse.json({ project: updated });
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

    const deleted = await deleteProjectById(id);
    if (!deleted) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    await recordAuditLog({
      admin: auth.admin,
      action: "project.delete",
      targetType: "project",
      targetId: id,
      summary: `Deleted project ${id}`,
    });
    return NextResponse.json({ deleted: id });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete project." },
      { status: 400 }
    );
  }
}
