/**
 * Price and date formatting for visitors, in the page's language. Pure functions (no JCR, no
 * React), unit-tested in format.test.ts.
 */

/** ISO 4217 codes the content model offers (cthsmix:price currency choicelist). */
const CURRENCY = /^[A-Z]{3}$/;

export interface FormattedPrice {
  /** What the eye reads: "MYR 280" (en), "280 MYR" (fr). */
  visual: string;
  /** What a screen reader reads: "280 Malaysian ringgits", "280 ringgits malaisiens". */
  spoken: string;
}

/** Whole amounts are written without decimals ("MYR 280", not "MYR 280.00"). */
const digits = (amount: number) =>
  Number.isInteger(amount) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};

/**
 * A price in the page's language, with the currency as its code for the eye and spelled out for
 * screen readers (a code such as "MYR" is read letter by letter). Undefined when there is no valid
 * amount or currency, so a view never shows half a price.
 */
export const formatPrice = (
  amount: number | undefined,
  currency: string | undefined,
  language: string,
): FormattedPrice | undefined => {
  if (amount === undefined || !Number.isFinite(amount) || amount < 0) return undefined;
  if (!currency || !CURRENCY.test(currency)) return undefined;
  try {
    const format = (currencyDisplay: "code" | "name") =>
      new Intl.NumberFormat(language, {
        style: "currency",
        currency,
        currencyDisplay,
        ...digits(amount),
      }).format(amount);
    return { visual: format("code"), spoken: format("name") };
  } catch {
    const plain = `${currency} ${amount}`;
    return { visual: plain, spoken: plain };
  }
};

/** The date part of an ISO string ("2026-11-30"), for <time dateTime> and comparisons. */
export const isoDay = (iso: string | undefined): string | undefined => {
  const day = iso?.slice(0, 10);
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined;
};

/**
 * A date for visitors ("30 Nov 2026" / "30 nov. 2026" in "medium", "30 November 2026" in "long").
 *
 * Formats the CALENDAR day the editor picked (the date part of the ISO string), in UTC: parsing the
 * instant and formatting it in the server's time zone shows the day before on a UTC server for a
 * date picked at midnight in Paris. Falls back to the date part if the runtime cannot format it.
 */
export const formatDate = (
  iso: string | undefined,
  language: string,
  style: "medium" | "long" = "long",
): string | undefined => {
  const day = isoDay(iso);
  if (!day) return undefined;
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  try {
    return new Intl.DateTimeFormat(language, { dateStyle: style, timeZone: "UTC" }).format(date);
  } catch {
    return day;
  }
};

/** Today's calendar day in UTC ("2026-10-01"). */
export const today = (now: Date = new Date()): string => now.toISOString().slice(0, 10);

/**
 * True when the last day of the sale is before `day` (the sale runs through its last day). An
 * offer without an end of sale never ends.
 */
export const isSaleOver = (saleEnds: string | undefined, day: string): boolean => {
  const end = isoDay(saleEnds);
  return end !== undefined && end < day;
};

/** Which sentence describes a period: both bounds, only one, or none. */
export type PeriodKind = "range" | "from" | "until" | "none";

export const periodKind = (from: string | undefined, to: string | undefined): PeriodKind => {
  const start = isoDay(from);
  const end = isoDay(to);
  if (start && end) return "range";
  if (start) return "from";
  if (end) return "until";
  return "none";
};

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** A 24-hour "HH:MM" as stored, or undefined when it is not one. */
export const isoTime = (value: string | undefined): string | undefined =>
  value && TIME.test(value) ? value : undefined;

/** A time for visitors in the page's language ("6:30 AM", "06:30"); the stored value as a fallback. */
export const formatTime = (value: string | undefined, language: string): string | undefined => {
  const time = isoTime(value);
  if (!time) return undefined;
  try {
    return new Intl.DateTimeFormat(language, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(new Date(`1970-01-01T${time}:00Z`));
  } catch {
    return time;
  }
};

/** The name of a country from its ISO 3166 code, in the page's language; the code as a fallback. */
export const countryName = (code: string | undefined, language: string): string | undefined => {
  if (!code || !/^[A-Z]{2}$/.test(code)) return undefined;
  try {
    return new Intl.DisplayNames([language], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/** The lines of a postal address, empty parts left out: street, postal code and town, region, country. */
export const addressLines = (
  address: {
    streetAddress?: string;
    postalCode?: string;
    locality?: string;
    addressRegion?: string;
    country?: string;
  },
  language: string,
): string[] =>
  [
    address.streetAddress,
    [address.postalCode, address.locality].filter(Boolean).join(" "),
    address.addressRegion,
    countryName(address.country, language),
  ].filter((line): line is string => Boolean(line));

/** A number for visitors in the page's language ("1,250", "1 250"). */
export const formatNumber = (value: number | undefined, language: string): string | undefined => {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  try {
    return new Intl.NumberFormat(language).format(value);
  } catch {
    return String(value);
  }
};

/** Days of the week as stored (cths:serviceHours days), Monday first. */
export const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

/**
 * The days ticked, as runs of consecutive days in week order ("Mo".."Fr", then "Su"). An empty list
 * or all seven days is one run from Monday to Sunday: a service with no day ticked runs every day.
 */
export const dayRuns = (days: string[]): { from: string; to: string }[] => {
  const ticked = new Set(days.filter((day) => (WEEK as readonly string[]).includes(day)));
  if (ticked.size === 0 || ticked.size === WEEK.length) return [{ from: "Mo", to: "Su" }];
  const runs: { from: string; to: string }[] = [];
  let run: { from: string; to: string } | undefined;
  for (const day of WEEK) {
    if (!ticked.has(day)) {
      run = undefined;
    } else if (run) {
      run.to = day;
    } else {
      run = { from: day, to: day };
      runs.push(run);
    }
  }
  return runs;
};

/** The name of a stored day in the page's language ("Monday", "lundi"); the code as a fallback. */
export const weekdayName = (
  day: string,
  language: string,
  style: "long" | "short" = "long",
): string => {
  const index = (WEEK as readonly string[]).indexOf(day);
  if (index < 0) return day;
  try {
    // 2024-01-01 was a Monday.
    return new Intl.DateTimeFormat(language, { weekday: style, timeZone: "UTC" }).format(
      new Date(Date.UTC(2024, 0, 1 + index)),
    );
  } catch {
    return day;
  }
};
