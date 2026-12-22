import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MeResponse, SESSION_COOKIES } from "@/lib/contracts/auth";
import { apiOrigin } from "@/lib/env";

/**
 * Asks the API who the access cookie belongs to. Returns null when there is
 * no cookie or the API rejects it; any other failure throws.
 */
async function fetchMe(): Promise<MeResponse | null> {
  const token = (await cookies()).get(SESSION_COOKIES.access)?.value;
  if (!token) return null;

  const res = await fetch(`${apiOrigin()}/api/users/me`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (res.status === 401) return null;
  if (!res.ok) {
    throw new Error(`GET /api/users/me answered ${res.status}`);
  }
  return MeResponse.parse(await res.json());
}

/**
 * The signed-in user and their workspaces, for pages under /dashboard. Sends the
 * visitor to /login when there is no valid session. proxy.ts has already
 * checked the token by the time this runs, so the redirect is a backstop.
 */
export async function getSession(): Promise<MeResponse> {
  "use cache: private";
  const me = await fetchMe();
  if (!me) redirect("/login");
  return me;
}

/** Like getSession, but returns null for visitors (marketing pages). */
export async function getOptionalSession(): Promise<MeResponse | null> {
  "use cache: private";
  try {
    return await fetchMe();
  } catch {
    // The marketing site should still render if the API is down.
    return null;
  }
}
