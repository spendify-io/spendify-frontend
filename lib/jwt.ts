import { importSPKI, jwtVerify } from "jose";
import {
  ACCESS_TOKEN_AUDIENCE,
  ACCESS_TOKEN_ISSUER,
  AccessClaims,
} from "@/lib/contracts/auth";

let publicKey: ReturnType<typeof importSPKI> | undefined;

/** Same rules as the API's readPem: one-line PEMs keep literal "\n". */
function readPem(value: string): string {
  const pem = value.trim().replace(/^"|"$/g, "").replaceAll("\\n", "\n").trim();
  if (!pem.startsWith("-----BEGIN ")) {
    throw new Error("JWT_PUBLIC_KEY must be a PEM-encoded public key");
  }
  return pem;
}

function getPublicKey() {
  const raw = process.env.JWT_PUBLIC_KEY;
  if (!raw) {
    throw new Error(
      "JWT_PUBLIC_KEY is not set. Copy the API's JWT_PUBLIC_KEY into .env.local.",
    );
  }
  publicKey ??= importSPKI(readPem(raw), "ES256");
  return publicKey;
}

/**
 * Checks an access token the same way the API does (ES256, issuer, audience,
 * expiry, claim shape). Returns null for a missing or invalid token. A missing
 * or malformed JWT_PUBLIC_KEY throws, so misconfiguration is loud instead of
 * looking like a signed-out user.
 */
export async function verifyAccessToken(
  token: string | undefined,
): Promise<AccessClaims | null> {
  if (!token) return null;
  const key = await getPublicKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["ES256"],
      issuer: ACCESS_TOKEN_ISSUER,
      audience: ACCESS_TOKEN_AUDIENCE,
    });
    const claims = AccessClaims.safeParse(payload);
    return claims.success ? claims.data : null;
  } catch {
    return null;
  }
}
