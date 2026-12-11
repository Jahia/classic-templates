export type PropertyKind =
  "hotel" | "resort" | "residence" | "golfResort" | "mall" | "venue" | "other";

export interface Props {
  "jcr:title"?: string;
  "kind"?: PropertyKind;
  "teaser"?: string;
  "body"?: string;
  "starRating"?: number;
  "roomCount"?: number;
  "streetAddress"?: string;
  "postalCode"?: string;
  "locality"?: string;
  "addressRegion"?: string;
  "country"?: string;
  "latitude"?: number;
  "longitude"?: number;
  "checkInTime"?: string;
  "checkOutTime"?: string;
  "telephone"?: string;
  "email"?: string;
  "ctaLabel"?: string;
  "j:linkType"?: "none" | "internal" | "external";
}
