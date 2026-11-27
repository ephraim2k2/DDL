import type { AdminDonation } from "@/components/admin/adminMockData";
import {
  mapPaystackChannel,
  type PaystackTransactionData,
} from "@/lib/paystack";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";
import { isWhatsAppConfigured, sendWhatsAppReceipt } from "@/lib/whatsapp";

export interface FinalizeDonationResult {
  ok: boolean;
  statusCode: number;
  donation?: AdminDonation;
  error?: string;
}

/**
 * Verifies Paystack transaction status, currency, and exact amount against the
 * stored donation record, then marks it Verified and credits any matching
 * project once (idempotent across webhook and redirect callback).
 */
export async function finalizePaystackDonation(
  reference: string,
  tx: PaystackTransactionData
): Promise<FinalizeDonationResult> {
  if (tx.status !== "success") {
    return {
      ok: false,
      statusCode: 402,
      error: `Payment not completed (status: ${tx.status}).`,
    };
  }

  if (tx.currency !== "NGN") {
    return {
      ok: false,
      statusCode: 400,
      error: `Unexpected currency: ${tx.currency}.`,
    };
  }

  const db = await readPortalDb();
  const idx = db.donations.findIndex((d) => d.id === reference);
  if (idx === -1) {
    return {
      ok: false,
      statusCode: 404,
      error: "Donation reference not found.",
    };
  }

  const existing = db.donations[idx];
  const expectedKobo = Math.round(existing.amount * 100);
  if (Number(tx.amount) !== expectedKobo) {
    return {
      ok: false,
      statusCode: 400,
      error: "Paid amount does not match donation record.",
    };
  }

  if (existing.status !== "Verified") {
    const updated: AdminDonation = {
      ...existing,
      channel: mapPaystackChannel(tx.channel),
      status: "Verified",
    };
    db.donations[idx] = updated;

    const projectIdx = db.projects.findIndex(
      (p) => p.title.toLowerCase() === existing.projectTitle.toLowerCase()
    );
    if (projectIdx !== -1) {
      db.projects[projectIdx] = {
        ...db.projects[projectIdx],
        raisedNgn: db.projects[projectIdx].raisedNgn + existing.amount,
      };
    }

    if (updated.donorPhone && isWhatsAppConfigured()) {
      const waResult = await sendWhatsAppReceipt(updated);
      if (waResult.sent) {
        updated.receiptSent = true;
        db.donations[idx] = updated;
      }
    }

    await writePortalDb(db);
    return { ok: true, statusCode: 200, donation: updated };
  }

  return { ok: true, statusCode: 200, donation: existing };
}
