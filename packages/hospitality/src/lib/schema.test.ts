import { describe, expect, it } from "vitest";
import {
  absolute,
  buildMeetingRoomLd,
  buildOfferLd,
  buildOutletLd,
  buildPropertyLd,
  buildRoomLd,
  buildStoreListLd,
  jsonForScript,
  originOf,
  propertyType,
} from "./schema.js";

const HOTEL = "https://example.com/hotels/city-hotel.html";

describe("buildPropertyLd", () => {
  it("describes a hotel with its address, rooms, times, amenities and booking action", () => {
    const ld = buildPropertyLd({
      url: HOTEL,
      name: "City Hotel",
      kind: "hotel",
      streetAddress: "1 Main Street",
      postalCode: "50050",
      locality: "Kuala Lumpur",
      country: "MY",
      latitude: 3.14,
      longitude: 101.69,
      roomCount: 294,
      starRating: 4,
      checkInTime: "15:00",
      checkOutTime: "12:00",
      amenities: ["Free Wi-Fi"],
      bookingUrl: "https://booking.example.com/city",
    });
    expect(ld).toMatchObject({
      "@type": "Hotel",
      "@id": `${HOTEL}#place`,
      "numberOfRooms": 294,
      "checkinTime": "15:00:00",
      "address": { addressLocality: "Kuala Lumpur", addressCountry: "MY" },
      "geo": { latitude: 3.14 },
      "starRating": { ratingValue: 4 },
      "amenityFeature": [{ name: "Free Wi-Fi", value: true }],
      "potentialAction": { "@type": "ReserveAction" },
      "mainEntityOfPage": { "@id": HOTEL },
    });
  });

  it("describes a mall without lodging fields, and leaves out what is empty", () => {
    const ld = buildPropertyLd({
      url: HOTEL,
      name: "Mall",
      kind: "mall",
      roomCount: 3,
      amenities: [],
      bookingUrl: "https://x",
    });
    expect(ld["@type"]).toBe("ShoppingCenter");
    expect(ld).not.toHaveProperty("numberOfRooms");
    expect(ld).not.toHaveProperty("potentialAction");
    expect(ld).not.toHaveProperty("amenityFeature");
    expect(ld).not.toHaveProperty("address");
    expect(propertyType("unknown")).toBe("LocalBusiness");
  });
});

describe("item entities", () => {
  const property = { url: HOTEL, name: "City Hotel", kind: "hotel" };

  it("places a room in its hotel", () => {
    const ld = buildRoomLd({
      url: "https://example.com/rooms/deluxe.html",
      name: "Deluxe",
      size: 24,
      maxOccupancy: 2,
      amenities: [],
      price: 280,
      currency: "MYR",
      property,
    });
    expect(ld).toMatchObject({
      "@type": "HotelRoom",
      "floorSize": { value: 24, unitCode: "MTK" },
      "containedInPlace": { "@type": "Hotel", "@id": `${HOTEL}#place` },
      "offers": { price: 280, priceCurrency: "MYR" },
    });
  });

  it("tells the sale period from the period of use", () => {
    const ld = buildOfferLd({
      url: "https://example.com/offers/buffet.html",
      name: "Buffet",
      price: 78,
      currency: "MYR",
      saleEnds: "2027-03-06",
      validFrom: "2027-02-10",
      validTo: "2027-03-06",
      places: [property],
    });
    expect(ld).toMatchObject({
      validThrough: "2027-03-06",
      availabilityStarts: "2027-02-10",
      offeredBy: [{ "@id": `${HOTEL}#place` }],
    });
    expect(ld).not.toHaveProperty("validFrom");
  });

  it("writes structured opening hours, every day when none is ticked", () => {
    const ld = buildOutletLd({
      url: "https://example.com/dining/zee.html",
      name: "Madam Zee",
      kind: "restaurant",
      cuisine: "Peranakan",
      hours: [
        { days: ["Mo", "Tu"], opens: "11:30", closes: "15:00" },
        { days: [], opens: "18:00", closes: "21:00" },
        { days: ["Su"] },
      ],
    });
    const hours = ld.openingHoursSpecification as { dayOfWeek: string[] }[];
    expect(ld["@type"]).toBe("Restaurant");
    expect(hours).toHaveLength(2);
    expect(hours[0].dayOfWeek).toEqual(["https://schema.org/Monday", "https://schema.org/Tuesday"]);
    expect(hours[1].dayOfWeek).toHaveLength(7);
  });

  it("gives a meeting room its largest capacity, and a mall its stores", () => {
    expect(
      buildMeetingRoomLd({ name: "Ballroom", area: 600, capacities: { banquet: 500 } }, 500),
    ).toMatchObject({ "@type": "MeetingRoom", "maximumAttendeeCapacity": 500 });
    const list = buildStoreListLd("Directory", [{ name: "Aeon", lot: "L1.22" }]);
    expect(list).toMatchObject({
      "@type": "ItemList",
      "itemListElement": [{ position: 1, item: { "@type": "Store", "name": "Aeon" } }],
    });
  });
});

describe("helpers", () => {
  it("writes JSON no value can escape from", () => {
    expect(jsonForScript({ a: "</script><b>" })).toBe(String.raw`{"a":"\u003c/script>\u003cb>"}`);
    expect(jsonForScript("a\u2028b\u2029c")).toBe(String.raw`"a\u2028b\u2029c"`);
  });

  it("builds absolute URLs", () => {
    expect(originOf("https", "example.com", 443)).toBe("https://example.com");
    expect(originOf("http", "localhost", 8080)).toBe("http://localhost:8080");
    expect(absolute("https://example.com", "/a.html")).toBe("https://example.com/a.html");
    expect(absolute("https://example.com", "https://other/x")).toBe("https://other/x");
  });
});
