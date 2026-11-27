import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { finalizePaystackDonation } from "@/lib/donationVerification";
import { isPaystackConfigured, verifyPaystackTransaction } from "@/lib/paystack";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  if (!isPaystackConfigured()) {
    return NextResponse.json(
      { verified: false, error: "Payment verification service is unavailable." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { reference?: string };
    const reference = body.reference?.trim();
    if (!reference) {
      return NextResponse.json(
        { verified: false, error: "Transaction reference is required." },
        { status: 400 }
      );
    }

    const tx = await verifyPaystackTransaction(reference);
    if (tx.status !== "success") {
      return NextResponse.json({
        verified: false,
        paystackStatus: tx.status,
        error: `Paystack status is "${tx.status}". Payment has not settled.`,
      });
    }

    const result = await finalizePaystackDonation(reference, tx);
    if (!result.ok || !result.donation) {
      return NextResponse.json(
        {
          verified: false,
          paystackStatus: tx.status,
          error: result.error || "Unable to finalize donation.",
        },
        { status: result.statusCode }
      );
    }

    return NextResponse.json({
      verified: true,
      paystackStatus: tx.status,
      donation: result.donation,
    });
  } catch {
    return NextResponse.json(
      { verified: false, error: "Unable to verify payment status right now." },
      { status: 502 }
    );
  }
}
