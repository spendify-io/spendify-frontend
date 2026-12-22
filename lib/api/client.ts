import type {
  MeResponse,
  SigninInput,
  SignupInput,
} from "@/lib/contracts/auth";

/** A non-2xx answer from the API, with its message ready to show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The parsed JSON body, for answers that carry more than a message. */
    readonly body: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function bodyOf(res: Response): Promise<unknown> {
  try {
    return (await res.json()) as unknown;
  } catch {
    return null; // Not JSON.
  }
}

function messageFrom(body: unknown, status: number): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join("\n");
  if (typeof message === "string") return message;
  return `The request failed (${status}). Try again.`;
}

export async function messageOf(res: Response): Promise<string> {
  return messageFrom(await bodyOf(res), res.status);
}

/** The ApiError for a failed response. */
export async function apiError(res: Response): Promise<ApiError> {
  const body = await bodyOf(res);
  return new ApiError(res.status, messageFrom(body, res.status), body);
}

// Concurrent 401s share one refresh, so the rotating token is used once.
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

type ApiInit = Omit<RequestInit, "body"> & { json?: unknown };

/**
 * Same-origin call to the API through the /api rewrite, answering the raw
 * Response (streams use this). On a 401 it refreshes the session once and
 * retries; auth routes themselves are never retried.
 */
export async function apiFetch(path: string, init: ApiInit = {}): Promise<Response> {
  const { json, headers, ...rest } = init;
  const send = () => {
    const h = new Headers(headers);
    if (!h.has("accept")) h.set("accept", "application/json");
    if (json !== undefined) h.set("content-type", "application/json");
    return fetch(path, {
      credentials: "same-origin",
      ...rest,
      headers: h,
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  };

  let res = await send();
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    if (await refreshSession()) res = await send();
  }
  return res;
}

/** Like apiFetch, for JSON answers: throws ApiError on a non-2xx status. */
export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  if (!res.ok) throw await apiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const authApi = {
  signin: (input: SigninInput) =>
    api<MeResponse>("/api/auth/signin", { method: "POST", json: input }),
  signup: (input: SignupInput) =>
    api<MeResponse>("/api/auth/signup", { method: "POST", json: input }),
  signout: () => api<void>("/api/auth/signout", { method: "POST" }),
};

/**
 * Ends the session and loads /login fresh, which also drops any session data
 * the client router cached.
 */
export async function signOut(): Promise<void> {
  try {
    await authApi.signout();
  } finally {
    // A full load, not router.push: every cache sees the new session cookies.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
}
