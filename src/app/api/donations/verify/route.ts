import { NextResponse } from "next/server";
import { finalizePaystackDonation } from "@/lib/donationVerification";
import { isPaystackConfigured, verifyPaystackTransaction } from "@/lib/paystack";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export async function GET(request: Request) {
  const limited = await checkRateLimit(
    `verify:${getClientIp(request)}`,
    15,
    10 * 60 * 1000
  );
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference")?.trim();

  if (!reference) {
    return NextResponse.json(
      { verified: false, error: "Transaction reference is required." },
      { status: 400 }
    );
  }

  if (!isPaystackConfigured()) {
    return NextResponse.json(
      { verified: false, error: "Payment verification is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const tx = await verifyPaystackTransaction(reference);
    const result = await finalizePaystackDonation(reference, tx);
    if (!result.ok || !result.donation) {
      return NextResponse.json(
        { verified: false, error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json({
      verified: true,
      donation: {
        ...result.donation,
        donorEmail: maskEmail(result.donation.donorEmail),
      },
    });
  } catch {
    return NextResponse.json(
      {
        verified: false,
        error:
          "Unable to verify payment right now. Please contact support if you were debited.",
      },
      { status: 502 }
    );
  }
}
