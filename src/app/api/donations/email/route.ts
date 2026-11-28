import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import { findDonationById, updateDonationById } from "@/lib/donationsDb";
import {
  buildReceiptEmailContent,
  isEmailConfigured,
  sendDonationReceiptEmail,
} from "@/lib/email";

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

    const donation = await findDonationById(id);
    if (!donation) {
      return NextResponse.json(
        { error: "Donation not found." },
        { status: 404 }
      );
    }

    if (!donation.donorEmail?.trim()) {
      return NextResponse.json(
        { error: "This donation does not have a valid email address." },
        { status: 400 }
      );
    }

    if (!isEmailConfigured()) {
      const { subject, text } = buildReceiptEmailContent(donation);
      const mailtoUrl = `mailto:${encodeURIComponent(
        donation.donorEmail
      )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      return NextResponse.json({
        sent: false,
        mode: "mailto",
        mailtoUrl,
      });
    }

    const result = await sendDonationReceiptEmail(donation);
    if (!result.sent) {
      return NextResponse.json(
        { error: result.error || "Unable to send email receipt right now." },
        { status: 502 }
      );
    }

    const updated =
      (await updateDonationById(id, { receiptSent: true })) ?? {
        ...donation,
        receiptSent: true,
      };

    await recordAuditLog({
      admin: auth.admin,
      action: "donation.email_receipt",
      targetType: "donation",
      targetId: id,
      summary: `Emailed receipt for ${id} to ${donation.donorEmail}`,
    });

    return NextResponse.json({
      sent: true,
      mode: "resend",
      donation: updated,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
