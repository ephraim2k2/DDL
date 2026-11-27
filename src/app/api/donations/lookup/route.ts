import { NextResponse } from "next/server";
import {
  findVerifiedDonationByPhone,
  normalizePhoneDigits,
} from "@/lib/donationsDb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET(request: Request) {
  const limited = await checkRateLimit(
    `donor-lookup:${getClientIp(request)}`,
    25,
    15 * 60 * 1000
  );
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const rawPhone = searchParams.get("phone")?.trim() ?? "";
  if (normalizePhoneDigits(rawPhone).length < 10) {
    return NextResponse.json({ found: false });
  }

  try {
    const match = await findVerifiedDonationByPhone(rawPhone);
    if (!match) {
      return NextResponse.json({ found: false });
    }

    return NextResponse.json({
      found: true,
      donorName: match.donorName,
      donorEmail: match.donorEmail,
    });
  } catch {
    return NextResponse.json({ found: false });
  }
}
