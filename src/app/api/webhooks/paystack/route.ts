import { NextResponse } from "next/server";
import { finalizePaystackDonation } from "@/lib/donationVerification";
import { reportError } from "@/lib/monitoring";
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

  let reference: string | undefined;

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      data?: { reference?: string };
    };

    if (event.event === "charge.success" && event.data?.reference) {
      reference = event.data.reference;
      const tx = await verifyPaystackTransaction(reference);
      const result = await finalizePaystackDonation(reference, tx);

      if (!result.ok) {
        await reportError(
          "paystack-webhook",
          new Error(result.error ?? "Donation could not be finalized."),
          { reference, statusCode: result.statusCode }
        );
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid webhook payload." },
        { status: 400 }
      );
    }

    // Genuine failure (Paystack API or database problem): alert and return
    // 500 so Paystack retries the webhook automatically.
    await reportError("paystack-webhook", error, { reference });
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
