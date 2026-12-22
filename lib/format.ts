/**
 * Display formatting for money and dates. The API sends money as decimal
 * strings; Intl formats the string itself, so no float ever touches it.
 */

const moneyFormats = new Map<string, Intl.NumberFormat>();

function moneyFormat(currency: string): Intl.NumberFormat {
  let format = moneyFormats.get(currency);
  if (!format) {
    format = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 4,
    });
    moneyFormats.set(currency, format);
  }
  return format;
}

/** "42.50", "USD" -> "$42.50". Up to the 4 places the ledger stores. */
export function formatMoney(amount: string, currency: string): string {
  return moneyFormat(currency).format(amount as Intl.StringNumericLiteral);
}

/** A remaining amount that may be negative, e.g. "-5.30" -> "$5.30". */
export function formatMagnitude(amount: string, currency: string): string {
  return formatMoney(amount.replace(/^-/, ""), currency);
}

const dayFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeZone: "UTC",
});
const shortDayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function utcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** "2026-12-17" -> "Dec 17, 2026", the calendar day as written. */
export function formatDay(isoDate: string): string {
  return dayFormat.format(utcDate(isoDate));
}

/** "2026-12-01", "2026-12-31" -> "Dec 1 – Dec 31". */
export function formatDayRange(from: string, to: string): string {
  return shortDayFormat.formatRange(utcDate(from), utcDate(to));
}

/** Today's date on this device, YYYY-MM-DD. Call it from event handlers. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const monthFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthOnlyFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  timeZone: "UTC",
});

/** "2026-12-05" -> "Dec 5". */
export function formatShortDay(isoDate: string): string {
  return shortDayFormat.format(utcDate(isoDate));
}

/** "2026-12-01" -> "Dec 2026"; with `short`, "Dec". */
export function formatMonth(isoDate: string, short = false): string {
  return (short ? monthOnlyFormat : monthFormat).format(utcDate(isoDate));
}

/**
 * A span of days or of whole months, for labels such as "vs Nov 1 – Nov 21"
 * or "vs Jan 2025 – Dec 2025".
 */
export function formatPeriod(from: string, to: string, interval: "day" | "month"): string {
  return interval === "month"
    ? monthFormat.formatRange(utcDate(from), utcDate(to))
    : formatDayRange(from, to);
}

const wholeMoneyFormats = new Map<string, Intl.NumberFormat>();
const compactMoneyFormats = new Map<string, Intl.NumberFormat>();

function cached(
  cache: Map<string, Intl.NumberFormat>,
  currency: string,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  let format = cache.get(currency);
  if (!format) {
    format = new Intl.NumberFormat(undefined, { style: "currency", currency, ...options });
    cache.set(currency, format);
  }
  return format;
}

/**
 * A computed amount (a chart value, a frame of a count) to 2 places. Amounts
 * from the API go through formatMoney instead, which never rounds.
 */
export function formatMoneyValue(value: number, currency: string): string {
  return cached(wholeMoneyFormats, currency, { maximumFractionDigits: 2 }).format(value);
}

/** Axis ticks: "$1.2K". */
export function formatCompactMoney(value: number, currency: string): string {
  return cached(compactMoneyFormats, currency, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

const relativeTime = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/** How long ago, read from the clock: call it only on the client. */
export function formatAgo(iso: string): string {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  if (minutes > -60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
}
