import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { listAuditLogs } from "@/lib/auditLog";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const limit = Number(searchParams.get("limit") || 100);
  const logs = await listAuditLogs(limit);
  return NextResponse.json({ logs });
}
