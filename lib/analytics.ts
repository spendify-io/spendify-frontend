import type { OverridedMixpanel } from "mixpanel-browser";

let client: Promise<OverridedMixpanel> | null = null;

/**
 * Starts Mixpanel when NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN is set; otherwise
 * analytics stays off and the library is never downloaded.
 */
export function initAnalytics(): void {
  const token = process.env.NEXT_PUBLIC_MIXPANEL_PROJECT_TOKEN;
  if (client || !token || typeof window === "undefined") return;
  client = import("mixpanel-browser").then(({ default: mixpanel }) => {
    mixpanel.init(token, { debug: process.env.NODE_ENV === "development" });
    return mixpanel;
  });
}

export function track(event: string, properties?: Record<string, unknown>): void {
  void client?.then((mixpanel) => mixpanel.track(event, properties));
}
