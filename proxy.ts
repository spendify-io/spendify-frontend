import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIES } from "@/lib/contracts/auth";
import { KeyUnavailableError, verifyAccessToken } from "@/lib/jwt";
import { safeNextPath } from "@/lib/redirect";

/**
 * Gatekeeper for /dashboard and the auth pages, run before rendering.
 *
 * /dashboard/*: a valid access cookie continues. Anything else goes to
 * /api/auth/resume, the only path a page request can reach that receives the
 * refresh cookie; it refreshes or sends the visitor to /login.
 *
 * /login and /register: a signed-in visitor goes on to `next` or the dashboard.
 *
 * This is a fast path, not the security boundary: the API checks every
 * request itself. Without JWT_PUBLIC_KEY the key comes from the API, so a
 * visitor with a cookie gets a 503 while the API is unreachable.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let claims: Awaited<ReturnType<typeof verifyAccessToken>>;
  try {
    claims = await verifyAccessToken(request.cookies.get(SESSION_COOKIES.access)?.value);
  } catch (error) {
    if (!(error instanceof KeyUnavailableError)) throw error;
    console.error(error.message, error.cause);
    return new NextResponse("Spendify's API is unreachable. Try again shortly.", { status: 503 });
  }

  if (pathname === "/login" || pathname === "/register") {
    if (!claims) return NextResponse.next();
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(next, request.url));
  }

  if (claims) return NextResponse.next();

  const resume = new URL("/api/auth/resume", request.url);
  resume.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(resume);
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
