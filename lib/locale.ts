/**
 * Currency and time-zone choices for a workspace, from what this browser's
 * Intl knows. Names are in English so the server and the browser agree.
 */

const currencyNames = new Intl.DisplayNames(["en"], { type: "currency", fallback: "code" });

function supported(key: "currency" | "timeZone"): string[] {
  try {
    return Intl.supportedValuesOf(key);
  } catch {
    return [];
  }
}

/** ISO 4217 codes, alphabetical. */
export const currencyCodes: string[] = supported("currency");

/** IANA zones, with UTC first (some browsers leave it out of the list). */
export const timeZones: string[] = [
  "UTC",
  ...supported("timeZone").filter((zone) => zone !== "UTC"),
];

/** "Indian Rupee (INR)". */
export function currencyLabel(code: string): string {
  const name = currencyNames.of(code);
  return name && name !== code ? `${name} (${code})` : code;
}

/** "America/New York" for "America/New_York". */
export function timeZoneLabel(zone: string): string {
  return zone.replaceAll("_", " ");
}

/** The time zone this device is set to, or UTC. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/** Home currencies by region, for a first guess at signup. */
const REGION_CURRENCY: Record<string, string> = {
  AE: "AED", AR: "ARS", AT: "EUR", AU: "AUD", BD: "BDT", BE: "EUR", BR: "BRL",
  CA: "CAD", CH: "CHF", CL: "CLP", CN: "CNY", CO: "COP", CZ: "CZK", DE: "EUR",
  DK: "DKK", EG: "EGP", ES: "EUR", FI: "EUR", FR: "EUR", GB: "GBP", GR: "EUR",
  HK: "HKD", HU: "HUF", ID: "IDR", IE: "EUR", IL: "ILS", IN: "INR", IT: "EUR",
  JP: "JPY", KE: "KES", KR: "KRW", LK: "LKR", MX: "MXN", MY: "MYR", NG: "NGN",
  NL: "EUR", NO: "NOK", NP: "NPR", NZ: "NZD", PH: "PHP", PK: "PKR", PL: "PLN",
  PT: "EUR", RO: "RON", SA: "SAR", SE: "SEK", SG: "SGD", TH: "THB", TR: "TRY",
  TW: "TWD", UA: "UAH", US: "USD", VN: "VND", ZA: "ZAR",
};

/** A guess from the browser's language region ("en-IN" → INR), else USD. */
export function guessCurrency(language: string | undefined): string {
  if (!language) return "USD";
  try {
    const region = new Intl.Locale(language).maximize().region;
    const code = region ? REGION_CURRENCY[region] : undefined;
    return code && currencyCodes.includes(code) ? code : "USD";
  } catch {
    return "USD";
  }
}
