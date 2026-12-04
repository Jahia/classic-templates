/**
 * Which offers, function rooms and stores a list shows, and in which order. Pure functions over
 * plain values (the JCR reading is in lib/hospitality.ts), unit-tested in select.test.ts.
 *
 * Filtering and sorting happen here rather than in JCR-SQL2: an offer's properties are references,
 * titles sort in the page's language, and whether an offer is on sale depends on today's date.
 */
import { isoDay } from "./format.js";

export const OFFER_KINDS = [
  "stay",
  "dining",
  "package",
  "voucher",
  "event",
  "wedding",
  "meeting",
  "other",
] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];
const KIND_SET = new Set<string>(OFFER_KINDS);

export const OFFER_SORTS = ["saleEndsAsc", "validFromAsc", "priceAsc", "titleAsc"] as const;
export type OfferSort = (typeof OFFER_SORTS)[number];
const SORT_SET = new Set<string>(OFFER_SORTS);

/** An offer kind filter: a known kind, or "all" for anything else (unset, unknown value). */
export const kindFilter = (value: string | undefined): OfferKind | "all" =>
  value && KIND_SET.has(value) ? (value as OfferKind) : "all";

/** An offer kind as stored, or undefined when it is not one of the model's. */
export const offerKind = (value: string | undefined): OfferKind | undefined =>
  value && KIND_SET.has(value) ? (value as OfferKind) : undefined;

/** An offer sort: a known one, or the sale ending soonest first. */
export const offerSort = (value: string | undefined): OfferSort =>
  value && SORT_SET.has(value) ? (value as OfferSort) : "saleEndsAsc";

/** The number of items a list shows: 1 to 50, `fallback` when unset or not a number. */
export const maxItems = (value: unknown, fallback = 6): number => {
  const n = Math.trunc(Number(value));
  return Math.min(Math.max(Number.isFinite(n) && n > 0 ? n : fallback, 1), 50);
};

/** Where an offer stands on a given day. */
export type OfferState = "upcoming" | "onSale" | "ended";

export interface OfferDates {
  saleStarts?: string;
  saleEnds?: string;
  validFrom?: string;
  validTo?: string;
}

/**
 * An offer is on sale from `saleStarts` through `saleEnds` (both days included; a missing bound is
 * open). It has ended once its sale or its validity is over: an offer that can no longer be used is
 * never sold, whatever its sale dates say.
 */
export const offerState = (dates: OfferDates, day: string): OfferState => {
  const saleEnds = isoDay(dates.saleEnds);
  const validTo = isoDay(dates.validTo);
  if ((saleEnds && saleEnds < day) || (validTo && validTo < day)) return "ended";
  const saleStarts = isoDay(dates.saleStarts);
  if (saleStarts && saleStarts > day) return "upcoming";
  return "onSale";
};

export interface OfferEntry extends OfferDates {
  id: string;
  title?: string;
  kind?: string;
  price?: number;
  /** Identifiers of the properties the offer applies to. */
  propertyIds: string[];
}

/** Compares two strings in the page's language (an Intl.Collator's compare). */
export type Compare = (a: string, b: string) => number;

/** Missing values sort last, whatever the direction. */
const missingLast = <T>(a: T | undefined, b: T | undefined, compare: (x: T, y: T) => number) => {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return compare(a, b);
};

const byNumber = (a: number, b: number) => a - b;
const byDay = (a: string, b: string) => (a < b ? -1 : Number(a > b));

const offerComparator = (sort: OfferSort, compare: Compare) => {
  const title = (a: OfferEntry, b: OfferEntry) => missingLast(a.title, b.title, compare);
  const price = (a: OfferEntry, b: OfferEntry) => missingLast(a.price, b.price, byNumber);
  const saleEnds = (a: OfferEntry, b: OfferEntry) =>
    missingLast(isoDay(a.saleEnds), isoDay(b.saleEnds), byDay);
  const validFrom = (a: OfferEntry, b: OfferEntry) =>
    missingLast(isoDay(a.validFrom), isoDay(b.validFrom), byDay);
  const order = {
    saleEndsAsc: [saleEnds, title],
    validFromAsc: [validFrom, saleEnds, title],
    priceAsc: [price, title],
    titleAsc: [title],
  }[sort];
  return (a: OfferEntry, b: OfferEntry) => {
    for (const step of order) {
      const result = step(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };
};

export interface OfferSelection<T extends OfferEntry> {
  items: T[];
  /** Offers left out because their sale or their validity is over. */
  ended: number;
  /** Offers left out because their sale has not started. */
  upcoming: number;
  /** Offers left out because they are of another kind, or for other properties. */
  filtered: number;
}

/**
 * The offers a list shows: of the kind and for the property chosen (when chosen), on sale on `day`,
 * sorted, at most `max`.
 */
export const selectOffers = <T extends OfferEntry>(
  entries: T[],
  {
    kind,
    propertyId,
    sort,
    max,
    day,
    compare,
  }: {
    kind: OfferKind | "all";
    propertyId?: string;
    sort: OfferSort;
    max: number;
    day: string;
    compare: Compare;
  },
): OfferSelection<T> => {
  let ended = 0;
  let upcoming = 0;
  let filtered = 0;
  const kept: T[] = [];
  for (const entry of entries) {
    const state = offerState(entry, day);
    if (kind !== "all" && entry.kind !== kind) filtered++;
    else if (propertyId && !entry.propertyIds.includes(propertyId)) filtered++;
    else if (state === "ended") ended++;
    else if (state === "upcoming") upcoming++;
    else kept.push(entry);
  }
  kept.sort(offerComparator(sort, compare));
  return { items: kept.slice(0, max), ended, upcoming, filtered };
};

/** Seating layouts of a function room, in the order of the capacity chart's columns. */
export const LAYOUTS = [
  "theatre",
  "classroom",
  "banquet",
  "cluster",
  "reception",
  "boardroom",
  "hollowSquare",
  "uShape",
] as const;
export type Layout = (typeof LAYOUTS)[number];

export type Capacities = Partial<Record<Layout, number>>;

/** The layouts at least one room offers, in chart order: the chart has no empty column. */
export const layoutsInUse = (rooms: { capacities: Capacities }[]): Layout[] =>
  LAYOUTS.filter((layout) => rooms.some((room) => (room.capacities[layout] ?? 0) > 0));

export const factsInUse = (rooms: { area?: number; dimensions?: string }[]) => ({
  area: rooms.some((room) => (room.area ?? 0) > 0),
  dimensions: rooms.some((room) => (room.dimensions?.trim() ?? "") !== ""),
});

/** The largest capacity of a room, whatever the layout, or undefined when it has none. */
export const maxCapacity = (capacities: Capacities): number | undefined => {
  const values = LAYOUTS.map((layout) => capacities[layout] ?? 0).filter((value) => value > 0);
  return values.length > 0 ? Math.max(...values) : undefined;
};

/** Items with a title and, when one is chosen, of that property, from A to Z in the page's language. */
export const selectByProperty = <T extends { title?: string; propertyId?: string }>(
  entries: T[],
  { propertyId, compare }: { propertyId?: string; compare: Compare },
): T[] =>
  entries
    .filter((entry) => entry.title && (!propertyId || entry.propertyId === propertyId))
    .sort((a, b) => missingLast(a.title, b.title, compare));
