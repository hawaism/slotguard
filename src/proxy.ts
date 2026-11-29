import { NextResponse, type NextRequest } from "next/server";
import { checkAccess } from "@/lib/auth/passcode";

/**
 * Passcode gate in front of the whole app. Pages redirect to /unlock; API routes get a JSON 401/503.
 * API routes that spend budget also check access themselves (see `denyUnlessUnlocked`), because a
 * proxy should not be the only line of defense.
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/unlock" || pathname === "/api/unlock") return NextResponse.next();

  const access = await checkAccess(req.headers.get("cookie"));
  if (access.ok) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: access.error, locked: true }, { status: access.status });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/unlock";
  url.search = pathname === "/" && !search ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except build assets and files in /public, which hold no data and cost nothing to serve.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
