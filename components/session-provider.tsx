"use client";

import { createContext, use } from "react";
import type { MeResponse } from "@/lib/contracts/auth";

const SessionContext = createContext<Promise<MeResponse> | null>(null);

/**
 * Hands the session promise from the /dashboard layout to client components
 * without awaiting it, so the layout renders while the session streams in.
 */
export function SessionProvider({
  sessionPromise,
  children,
}: {
  sessionPromise: Promise<MeResponse>;
  children: React.ReactNode;
}) {
  return <SessionContext value={sessionPromise}>{children}</SessionContext>;
}

/** Suspends until the session resolves; keep callers behind <Suspense>. */
export function useSession(): MeResponse {
  const promise = use(SessionContext);
  if (!promise) throw new Error("useSession must be used inside SessionProvider");
  return use(promise);
}
