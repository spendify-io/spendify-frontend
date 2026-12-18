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
