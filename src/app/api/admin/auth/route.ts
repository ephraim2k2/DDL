import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAuthenticatedAdmin,
  revokeSessionToken,
  sanitizeAccount,
  signSessionToken,
  verifyPassword,
} from "@/lib/adminAuth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { readPortalDb } from "@/lib/serverDb";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false });
  }
  return NextResponse.json({
    authenticated: true,
    user: sanitizeAccount(admin),
  });
}

export async function POST(request: Request) {
  const limited = await checkRateLimit(
    `auth:${getClientIp(request)}`,
    8,
    15 * 60 * 1000
  );
  if (limited) return limited;

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password?.trim() ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const accountLimited = await checkRateLimit(
      `auth-acct:${email}`,
      10,
      15 * 60 * 1000
    );
    if (accountLimited) return accountLimited;

    const db = await readPortalDb();
    const account = db.adminAccounts.find(
      (acc) => acc.email.toLowerCase() === email
    );

    const passwordValid =
      account !== undefined && verifyPassword(password, account.passwordHash);

    if (!account || !passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isHttps =
      request.url.startsWith("https://") ||
      request.headers.get("x-forwarded-proto") === "https";

    const sessionToken = await signSessionToken(account.id);
    const response = NextResponse.json({
      authenticated: true,
      user: sanitizeAccount(account),
    });
    response.cookies.set(ADMIN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  await revokeSessionToken(cookieStore.get(ADMIN_COOKIE_NAME)?.value);

  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  return response;
}
