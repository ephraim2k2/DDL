import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { recordAuditLog } from "@/lib/auditLog";
import {
  insertDonation,
  queryDonations,
  updateDonationById,
} from "@/lib/donationsDb";
import { reportError } from "@/lib/monitoring";
import { findProjectByTitle } from "@/lib/projectsDb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";
import type { AdminDonation } from "@/components/admin/adminMockData";
import {
  createPaystackPlan,
  initializePaystackTransaction,
  isPaystackConfigured,
} from "@/lib/paystack";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const hasPagination =
    searchParams.has("page") ||
    searchParams.has("limit") ||
    searchParams.has("status") ||
    searchParams.has("search");

  const page = Number(searchParams.get("page") || 1);
  const limit = hasPagination
    ? Number(searchParams.get("limit") || 10)
    : 5000;
  const status = searchParams.get("status") || "ALL";
  const search = searchParams.get("search") || "";

  const result = await queryDonations({ page, limit, status, search });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const limited = await checkRateLimit(
    `donate:${getClientIp(request)}`,
    100,
    10 * 60 * 1000
  );
  if (limited) return limited;

  try {
    const body = (await request.json()) as {
      donorName?: string;
      donorEmail?: string;
      donorPhone?: string;
      projectTitle?: string;
      frequency?: "once" | "monthly";
      dedication?: string;
      amount?: number;
    };

    const donorName = body.donorName?.trim() || "";
    const donorEmail = body.donorEmail?.trim().toLowerCase() || "";
    const donorPhone = body.donorPhone
      ? body.donorPhone.replace(/[^\d+\s()-]/g, "").trim().slice(0, 30)
      : "";
    const phoneDigits = donorPhone.replace(/\D/g, "");
    const amount = Number(body.amount);

    if (
      !donorName ||
      donorName.length > 120 ||
      !donorEmail ||
      donorEmail.length > 180 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donorEmail) ||
      phoneDigits.length < 10 ||
      !Number.isFinite(amount) ||
      amount < 100 ||
      amount > 100_000_000
    ) {
      return NextResponse.json(
        {
          error:
            "Valid phone number, donor name, email address, and NGN amount (₦100 – ₦100,000,000) are required.",
        },
        { status: 400 }
      );
    }

    if (!isPaystackConfigured()) {
      return NextResponse.json(
        {
          code: "PAYSTACK_NOT_CONFIGURED",
          error:
            "Online payment service is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    const refId = `DDL-NGN-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    const projectTitle =
      body.projectTitle?.trim() || "General Apostolic & Emergency Relief Fund";

    const [db, matchedProject] = await Promise.all([
      readPortalDb(),
      findProjectByTitle(projectTitle),
    ]);
    const payoutAccounts = db.payoutAccounts ?? [];
    const targetPayoutAccount =
      (matchedProject?.payoutAccountId
        ? payoutAccounts.find((a) => a.id === matchedProject.payoutAccountId)
        : undefined) || payoutAccounts.find((a) => a.isDefault);

    const isMonthly = body.frequency === "monthly";
    let planCode: string | undefined;
    if (isMonthly) {
      const planKey = String(Math.round(amount));
      const existingPlan = db.paystackPlans?.[planKey];
      if (existingPlan) {
        planCode = existingPlan;
      } else {
        const createdPlan = await createPaystackPlan({
          name: `DDL Monthly Partner - ₦${Math.round(amount).toLocaleString()}`,
          amountNgn: amount,
          interval: "monthly",
        });
        planCode = createdPlan.planCode;
        db.paystackPlans = {
          ...(db.paystackPlans ?? {}),
          [planKey]: planCode,
        };
        await writePortalDb(db);
      }
    }

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "http://localhost:3005";
    const callbackUrl = `${origin.replace(/\/$/, "")}/?payment_ref=${encodeURIComponent(refId)}#donate`;

    const paystack = await initializePaystackTransaction({
      email: donorEmail,
      amountNgn: amount,
      reference: refId,
      callbackUrl,
      subaccount: targetPayoutAccount?.subaccountCode || undefined,
      plan: planCode,
      metadata: {
        donorName,
        donorPhone: donorPhone || undefined,
        projectTitle,
        frequency: isMonthly ? "monthly" : "once",
        dedication: body.dedication?.trim() || undefined,
        payoutAccountLabel: targetPayoutAccount?.label || undefined,
      },
    });

    const record: AdminDonation = {
      id: refId,
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      donorName,
      donorEmail,
      ...(donorPhone ? { donorPhone } : {}),
      projectTitle,
      channel: "Paystack Card",
      currency: "NGN",
      amount,
      status: "Pending Verification",
      receiptSent: false,
      ...(targetPayoutAccount
        ? {
            payoutAccountId: targetPayoutAccount.id,
            payoutAccountLabel: `${targetPayoutAccount.label} (${targetPayoutAccount.bankName} · ${targetPayoutAccount.accountNumber.slice(-4)})`,
          }
        : {}),
    };

    await insertDonation(record);

    return NextResponse.json(
      {
        donation: record,
        authorizationUrl: paystack.authorizationUrl,
        reference: paystack.reference,
      },
      { status: 201 }
    );
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      await reportError("donation-init", error);
    }
    return NextResponse.json(
      { error: "Unable to initialize donation. Please try again." },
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
      status?: "Verified" | "Pending Verification";
      receiptSent?: boolean;
    };

    if (!body.id) {
      return NextResponse.json(
        { error: "Donation id is required." },
        { status: 400 }
      );
    }

    const updated = await updateDonationById(body.id, {
      status: body.status,
      receiptSent: body.receiptSent,
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Donation not found." },
        { status: 404 }
      );
    }

    await recordAuditLog({
      admin: auth.admin,
      action: "donation.update",
      targetType: "donation",
      targetId: updated.id,
      summary: `Updated donation ${updated.id} (${updated.status}, receiptSent=${updated.receiptSent})`,
    });
    return NextResponse.json({ donation: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid update payload." },
      { status: 400 }
    );
  }
}
