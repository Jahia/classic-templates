import { describe, expect, it } from "vitest";
import {
  factsInUse,
  kindFilter,
  layoutsInUse,
  maxCapacity,
  maxItems,
  offerSort,
  offerState,
  selectByProperty,
  selectOffers,
  type OfferEntry,
} from "./select.js";

const compare = new Intl.Collator("en").compare;
const DAY = "2026-12-04";

const offer = (id: string, extra: Partial<OfferEntry> = {}): OfferEntry => ({
  id,
  title: id,
  kind: "stay",
  propertyIds: ["kl"],
  ...extra,
});

describe("offerState", () => {
  it("is on sale between its sale dates, both days included", () => {
    expect(offerState({ saleStarts: DAY, saleEnds: DAY }, DAY)).toBe("onSale");
    expect(offerState({}, DAY)).toBe("onSale");
  });

  it("is upcoming before its sale starts", () => {
    expect(offerState({ saleStarts: "2026-12-05" }, DAY)).toBe("upcoming");
  });

  it("has ended after its sale, or after its validity even when the sale is open", () => {
    expect(offerState({ saleEnds: "2026-12-03" }, DAY)).toBe("ended");
    expect(offerState({ validTo: "2026-12-03T00:00:00.000+08:00" }, DAY)).toBe("ended");
  });

  it("stays on sale when it is used later than it is sold (a buffet sold in December for February)", () => {
    expect(
      offerState(
        {
          saleStarts: "2026-12-01",
          saleEnds: "2027-03-06",
          validFrom: "2027-02-10",
          validTo: "2027-03-06",
        },
        DAY,
      ),
    ).toBe("onSale");
  });
});

describe("selectOffers", () => {
  const entries = [
    offer("Buffet", { kind: "dining", saleEnds: "2027-03-06", price: 78 }),
    offer("Long stay", { saleEnds: "2027-01-31", price: 2500 }),
    offer("Ended", { saleEnds: "2026-11-30" }),
    offer("Next week", { saleStarts: "2026-12-11" }),
    offer("Port Dickson", { propertyIds: ["pd"] }),
  ];

  it("keeps the offers on sale today, sale ending soonest first, and counts the others", () => {
    const selection = selectOffers(entries, {
      kind: "all",
      sort: "saleEndsAsc",
      max: 10,
      day: DAY,
      compare,
    });
    expect(selection.items.map((entry) => entry.id)).toEqual([
      "Long stay",
      "Buffet",
      "Port Dickson",
    ]);
    expect(selection).toMatchObject({ ended: 1, upcoming: 1, filtered: 0 });
  });

  it("filters on a kind and on a property", () => {
    const dining = selectOffers(entries, {
      kind: "dining",
      sort: "titleAsc",
      max: 10,
      day: DAY,
      compare,
    });
    expect(dining.items.map((entry) => entry.id)).toEqual(["Buffet"]);
    const kl = selectOffers(entries, {
      kind: "all",
      propertyId: "kl",
      sort: "priceAsc",
      max: 10,
      day: DAY,
      compare,
    });
    expect(kl.items.map((entry) => entry.id)).toEqual(["Buffet", "Long stay"]);
    expect(kl.filtered).toBe(1);
  });

  it("stops at the number of items asked", () => {
    expect(
      selectOffers(entries, { kind: "all", sort: "titleAsc", max: 1, day: DAY, compare }).items,
    ).toHaveLength(1);
  });
});

describe("options", () => {
  it("falls back to safe values", () => {
    expect(kindFilter("dining")).toBe("dining");
    expect(kindFilter("x")).toBe("all");
    expect(offerSort(undefined)).toBe("saleEndsAsc");
    expect(maxItems("12")).toBe(12);
    expect(maxItems(0)).toBe(6);
    expect(maxItems(500)).toBe(50);
  });
});

describe("function rooms", () => {
  it("offers only the layouts some room has, in chart order", () => {
    expect(
      layoutsInUse([
        { capacities: { banquet: 300, theatre: 400 } },
        { capacities: { boardroom: 12, cluster: 48 } },
      ]),
    ).toEqual(["theatre", "banquet", "cluster", "boardroom"]);
    expect(layoutsInUse([{ capacities: {} }])).toEqual([]);
  });

  it("keeps the area and dimensions columns only when a room fills them", () => {
    expect(factsInUse([{ area: 463 }, { area: 99, dimensions: " " }])).toEqual({
      area: true,
      dimensions: false,
    });
    expect(factsInUse([{ dimensions: "30 m x 20 m" }, {}])).toEqual({
      area: false,
      dimensions: true,
    });
    expect(factsInUse([])).toEqual({ area: false, dimensions: false });
  });

  it("finds the largest capacity", () => {
    expect(maxCapacity({ banquet: 300, theatre: 400 })).toBe(400);
    expect(maxCapacity({ boardroom: 12, cluster: 48 })).toBe(48);
    expect(maxCapacity({})).toBeUndefined();
  });
});

describe("selectByProperty", () => {
  it("keeps titled items of the property, A to Z", () => {
    const items = [
      { title: "Zus Coffee", propertyId: "jb" },
      { title: "Aeon", propertyId: "jb" },
      { title: "Elsewhere", propertyId: "ipoh" },
      { title: undefined, propertyId: "jb" },
    ];
    expect(selectByProperty(items, { propertyId: "jb", compare }).map((i) => i.title)).toEqual([
      "Aeon",
      "Zus Coffee",
    ]);
    expect(selectByProperty(items, { compare })).toHaveLength(3);
  });
});
