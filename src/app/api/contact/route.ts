import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import {
  insertInquiry,
  listInquiries,
  updateInquiryStatus,
} from "@/lib/inquiriesDb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import type { PortalContactInquiry } from "@/lib/serverDb";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const inquiries = await listInquiries();
  return NextResponse.json({ inquiries });
}

export async function POST(request: Request) {
  const limited = await checkRateLimit(
    `contact:${getClientIp(request)}`,
    5,
    10 * 60 * 1000
  );
  if (limited) return limited;

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      topic?: string;
      message?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim() ?? "";
    const phone = body.phone?.trim();
    const topic = body.topic?.trim() || "General Inquiry";
    const message = body.message?.trim() ?? "";

    if (
      !name ||
      !email ||
      !message ||
      name.length > 120 ||
      email.length > 180 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (phone && phone.length > 40) ||
      topic.length > 120 ||
      message.length > 3000
    ) {
      return NextResponse.json(
        { error: "Valid name, email, and message (max 3000 chars) are required." },
        { status: 400 }
      );
    }

    const inquiry: PortalContactInquiry = {
      id: `INQ-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
      name,
      email,
      phone: phone || undefined,
      topic,
      message,
      status: "Unread",
      createdAt: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    await insertInquiry(inquiry);
    return NextResponse.json({ inquiry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid contact payload." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as {
      id?: string;
      status?: "Unread" | "Replied";
    };

    if (!body.id || !body.status) {
      return NextResponse.json(
        { error: "Inquiry id and status are required." },
        { status: 400 }
      );
    }

    const inquiry = await updateInquiryStatus(body.id, body.status);
    if (!inquiry) {
      return NextResponse.json(
        { error: "Inquiry not found." },
        { status: 404 }
      );
    }

    await recordAuditLog({
      admin: auth.admin,
      action: "inquiry.update",
      targetType: "inquiry",
      targetId: inquiry.id,
      summary: `Marked inquiry ${inquiry.id} as ${inquiry.status}`,
    });
    return NextResponse.json({ inquiry });
  } catch {
    return NextResponse.json(
      { error: "Invalid update payload." },
      { status: 400 }
    );
  }
}
