import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";
import {
  formatReceiptText,
  isWhatsAppConfigured,
  normalizeWhatsAppPhone,
  sendWhatsAppReceipt,
} from "@/lib/whatsapp";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as { id?: string };
    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Donation id is required." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const idx = db.donations.findIndex((d) => d.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Donation not found." },
        { status: 404 }
      );
    }

    const donation = db.donations[idx];
    const phone = normalizeWhatsAppPhone(donation.donorPhone);
    if (!phone) {
      return NextResponse.json(
        { error: "This donation does not have a valid WhatsApp phone number." },
        { status: 400 }
      );
    }

    if (!isWhatsAppConfigured()) {
      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
        formatReceiptText(donation)
      )}`;
      return NextResponse.json({
        sent: false,
        mode: "link",
        whatsappUrl,
      });
    }

    const result = await sendWhatsAppReceipt(donation);
    if (!result.sent) {
      return NextResponse.json(
        { error: "Unable to send WhatsApp receipt right now." },
        { status: 502 }
      );
    }

    db.donations[idx] = { ...donation, receiptSent: true };
    await writePortalDb(db);

    return NextResponse.json({
      sent: true,
      mode: "api",
      donation: db.donations[idx],
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
