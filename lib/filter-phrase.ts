/**
 * Reads a typed phrase such as "groceries last month" or "uber expenses in
 * march" into ledger filters. Plain rules, no model: what it recognizes is a
 * type word, a date phrase and a category name; every other word stays as
 * search text. Nothing is applied until the person presses Enter.
 */

export type PhraseType = "EXPENSE" | "INCOME" | "TRANSFER";

export interface PhraseFilters {
  type?: PhraseType;
  /** A category id, or "none" for uncategorized. */
  categoryId?: string;
  categoryName?: string;
  from?: string;
  to?: string;
  /** What the date words said, e.g. "last month". */
  dateLabel?: string;
  /** Words left over, searched in merchant, description and notes. */
  search: string;
}

interface NamedCategory {
  id: string;
  name: string;
}

const TYPE_WORDS: Record<string, PhraseType> = {
  expense: "EXPENSE",
  expenses: "EXPENSE",
  spending: "EXPENSE",
  spent: "EXPENSE",
  income: "INCOME",
  earned: "INCOME",
  earnings: "INCOME",
  transfer: "TRANSFER",
  transfers: "TRANSFER",
};

/** Words that only join the others together. */
const FILLER = new Set([
  "show",
  "me",
  "my",
  "all",
  "the",
  "on",
  "in",
  "at",
  "for",
  "from",
  "during",
  "transaction",
  "transactions",
]);

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (date: Date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);
const addDays = (isoDate: string, days: number) => {
  const date = utc(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return iso(date);
};
const monthSpan = (year: number, month: number) => ({
  from: iso(new Date(Date.UTC(year, month, 1))),
  to: iso(new Date(Date.UTC(year, month + 1, 0))),
});

interface DateMatch {
  from: string;
  to: string;
  label: string;
  /** The words the phrase used, removed from the search text. */
  pattern: RegExp;
}

/** The first date phrase in `text`, read against `today` (YYYY-MM-DD). */
function findDates(text: string, today: string): DateMatch | null {
  const now = utc(today);
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  // Weeks start on Monday.
  const monday = addDays(today, -((now.getUTCDay() + 6) % 7));

  const fixed: [RegExp, () => Omit<DateMatch, "pattern">][] = [
    [/\btoday\b/, () => ({ from: today, to: today, label: "today" })],
    [/\byesterday\b/, () => ({ from: addDays(today, -1), to: addDays(today, -1), label: "yesterday" })],
    [/\bthis week\b/, () => ({ from: monday, to: today, label: "this week" })],
    [/\blast week\b/, () => ({ from: addDays(monday, -7), to: addDays(monday, -1), label: "last week" })],
    [/\bthis month\b/, () => ({ ...monthSpan(year, month), to: today, label: "this month" })],
    [/\blast month\b/, () => ({ ...monthSpan(year, month - 1), label: "last month" })],
    [/\bthis year\b/, () => ({ from: `${year}-01-01`, to: today, label: "this year" })],
    [/\blast year\b/, () => ({ from: `${year - 1}-01-01`, to: `${year - 1}-12-31`, label: "last year" })],
  ];
  for (const [pattern, span] of fixed) {
    if (pattern.test(text)) return { ...span(), pattern };
  }

  const days = /\b(?:last|past) (\d{1,3}) days?\b/.exec(text);
  if (days) {
    const count = Number(days[1]);
    if (count >= 1) {
      return {
        from: addDays(today, -(count - 1)),
        to: today,
        label: `last ${count} day${count === 1 ? "" : "s"}`,
        pattern: /\b(?:last|past) \d{1,3} days?\b/,
      };
    }
  }

  // "march", "mar", "march 2025": a month not yet reached this year means last year's.
  // Whole words only, so "jan's bakery" stays a search.
  const named = new RegExp(
    `(?<=\\s)(${MONTHS.map((name) => `${name.slice(0, 3)}(?:${name.slice(3)})?`).join("|")})\\.?(?: (\\d{4}))?(?=\\s)`,
  ).exec(text);
  if (named) {
    const index = MONTHS.findIndex((name) => name.startsWith(named[1].slice(0, 3)));
    const inYear = named[2] ? Number(named[2]) : index > month ? year - 1 : year;
    const span = monthSpan(inYear, index);
    const label = `${MONTHS[index][0].toUpperCase()}${MONTHS[index].slice(1)} ${inYear}`;
    return {
      ...span,
      // Through today at most: the month may still be under way.
      to: span.to > today ? today : span.to,
      label,
      pattern: new RegExp(named[0].replace(/[.]/g, "\\.")),
    };
  }
  return null;
}

/** "may" is also a word; only read it as a month next to a year or "in". */
function isBareMay(text: string, match: DateMatch | null): boolean {
  return !!match && /^May \d{4}$/.test(match.label) && /\bmay\b/.test(text) && !/\b(?:in may|may \d{4})\b/.test(text);
}

export function parseFilterPhrase(
  input: string,
  categories: readonly NamedCategory[],
  today: string,
): PhraseFilters {
  let text = ` ${input.toLowerCase().replace(/\s+/g, " ").trim()} `;
  const result: PhraseFilters = { search: "" };

  const dates = findDates(text, today);
  if (dates && !isBareMay(text, dates)) {
    result.from = dates.from;
    result.to = dates.to;
    result.dateLabel = dates.label;
    text = text.replace(dates.pattern, " ");
  }

  // Longest names first, so "eating out" wins over "eating".
  const byLength = [...categories].sort((a, b) => b.name.length - a.name.length);
  for (const category of byLength) {
    const name = category.name.toLowerCase().trim();
    if (!name) continue;
    const pattern = new RegExp(`(?:^|\\s)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s|$)`);
    if (pattern.test(text)) {
      result.categoryId = category.id;
      result.categoryName = category.name;
      text = text.replace(pattern, " ");
      break;
    }
  }
  if (!result.categoryId && /\buncategori[sz]ed\b/.test(text)) {
    result.categoryId = "none";
    result.categoryName = "Uncategorized";
    text = text.replace(/\buncategori[sz]ed\b/, " ");
  }

  const words: string[] = [];
  for (const word of text.trim().split(" ")) {
    if (!word) continue;
    const type = TYPE_WORDS[word];
    if (type && !result.type) {
      result.type = type;
      continue;
    }
    if (FILLER.has(word)) continue;
    words.push(word);
  }
  result.search = words.join(" ");
  return result;
}

/** True when the phrase said more than search text. */
export function phraseHasFilters(filters: PhraseFilters): boolean {
  return !!(filters.type || filters.categoryId || filters.from);
}
