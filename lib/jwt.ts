import { createRemoteJWKSet, importSPKI, jwtVerify, type JWTVerifyOptions, type JWTVerifyResult } from "jose";
import {
  ACCESS_TOKEN_AUDIENCE,
  ACCESS_TOKEN_ISSUER,
  AccessClaims,
  JWKS_PATH,
} from "@/lib/contracts/auth";
import { apiOrigin } from "@/lib/env";

const OPTIONS: JWTVerifyOptions = {
  algorithms: ["ES256"],
  issuer: ACCESS_TOKEN_ISSUER,
  audience: ACCESS_TOKEN_AUDIENCE,
};

/** jose failures that mean the token is bad, not that it couldn't be checked. */
const TOKEN_PROBLEMS = new Set([
  "ERR_JWT_EXPIRED",
  "ERR_JWT_CLAIM_VALIDATION_FAILED",
  "ERR_JWT_INVALID",
  "ERR_JWS_INVALID",
  "ERR_JWS_SIGNATURE_VERIFICATION_FAILED",
  "ERR_JOSE_ALG_NOT_ALLOWED",
  "ERR_JOSE_NOT_SUPPORTED",
  "ERR_JWKS_NO_MATCHING_KEY",
  "ERR_JWKS_MULTIPLE_MATCHING_KEYS",
]);

/** The API's key set couldn't be fetched, so no token can be checked. */
export class KeyUnavailableError extends Error {}

type Verify = (token: string) => Promise<JWTVerifyResult>;
let verifier: Promise<Verify> | undefined;

/** Same rules as the API's readPem: one-line PEMs keep literal "\n". */
function readPem(value: string): string {
  const pem = value.trim().replace(/^"|"$/g, "").replaceAll("\\n", "\n").trim();
  if (!pem.startsWith("-----BEGIN ")) {
    throw new Error("JWT_PUBLIC_KEY must be a PEM-encoded public key");
  }
  return pem;
}

/**
 * JWT_PUBLIC_KEY when it's set; otherwise the API's published key set,
 * fetched on first use and cached (refetched when a token names a key id it
 * doesn't hold, so a new API key is picked up without a restart).
 */
async function makeVerifier(): Promise<Verify> {
  const raw = process.env.JWT_PUBLIC_KEY;
  if (raw) {
    const key = await importSPKI(readPem(raw), "ES256");
    return (token) => jwtVerify(token, key, OPTIONS);
  }
  const keys = createRemoteJWKSet(new URL(JWKS_PATH, apiOrigin()));
  return (token) => jwtVerify(token, keys, OPTIONS);
}

/**
 * Checks an access token the same way the API does (ES256, issuer, audience,
 * expiry, claim shape). Returns null for a missing or invalid token. A
 * malformed JWT_PUBLIC_KEY throws, and so does a key set that can't be
 * fetched (KeyUnavailableError), so misconfiguration is loud instead of
 * looking like a signed-out user.
 */
export async function verifyAccessToken(token: string | undefined): Promise<AccessClaims | null> {
  if (!token) return null;
  verifier ??= makeVerifier();
  const verify = await verifier;
  try {
    const { payload } = await verify(token);
    const claims = AccessClaims.safeParse(payload);
    return claims.success ? claims.data : null;
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    if (typeof code === "string" && TOKEN_PROBLEMS.has(code)) return null;
    if (process.env.JWT_PUBLIC_KEY) throw error;
    throw new KeyUnavailableError(
      `Couldn't get the API's public key from ${apiOrigin()}${JWKS_PATH}. Start (or restart) the API, or set JWT_PUBLIC_KEY in .env.local.`,
      { cause: error },
    );
  }
}
