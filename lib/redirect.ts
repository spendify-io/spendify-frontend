const PLACEHOLDER_ORIGIN = "http://spendify.invalid";

/**
 * Returns `raw` only if it is a path on this site ("/dashboard/..."), else the
 * fallback. Blocks absolute URLs, protocol-relative "//host" and "/\host".
 */
export function safeNextPath(
  raw: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  try {
    const url = new URL(raw, PLACEHOLDER_ORIGIN);
    if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
