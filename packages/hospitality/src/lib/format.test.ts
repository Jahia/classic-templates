import { describe, expect, it } from "vitest";
import {
  addressLines,
  countryName,
  dayRuns,
  formatDate,
  formatNumber,
  formatPrice,
  formatTime,
  isSaleOver,
  isoDay,
  isoTime,
  periodKind,
  today,
  weekdayName,
} from "./format.js";

/** Intl separates code and amount with a no-break space (U+00A0, or U+202F in French). */
const spaces = (value?: string) => value?.replaceAll(/[\u00a0\u202f]/g, " ");

describe("formatPrice", () => {
  it("writes the currency code for the eye and its name for screen readers", () => {
    const price = formatPrice(1280, "HKD", "en");
    expect(spaces(price?.visual)).toBe("HKD 1,280");
    expect(spaces(price?.spoken)).toBe("1,280 Hong Kong dollars");
  });

  it("follows the page's language", () => {
    const price = formatPrice(1280, "EUR", "fr");
    expect(spaces(price?.visual)).toBe("1 280 EUR");
    expect(spaces(price?.spoken)).toBe("1 280 euros");
  });

  it("keeps the decimals of an amount that has some", () => {
    expect(spaces(formatPrice(99.5, "USD", "en")?.visual)).toBe("USD 99.50");
  });

  it("returns nothing for a missing amount, a negative one or an unknown currency", () => {
    expect(formatPrice(undefined, "HKD", "en")).toBeUndefined();
    expect(formatPrice(-1, "HKD", "en")).toBeUndefined();
    expect(formatPrice(Number.NaN, "HKD", "en")).toBeUndefined();
    expect(formatPrice(100, undefined, "en")).toBeUndefined();
    expect(formatPrice(100, "hkd", "en")).toBeUndefined();
    expect(formatPrice(100, "HKD<script>", "en")).toBeUndefined();
  });

  it("formats a zero price", () => {
    expect(spaces(formatPrice(0, "JPY", "en")?.visual)).toBe("JPY 0");
  });
});

describe("formatDate", () => {
  it("shows the calendar day picked by the editor, whatever the server time zone", () => {
    // Midnight in Paris is 22:00 UTC the day before: the visitor must still read the 30th.
    expect(formatDate("2026-11-30T00:00:00.000+01:00", "en")).toBe("November 30, 2026");
    expect(formatDate("2026-11-30T00:00:00.000+01:00", "fr")).toBe("30 novembre 2026");
  });

  it("has a shorter style for cards", () => {
    expect(formatDate("2026-11-30T00:00:00.000Z", "en", "medium")).toBe("Nov 30, 2026");
    expect(formatDate("2026-11-30T00:00:00.000Z", "fr", "medium")).toBe("30 nov. 2026");
  });

  it("returns undefined for no date or an invalid one", () => {
    expect(formatDate(undefined, "en")).toBeUndefined();
    expect(formatDate("not-a-date", "en")).toBeUndefined();
  });
});

describe("isoDay", () => {
  it("keeps the date part of an ISO string", () => {
    expect(isoDay("2026-11-30T00:00:00.000+01:00")).toBe("2026-11-30");
    expect(isoDay("2026-11")).toBeUndefined();
    expect(isoDay(undefined)).toBeUndefined();
  });
});

describe("isSaleOver", () => {
  it("runs the sale through its last day", () => {
    expect(isSaleOver("2026-10-01T00:00:00.000+02:00", "2026-10-01")).toBe(false);
    expect(isSaleOver("2026-09-30T00:00:00.000+02:00", "2026-10-01")).toBe(true);
    expect(isSaleOver("2026-10-02T00:00:00.000Z", "2026-10-01")).toBe(false);
  });

  it("never ends an offer without an end of sale", () => {
    expect(isSaleOver(undefined, "2026-10-01")).toBe(false);
    expect(isSaleOver("garbage", "2026-10-01")).toBe(false);
  });

  it("compares with today's UTC day", () => {
    expect(today(new Date("2026-10-01T23:30:00Z"))).toBe("2026-10-01");
  });
});

describe("periodKind", () => {
  it("names the sentence of a period", () => {
    expect(periodKind("2026-11-01", "2026-12-15")).toBe("range");
    expect(periodKind("2026-11-01", undefined)).toBe("from");
    expect(periodKind(undefined, "2026-12-15")).toBe("until");
    expect(periodKind(undefined, undefined)).toBe("none");
  });
});

describe("times, countries and numbers", () => {
  it("reads a 24-hour time and nothing else", () => {
    expect(isoTime("06:30")).toBe("06:30");
    expect(isoTime("23:59")).toBe("23:59");
    expect(isoTime("24:00")).toBeUndefined();
    expect(isoTime("6:30")).toBeUndefined();
    expect(isoTime(undefined)).toBeUndefined();
  });

  it("writes a time in the page's language", () => {
    expect(spaces(formatTime("06:30", "en"))).toBe("6:30 AM");
    expect(formatTime("18:05", "fr")).toBe("18:05");
    expect(formatTime("nope", "en")).toBeUndefined();
  });

  it("names a country in the page's language, and refuses anything but a code", () => {
    expect(countryName("MY", "en")).toBe("Malaysia");
    expect(countryName("MY", "fr")).toBe("Malaisie");
    expect(countryName("my", "en")).toBeUndefined();
    expect(countryName(undefined, "en")).toBeUndefined();
  });

  it("groups digits the way the language does", () => {
    expect(formatNumber(1250, "en")).toBe("1,250");
    expect(spaces(formatNumber(1250, "fr"))).toBe("1 250");
    expect(formatNumber(undefined, "en")).toBeUndefined();
  });
});

describe("opening days", () => {
  it("groups consecutive days, and reads no day or every day as the whole week", () => {
    expect(dayRuns(["Mo", "Tu", "We", "Th", "Fr", "Su"])).toEqual([
      { from: "Mo", to: "Fr" },
      { from: "Su", to: "Su" },
    ]);
    expect(dayRuns([])).toEqual([{ from: "Mo", to: "Su" }]);
    expect(dayRuns(["Su", "Sa", "Mo", "Tu", "We", "Th", "Fr"])).toEqual([{ from: "Mo", to: "Su" }]);
  });

  it("names days in the page's language", () => {
    expect(weekdayName("Mo", "en")).toBe("Monday");
    expect(weekdayName("Su", "fr")).toBe("dimanche");
    expect(weekdayName("x", "en")).toBe("x");
  });
});

describe("addressLines", () => {
  it("joins postal code and town, names the country and leaves out empty parts", () => {
    expect(
      addressLines(
        {
          streetAddress: "Jalan Tun Tan Cheng Lock",
          postalCode: "50050",
          locality: "Kuala Lumpur",
          country: "MY",
        },
        "en",
      ),
    ).toEqual(["Jalan Tun Tan Cheng Lock", "50050 Kuala Lumpur", "Malaysia"]);
    expect(addressLines({ locality: "Pekan" }, "en")).toEqual(["Pekan"]);
    expect(addressLines({}, "en")).toEqual([]);
  });
});
