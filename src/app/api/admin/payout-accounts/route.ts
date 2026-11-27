import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { readPortalDb, writePortalDb } from "@/lib/serverDb";
import type { PayoutAccount } from "@/components/admin/adminMockData";
import {
  createPaystackSubaccount,
  isPaystackConfigured,
  listPaystackBanks,
  resolvePaystackBankAccount,
} from "@/lib/paystack";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);

  if (searchParams.get("banks") === "1") {
    if (!isPaystackConfigured()) {
      return NextResponse.json({ banks: [], paystackConfigured: false });
    }
    try {
      const banks = await listPaystackBanks();
      return NextResponse.json({ banks, paystackConfigured: true });
    } catch {
      return NextResponse.json(
        {
          banks: [],
          paystackConfigured: true,
          error: "Unable to load banks right now.",
        },
        { status: 502 }
      );
    }
  }

  if (searchParams.get("resolve") === "1") {
    const accountNumber = searchParams.get("accountNumber")?.trim() || "";
    const bankCode = searchParams.get("bankCode")?.trim() || "";
    if (!/^\d{10}$/.test(accountNumber) || !bankCode) {
      return NextResponse.json(
        { error: "A 10-digit account number and bank are required." },
        { status: 400 }
      );
    }
    if (!isPaystackConfigured()) {
      return NextResponse.json(
        { error: "Account verification service is unavailable right now." },
        { status: 503 }
      );
    }
    try {
      const resolved = await resolvePaystackBankAccount({
        accountNumber,
        bankCode,
      });
      return NextResponse.json(resolved);
    } catch {
      return NextResponse.json(
        { error: "Could not verify account number." },
        { status: 400 }
      );
    }
  }

  const db = await readPortalDb();
  return NextResponse.json({
    payoutAccounts: db.payoutAccounts ?? [],
    paystackConfigured: isPaystackConfigured(),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json()) as {
      label?: string;
      bankName?: string;
      bankCode?: string;
      accountNumber?: string;
      accountName?: string;
      subaccountCode?: string;
      isDefault?: boolean;
    };

    const label = body.label?.trim() || "";
    const bankName = body.bankName?.trim() || "";
    const bankCode = body.bankCode?.trim() || "";
    const accountNumber = body.accountNumber?.trim() || "";
    let accountName = body.accountName?.trim() || "";
    let subaccountCode = body.subaccountCode?.trim() || "";

    if (!label || !bankName || !/^\d{10}$/.test(accountNumber)) {
      return NextResponse.json(
        {
          error:
            "Account label, bank name, and a 10-digit NUBAN account number are required.",
        },
        { status: 400 }
      );
    }

    if (!subaccountCode) {
      if (!isPaystackConfigured()) {
        return NextResponse.json(
          {
            error:
              "Enter an existing Paystack Subaccount Code (ACCT_...) or configure payment credentials first.",
          },
          { status: 400 }
        );
      }
      if (!bankCode) {
        return NextResponse.json(
          { error: "Select a bank from the Paystack bank list." },
          { status: 400 }
        );
      }

      if (!accountName) {
        try {
          const resolved = await resolvePaystackBankAccount({
            accountNumber,
            bankCode,
          });
          accountName = resolved.accountName;
        } catch {
          // Continue with label if bank resolve is unavailable in test mode
        }
      }

      const createdSub = await createPaystackSubaccount({
        businessName: label,
        bankCode,
        accountNumber,
      });
      subaccountCode = createdSub.subaccountCode;
    }

    const db = await readPortalDb();
    const existing = db.payoutAccounts ?? [];
    const makeDefault = Boolean(body.isDefault) || existing.length === 0;

    const newAccount: PayoutAccount = {
      id: `payout-${Date.now()}`,
      label: label.slice(0, 120),
      bankName: bankName.slice(0, 120),
      bankCode,
      accountNumber,
      accountName: accountName || label,
      subaccountCode,
      isDefault: makeDefault,
      createdAt: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };

    const updated = makeDefault
      ? existing.map((a) => ({ ...a, isDefault: false }))
      : existing;

    db.payoutAccounts = [newAccount, ...updated];
    await writePortalDb(db);

    return NextResponse.json(
      { payoutAccount: newAccount, payoutAccounts: db.payoutAccounts },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create payout account. Please check your details and try again." },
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
      isDefault?: boolean;
      label?: string;
    };

    if (!body.id) {
      return NextResponse.json(
        { error: "Payout account id is required." },
        { status: 400 }
      );
    }

    const db = await readPortalDb();
    const list = db.payoutAccounts ?? [];
    const idx = list.findIndex((a) => a.id === body.id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Payout account not found." },
        { status: 404 }
      );
    }

    db.payoutAccounts = list.map((acc) => {
      if (acc.id === body.id) {
        return {
          ...acc,
          ...(typeof body.label === "string" && body.label.trim()
            ? { label: body.label.trim().slice(0, 120) }
            : {}),
          ...(body.isDefault ? { isDefault: true } : {}),
        };
      }
      return body.isDefault ? { ...acc, isDefault: false } : acc;
    });

    await writePortalDb(db);
    return NextResponse.json({ payoutAccounts: db.payoutAccounts });
  } catch {
    return NextResponse.json(
      { error: "Invalid update payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Payout account id is required." },
      { status: 400 }
    );
  }

  const db = await readPortalDb();
  const existing = db.payoutAccounts ?? [];
  const filtered = existing.filter((a) => a.id !== id);
  if (filtered.length === existing.length) {
    return NextResponse.json(
      { error: "Payout account not found." },
      { status: 404 }
    );
  }

  // Ensure at least one account remains default if any exist
  if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
    filtered[0] = { ...filtered[0], isDefault: true };
  }

  db.payoutAccounts = filtered;
  db.projects = db.projects.map((p) =>
    p.payoutAccountId === id ? { ...p, payoutAccountId: undefined } : p
  );

  await writePortalDb(db);
  return NextResponse.json({ payoutAccounts: db.payoutAccounts });
}
