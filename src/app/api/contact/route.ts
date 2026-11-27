import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  readPortalDb,
  writePortalDb,
  type PortalContactInquiry,
} from "@/lib/serverDb";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const db = await readPortalDb();
  return NextResponse.json({ inquiries: db.inquiries });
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
      id: `INQ-${Date.now()}`,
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

    const db = await readPortalDb();
    db.inquiries = [inquiry, ...db.inquiries];
    await writePortalDb(db);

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

    const db = await readPortalDb();
    const idx = db.inquiries.findIndex((i) => i.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Inquiry not found." },
        { status: 404 }
      );
    }

    db.inquiries[idx].status = body.status;
    await writePortalDb(db);
    return NextResponse.json({ inquiry: db.inquiries[idx] });
  } catch {
    return NextResponse.json(
      { error: "Invalid update payload." },
      { status: 400 }
    );
  }
}
