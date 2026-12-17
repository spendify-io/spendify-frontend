/** Where the Nest API listens; server code calls it directly. */
export function apiOrigin(): string {
  return process.env.API_ORIGIN ?? "http://localhost:3333";
}

/** This app's public origin. The API's OriginGuard expects it on mutations. */
export function appOrigin(): string {
  return process.env.APP_ORIGIN ?? "http://localhost:3000";
}
