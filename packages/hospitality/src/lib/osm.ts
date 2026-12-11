/** The map provider of the location map: OpenStreetMap's own tile server and pages. */
export const OSM = {
  tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  copyright: "https://www.openstreetmap.org/copyright",
  site: "https://www.openstreetmap.org/",
  maxZoom: 19,
} as const;

export const DEFAULT_ZOOM = 16;

export interface Position {
  latitude: number;
  longitude: number;
}

/** A position when both coordinates are set and in range, else undefined. */
export const toPosition = (latitude?: number, longitude?: number): Position | undefined => {
  if (latitude === undefined || longitude === undefined) return undefined;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return undefined;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;
  return { latitude, longitude };
};

/** A whole zoom level between 3 (a region) and the tile server's closest. */
export const toZoom = (zoom?: number): number =>
  zoom !== undefined && Number.isFinite(zoom)
    ? Math.min(OSM.maxZoom, Math.max(3, Math.round(zoom)))
    : DEFAULT_ZOOM;

/** The position on openstreetmap.org, with a marker, at that zoom. */
export const osmPageUrl = ({ latitude, longitude }: Position, zoom: number): string =>
  `${OSM.site}?mlat=${latitude}&mlon=${longitude}#map=${zoom}/${latitude}/${longitude}`;
