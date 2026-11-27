import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Blocks HTTP access to any dotfile or hidden path segment (e.g. /.env, /.env.local,
 * /.git, /.htaccess, /.DS_Store) and keeps environment files inaccessible publicly.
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

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
