import { NextResponse } from "next/server";
import { finalizePaystackDonation } from "@/lib/donationVerification";
import {
  verifyPaystackSignature,
  verifyPaystackTransaction,
} from "@/lib/paystack";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      data?: { reference?: string };
    };

    if (event.event === "charge.success" && event.data?.reference) {
      const tx = await verifyPaystackTransaction(event.data.reference);
      await finalizePaystackDonation(event.data.reference, tx);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook payload." },
      { status: 400 }
    );
  }
}
