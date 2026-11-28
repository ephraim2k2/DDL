import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

function isSameOriginApiMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const secFetchSite = request.headers.get("sec-fetch-site");

  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost =
        request.headers.get("x-forwarded-host") || request.headers.get("host");
      if (requestHost && originHost !== requestHost) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * 1. Blocks HTTP access to any dotfile or hidden path segment (e.g. /.env, /.git).
 * 2. Enforces same-origin CSRF protection on mutating /api/* routes
 *    (excluding /api/webhooks/paystack which verifies HMAC-SHA512 signatures).
 * 3. Generates a per-request cryptographic nonce and enforces a strict
 *    Content-Security-Policy on page routes.
 */
export function proxy(request: NextRequest) {
  let pathname = request.nextUrl.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const segments = pathname.split("/");
  const hasDotSegment = segments.some((seg) => seg.startsWith(".") && seg.length > 0);

  if (hasDotSegment || /(?:^|\/)\.env(?:\.|$)/i.test(pathname)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  if (pathname.startsWith("/api/")) {
    if (
      MUTATING_METHODS.has(request.method) &&
      pathname !== "/api/webhooks/paystack" &&
      !isSameOriginApiMutation(request)
    ) {
      return NextResponse.json(
        { error: "Cross-origin API mutation blocked." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const cspHeader = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
    "font-src 'self' data:",
    "connect-src 'self' https://api.paystack.co",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.paystack.com",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", cspHeader);

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
