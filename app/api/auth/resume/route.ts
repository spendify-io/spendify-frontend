import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIES } from "@/lib/contracts/auth";
import { apiOrigin, appOrigin } from "@/lib/env";
import { verifyAccessToken } from "@/lib/jwt";
import { safeNextPath } from "@/lib/redirect";

/**
 * GET /api/auth/resume?next=/dashboard/...
 *
 * proxy.ts sends page requests here when the access cookie is missing or
 * expired. The refresh cookie is scoped to /api/auth, so this is the first
 * place a page navigation can see it. With a refresh cookie, rotate the
 * session through the API and continue to `next`; without one, or when the
 * API refuses, go to /login. A Next route beats the /api rewrite because
 * filesystem routes are matched first.
 */
export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", next);

  const refreshToken = request.cookies.get(SESSION_COOKIES.refresh)?.value;
  if (!refreshToken) {
    return NextResponse.redirect(loginUrl, 303);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiOrigin()}/api/auth/refresh`, {
      method: "POST",
      headers: {
        cookie: `${SESSION_COOKIES.refresh}=${refreshToken}`,
        origin: appOrigin(),
        "user-agent": request.headers.get("user-agent") ?? "",
      },
      cache: "no-store",
    });
  } catch {
    return new NextResponse("Spendify's API is unreachable. Try again shortly.", {
      status: 503,
    });
  }

  const cookies = upstream.headers.getSetCookie();
  const response = NextResponse.redirect(upstream.ok ? new URL(next, request.url) : loginUrl, 303);
  for (const cookie of cookies) response.headers.append("set-cookie", cookie);

  if (upstream.ok) {
    // If this app can't verify the fresh token, proxy.ts would send the
    // visitor straight back here. Fail loudly instead of looping.
    const access = cookies
      .find((c) => c.startsWith(`${SESSION_COOKIES.access}=`))
      ?.slice(SESSION_COOKIES.access.length + 1)
      .split(";")[0];
    if (!(await verifyAccessToken(access))) {
      return new NextResponse(
        "The API issued a session this app can't verify. If JWT_PUBLIC_KEY is set in .env.local, check that it matches the API's key.",
        { status: 500 },
      );
    }
  }
  return response;
}
