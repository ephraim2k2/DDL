import crypto from "node:crypto";
import type { AdminDonation } from "@/components/admin/adminMockData";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export interface PaystackTransactionData {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string;
  plan?: string | { plan_code?: string; name?: string };
  customer?: {
    email?: string;
    first_name?: string;
    last_name?: string;
  };
  metadata?: Record<string, unknown>;
}

/**
 * Returns the configured Paystack secret key if it is a real test/live key
 * (not empty and not the placeholder value).
 */
export function getPaystackSecretKey(): string | null {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (
    !key ||
    key.includes("replace_with_your") ||
    (!key.startsWith("sk_test_") && !key.startsWith("sk_live_"))
  ) {
    return null;
  }
  return key;
}

export function isPaystackConfigured(): boolean {
  return getPaystackSecretKey() !== null;
}

/**
 * Initializes a Paystack checkout transaction for an NGN donation.
 * Converts NGN to kobo as required by Paystack's API.
 */
export async function initializePaystackTransaction(params: {
  email: string;
  amountNgn: number;
  reference: string;
  callbackUrl: string;
  subaccount?: string;
  plan?: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const amountKobo = Math.round(params.amountNgn * 100);
  const bodyPayload: Record<string, unknown> = {
    email: params.email,
    amount: amountKobo,
    currency: "NGN",
    reference: params.reference,
    callback_url: params.callbackUrl,
    channels: ["card", "bank_transfer", "ussd", "qr", "mobile_money"],
    metadata: params.metadata ?? {},
  };

  if (params.subaccount) {
    bodyPayload.subaccount = params.subaccount;
    bodyPayload.bearer = "account";
  }

  if (params.plan) {
    bodyPayload.plan = params.plan;
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyPayload),
  });

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: {
      authorization_url?: string;
      access_code?: string;
      reference?: string;
    };
  };

  if (!response.ok || !payload.status || !payload.data?.authorization_url) {
    throw new Error(
      payload.message || "Unable to initialize Paystack transaction."
    );
  }

  return {
    authorizationUrl: payload.data.authorization_url,
    accessCode: payload.data.access_code ?? "",
    reference: payload.data.reference ?? params.reference,
  };
}

/**
 * Verifies a transaction directly with Paystack's /transaction/verify endpoint.
 */
export async function verifyPaystackTransaction(
  reference: string
): Promise<PaystackTransactionData> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const response = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    }
  );

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: PaystackTransactionData;
  };

  if (!response.ok || !payload.status || !payload.data) {
    throw new Error(
      payload.message || "Unable to verify Paystack transaction."
    );
  }

  return payload.data;
}

/**
 * Validates the x-paystack-signature HMAC-SHA512 header using timing-safe comparison.
 */
export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secretKey = getPaystackSecretKey();
  if (!secretKey || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Maps Paystack's channel string to the portal's AdminDonation channel label.
 */
export function mapPaystackChannel(
  channel?: string
): AdminDonation["channel"] {
  switch (channel) {
    case "bank":
    case "bank_transfer":
    case "dedicated_nuban":
      return "Paystack Transfer";
    case "ussd":
      return "Paystack USSD";
    default:
      return "Paystack Card";
  }
}

export interface PaystackBank {
  name: string;
  code: string;
}

export async function listPaystackBanks(): Promise<PaystackBank[]> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/bank?country=nigeria`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secretKey}`,
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: Array<{ name?: string; code?: string }>;
  };

  if (!response.ok || !payload.status || !Array.isArray(payload.data)) {
    throw new Error(payload.message || "Unable to fetch Nigerian banks from Paystack.");
  }

  return payload.data
    .filter((b): b is { name: string; code: string } => Boolean(b.name && b.code))
    .map((b) => ({ name: b.name, code: b.code }));
}

export async function resolvePaystackBankAccount(params: {
  accountNumber: string;
  bankCode: string;
}): Promise<{ accountName: string; accountNumber: string }> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const qs = new URLSearchParams({
    account_number: params.accountNumber,
    bank_code: params.bankCode,
  });

  const response = await fetch(`${PAYSTACK_BASE_URL}/bank/resolve?${qs.toString()}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secretKey}`,
    },
    cache: "no-store",
  });

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: { account_name?: string; account_number?: string };
  };

  if (!response.ok || !payload.status || !payload.data?.account_name) {
    throw new Error(payload.message || "Unable to verify bank account number.");
  }

  return {
    accountName: payload.data.account_name,
    accountNumber: payload.data.account_number ?? params.accountNumber,
  };
}

export async function createPaystackSubaccount(params: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
}): Promise<{ subaccountCode: string }> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/subaccount`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      business_name: params.businessName,
      settlement_bank: params.bankCode,
      account_number: params.accountNumber,
      percentage_charge: 0,
    }),
  });

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: { subaccount_code?: string };
  };

  if (!response.ok || !payload.status || !payload.data?.subaccount_code) {
    throw new Error(
      payload.message || "Unable to register settlement subaccount with Paystack."
    );
  }

  return {
    subaccountCode: payload.data.subaccount_code,
  };
}

export async function createPaystackPlan(params: {
  name: string;
  amountNgn: number;
  interval?: "monthly";
}): Promise<{ planCode: string }> {
  const secretKey = getPaystackSecretKey();
  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/plan`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: params.name.slice(0, 100),
      amount: Math.round(params.amountNgn * 100),
      interval: params.interval ?? "monthly",
      currency: "NGN",
    }),
  });

  const payload = (await response.json()) as {
    status?: boolean;
    message?: string;
    data?: { plan_code?: string };
  };

  if (!response.ok || !payload.status || !payload.data?.plan_code) {
    throw new Error(payload.message || "Unable to create Paystack monthly plan.");
  }

  return {
    planCode: payload.data.plan_code,
  };
}
