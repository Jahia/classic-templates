import { describe, expect, it } from "vitest";
import { DEFAULT_ZOOM, osmPageUrl, toPosition, toZoom } from "./osm.js";

describe("toPosition", () => {
  it("needs both coordinates, in range", () => {
    expect(toPosition(3.1436, 101.6977)).toEqual({ latitude: 3.1436, longitude: 101.6977 });
    expect(toPosition(0, 0)).toEqual({ latitude: 0, longitude: 0 });
    expect(toPosition(3.1)).toBeUndefined();
    expect(toPosition(undefined, 101.7)).toBeUndefined();
    expect(toPosition(91, 0)).toBeUndefined();
    expect(toPosition(0, -181)).toBeUndefined();
    expect(toPosition(Number.NaN, 0)).toBeUndefined();
  });
});

describe("toZoom", () => {
  it("keeps a whole level between 3 and 19", () => {
    expect(toZoom(undefined)).toBe(DEFAULT_ZOOM);
    expect(toZoom(12.4)).toBe(12);
    expect(toZoom(1)).toBe(3);
    expect(toZoom(25)).toBe(19);
  });
});

describe("osmPageUrl", () => {
  it("puts a marker on the position at the zoom", () => {
    expect(osmPageUrl({ latitude: 3.1436, longitude: 101.6977 }, 17)).toBe(
      "https://www.openstreetmap.org/?mlat=3.1436&mlon=101.6977#map=17/3.1436/101.6977",
    );
  });
});
