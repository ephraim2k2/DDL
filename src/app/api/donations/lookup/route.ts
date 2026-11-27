import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { readPortalDb } from "@/lib/serverDb";

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length >= 13) {
    return digits.slice(3);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

export async function GET(request: Request) {
  const limited = checkRateLimit(
    `donor-lookup:${getClientIp(request)}`,
    25,
    15 * 60 * 1000
  );
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const rawPhone = searchParams.get("phone")?.trim() ?? "";
  const targetDigits = normalizePhoneDigits(rawPhone);

  if (targetDigits.length < 10) {
    return NextResponse.json({ found: false });
  }

  try {
    const db = await readPortalDb();
    const match = db.donations.find((d) => {
      if (d.status !== "Verified" || !d.donorPhone) return false;
      const dDigits = normalizePhoneDigits(d.donorPhone);
      return dDigits.length >= 10 && dDigits === targetDigits;
    });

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
