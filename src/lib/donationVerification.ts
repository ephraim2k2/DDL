import type { AdminDonation } from "@/components/admin/adminMockData";
import {
  findDonationById,
  findLatestDonationByEmail,
  insertDonation,
  markDonationVerifiedAtomic,
  updateDonationById,
} from "@/lib/donationsDb";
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

async function creditMatchingProject(projectTitle: string, amountNgn: number) {
  const db = await readPortalDb();
  const projectIdx = db.projects.findIndex(
    (p) => p.title.toLowerCase() === projectTitle.toLowerCase()
  );
  if (projectIdx !== -1) {
    db.projects[projectIdx] = {
      ...db.projects[projectIdx],
      raisedNgn: db.projects[projectIdx].raisedNgn + amountNgn,
    };
    await writePortalDb(db);
  }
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

  const existing = await findDonationById(reference);
  if (!existing) {
    // Handle automatic Paystack recurring monthly renewal webhooks
    const hasPlan = Boolean(
      typeof tx.plan === "string" ? tx.plan : tx.plan?.plan_code
    );
    if (!hasPlan) {
      return {
        ok: false,
        statusCode: 404,
        error: "Donation reference not found.",
      };
    }

    const amountNgn = Math.round(Number(tx.amount) / 100);
    if (!Number.isFinite(amountNgn) || amountNgn <= 0) {
      return {
        ok: false,
        statusCode: 400,
        error: "Invalid recurring payment amount.",
      };
    }

    const customerEmail = tx.customer?.email?.trim().toLowerCase() || "";
    const prior = customerEmail
      ? await findLatestDonationByEmail(customerEmail)
      : null;
    const metaName =
      typeof tx.metadata?.donorName === "string"
        ? tx.metadata.donorName.trim()
        : "";
    const metaProject =
      typeof tx.metadata?.projectTitle === "string"
        ? tx.metadata.projectTitle.trim()
        : "";
    const metaPhone =
      typeof tx.metadata?.donorPhone === "string"
        ? tx.metadata.donorPhone.trim()
        : "";

    const renewal: AdminDonation = {
      id: reference,
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      donorName: metaName || prior?.donorName || customerEmail || "Monthly Partner",
      donorEmail: customerEmail || prior?.donorEmail || "",
      ...(metaPhone || prior?.donorPhone
        ? { donorPhone: metaPhone || prior?.donorPhone }
        : {}),
      projectTitle:
        metaProject ||
        prior?.projectTitle ||
        "General Apostolic & Emergency Relief Fund",
      channel: mapPaystackChannel(tx.channel),
      currency: "NGN",
      amount: amountNgn,
      status: "Verified",
      receiptSent: false,
      ...(prior?.payoutAccountId
        ? {
            payoutAccountId: prior.payoutAccountId,
            payoutAccountLabel: prior.payoutAccountLabel,
          }
        : {}),
    };

    if (renewal.donorPhone && isWhatsAppConfigured()) {
      const waResult = await sendWhatsAppReceipt(renewal);
      if (waResult.sent) {
        renewal.receiptSent = true;
      }
    }

    await insertDonation(renewal);
    await creditMatchingProject(renewal.projectTitle, renewal.amount);
    return { ok: true, statusCode: 200, donation: renewal };
  }

  const expectedKobo = Math.round(existing.amount * 100);
  if (Number(tx.amount) !== expectedKobo) {
    return {
      ok: false,
      statusCode: 400,
      error: "Paid amount does not match donation record.",
    };
  }

  if (existing.status !== "Verified") {
    const updated = await markDonationVerifiedAtomic(
      reference,
      mapPaystackChannel(tx.channel)
    );
    if (!updated) {
      // Another concurrent webhook already verified this reference
      const latest = await findDonationById(reference);
      return { ok: true, statusCode: 200, donation: latest ?? existing };
    }

    await creditMatchingProject(existing.projectTitle, existing.amount);

    if (updated.donorPhone && isWhatsAppConfigured()) {
      const waResult = await sendWhatsAppReceipt(updated);
      if (waResult.sent) {
        updated.receiptSent = true;
        await updateDonationById(reference, { receiptSent: true });
      }
    }

    return { ok: true, statusCode: 200, donation: updated };
  }

  return { ok: true, statusCode: 200, donation: existing };
}
