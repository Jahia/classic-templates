/**
 * classic-templates' page shell writes the page's @graph (WebSite, Organization, WebPage,
 * BreadcrumbList) on every main resource: these builders add only the item the page is about, as
 * an entity pointing at that WebPage by its @id (the page URL). Every URL is absolute; only what the
 * page shows is described.
 */
import type { Capacities } from "./select.js";

type Json = Record<string, unknown>;

const compact = (object: Json): Json =>
  Object.fromEntries(
    Object.entries(object).filter(
      ([, value]) =>
        value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0),
    ),
  );

export interface PlaceRef {
  url: string;
  name?: string;
  kind?: string;
}

export interface AddressLd {
  streetAddress?: string;
  postalCode?: string;
  locality?: string;
  region?: string;
  country?: string;
}

export interface PropertyLd extends AddressLd {
  url: string;
  name: string;
  kind?: string;
  description?: string;
  image?: string;
  telephone?: string;
  email?: string;
  starRating?: number;
  roomCount?: number;
  latitude?: number;
  longitude?: number;
  checkInTime?: string;
  checkOutTime?: string;
  amenities: string[];
  bookingUrl?: string;
}

const PROPERTY_TYPES: Record<string, string> = {
  hotel: "Hotel",
  resort: "Resort",
  residence: "Accommodation",
  golfResort: "Resort",
  mall: "ShoppingCenter",
  venue: "EventVenue",
};

/** schema.org type of a property kind; LocalBusiness for anything else. */
export const propertyType = (kind?: string) => (kind && PROPERTY_TYPES[kind]) || "LocalBusiness";

const LODGING = new Set(["Hotel", "Resort", "Accommodation"]);

/** The @id of a property's entity, shared by the rooms, outlets and stores that point at it. */
export const placeId = (url: string) => `${url}#place`;

const address = (a: AddressLd) => {
  const value = compact({
    "@type": "PostalAddress",
    "streetAddress": a.streetAddress,
    "postalCode": a.postalCode,
    "addressLocality": a.locality,
    "addressRegion": a.region,
    "addressCountry": a.country,
  });
  return Object.keys(value).length > 1 ? value : undefined;
};

const amenityFeatures = (names: string[]) =>
  names.map((name) => ({ "@type": "LocationFeatureSpecification", name, "value": true }));

const containedIn = (place?: PlaceRef) =>
  place
    ? compact({ "@type": propertyType(place.kind), "@id": placeId(place.url), "name": place.name })
    : undefined;

const time = (value?: string) => (value ? `${value}:00` : undefined);

export const buildPropertyLd = (page: PropertyLd): Json => {
  const type = propertyType(page.kind);
  const lodging = LODGING.has(type);
  return compact({
    "@context": "https://schema.org",
    "@type": type,
    "@id": placeId(page.url),
    "name": page.name,
    "description": page.description,
    "url": page.url,
    "image": page.image ? [page.image] : undefined,
    "telephone": page.telephone,
    "email": page.email,
    "address": address(page),
    "geo":
      page.latitude !== undefined && page.longitude !== undefined
        ? { "@type": "GeoCoordinates", "latitude": page.latitude, "longitude": page.longitude }
        : undefined,
    "starRating": page.starRating
      ? { "@type": "Rating", "ratingValue": page.starRating }
      : undefined,
    "numberOfRooms": lodging ? page.roomCount : undefined,
    "checkinTime": lodging ? time(page.checkInTime) : undefined,
    "checkoutTime": lodging ? time(page.checkOutTime) : undefined,
    "amenityFeature": amenityFeatures(page.amenities),
    "potentialAction":
      lodging && page.bookingUrl
        ? { "@type": "ReserveAction", "target": page.bookingUrl }
        : undefined,
    "mainEntityOfPage": { "@id": page.url },
  });
};

export interface RoomLd {
  url: string;
  name: string;
  description?: string;
  image?: string;
  size?: number;
  beds?: string;
  maxOccupancy?: number;
  amenities: string[];
  price?: number;
  currency?: string;
  property?: PlaceRef;
}

export const buildRoomLd = (page: RoomLd): Json =>
  compact({
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    "@id": `${page.url}#room`,
    "name": page.name,
    "description": page.description,
    "url": page.url,
    "image": page.image ? [page.image] : undefined,
    "floorSize": page.size
      ? { "@type": "QuantitativeValue", "value": page.size, "unitCode": "MTK" }
      : undefined,
    "bed": page.beds,
    "occupancy": page.maxOccupancy
      ? { "@type": "QuantitativeValue", "maxValue": page.maxOccupancy }
      : undefined,
    "amenityFeature": amenityFeatures(page.amenities),
    "containedInPlace": containedIn(page.property),
    "offers":
      page.price !== undefined && page.currency
        ? { "@type": "Offer", "price": page.price, "priceCurrency": page.currency }
        : undefined,
    "mainEntityOfPage": { "@id": page.url },
  });

export interface OfferLd {
  url: string;
  name: string;
  description?: string;
  image?: string;
  kind?: string;
  price?: number;
  currency?: string;
  saleStarts?: string;
  saleEnds?: string;
  validFrom?: string;
  validTo?: string;
  places: PlaceRef[];
}

/**
 * schema.org's validFrom / validThrough are the sale period (when the price is available);
 * availabilityStarts / availabilityEnds the period the stay or the meal can take place.
 */
export const buildOfferLd = (page: OfferLd): Json =>
  compact({
    "@context": "https://schema.org",
    "@type": "Offer",
    "@id": `${page.url}#offer`,
    "name": page.name,
    "description": page.description,
    "url": page.url,
    "image": page.image ? [page.image] : undefined,
    "category": page.kind,
    "price": page.price,
    "priceCurrency": page.price === undefined ? undefined : page.currency,
    "validFrom": page.saleStarts,
    "validThrough": page.saleEnds,
    "availabilityStarts": page.validFrom,
    "availabilityEnds": page.validTo,
    "offeredBy": page.places.map(containedIn),
    "mainEntityOfPage": { "@id": page.url },
  });

export interface HoursLd {
  days: string[];
  opens?: string;
  closes?: string;
}

export interface OutletLd {
  url: string;
  name: string;
  kind?: string;
  description?: string;
  image?: string;
  cuisine?: string;
  telephone?: string;
  email?: string;
  hours: HoursLd[];
  property?: PlaceRef;
}

const OUTLET_TYPES: Record<string, string> = {
  restaurant: "Restaurant",
  cafe: "CafeOrCoffeeShop",
  bar: "BarOrPub",
  lounge: "BarOrPub",
  spa: "DaySpa",
};

const DAY_NAMES: Record<string, string> = {
  Mo: "Monday",
  Tu: "Tuesday",
  We: "Wednesday",
  Th: "Thursday",
  Fr: "Friday",
  Sa: "Saturday",
  Su: "Sunday",
};
const EVERY_DAY = Object.keys(DAY_NAMES);

const hoursSpecification = (hours: HoursLd[]) =>
  hours
    .filter((slot) => slot.opens && slot.closes)
    .map((slot) => ({
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": (slot.days.length > 0 ? slot.days : EVERY_DAY)
        .filter((day) => DAY_NAMES[day])
        .map((day) => `https://schema.org/${DAY_NAMES[day]}`),
      "opens": slot.opens,
      "closes": slot.closes,
    }));

export const buildOutletLd = (page: OutletLd): Json =>
  compact({
    "@context": "https://schema.org",
    "@type": (page.kind && OUTLET_TYPES[page.kind]) || "FoodEstablishment",
    "@id": `${page.url}#outlet`,
    "name": page.name,
    "description": page.description,
    "url": page.url,
    "image": page.image ? [page.image] : undefined,
    "servesCuisine": page.kind === "spa" ? undefined : page.cuisine,
    "telephone": page.telephone,
    "email": page.email,
    "openingHoursSpecification": hoursSpecification(page.hours),
    "containedInPlace": containedIn(page.property),
    "mainEntityOfPage": { "@id": page.url },
  });

export interface FunctionRoomLd {
  name: string;
  area?: number;
  capacities: Capacities;
}

/** A function room as a MeetingRoom, with its largest capacity: listed inside its chart's page. */
export const buildMeetingRoomLd = (room: FunctionRoomLd, max?: number, place?: PlaceRef): Json =>
  compact({
    "@type": "MeetingRoom",
    "name": room.name,
    "floorSize": room.area
      ? { "@type": "QuantitativeValue", "value": room.area, "unitCode": "MTK" }
      : undefined,
    "maximumAttendeeCapacity": max,
    "containedInPlace": containedIn(place),
  });

/** Function rooms of a capacity chart, as one ItemList entity. */
export const buildRoomListLd = (name: string | undefined, rooms: Json[]): Json =>
  compact({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": name,
    "itemListElement": rooms.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      item,
    })),
  });

export interface StoreLd {
  name: string;
  description?: string;
  telephone?: string;
  url?: string;
  logo?: string;
  floor?: string;
  lot?: string;
  hours?: string;
  property?: PlaceRef;
}

/** A mall's stores as one ItemList, each a Store contained in the mall. */
export const buildStoreListLd = (name: string | undefined, stores: StoreLd[]): Json =>
  compact({
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": name,
    "itemListElement": stores.map((store, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": compact({
        "@type": "Store",
        "name": store.name,
        "description": store.description,
        "telephone": store.telephone,
        "url": store.url,
        "logo": store.logo,
        "address": store.lot,
        "containedInPlace": containedIn(store.property),
      }),
    })),
  });

/**
 * JSON for a `<script type="application/ld+json">`: `<` is written `\u003c` (and the two
 * JavaScript line separators escaped), so no value can close the script element.
 */
export const jsonForScript = (data: unknown): string =>
  JSON.stringify(data)
    .replaceAll("<", String.raw`\u003c`)
    .replaceAll("\u2028", String.raw`\u2028`)
    .replaceAll("\u2029", String.raw`\u2029`);

/** scheme://host[:port] for absolute URLs, from the parts of the current request. */
export const originOf = (scheme: string, host: string, port: number): string => {
  const standard = (scheme === "https" && port === 443) || (scheme === "http" && port === 80);
  const portSuffix = standard || port <= 0 ? "" : `:${port}`;
  return `${scheme}://${host}${portSuffix}`;
};

/** An absolute URL: `url` as is when it already is one, else prefixed with `origin`. */
export const absolute = (origin: string, url: string) =>
  /^https?:\/\//.test(url) ? url : `${origin}${url}`;
