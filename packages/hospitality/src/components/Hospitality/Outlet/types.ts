export type OutletKind = "restaurant" | "cafe" | "bar" | "lounge" | "spa" | "other";

export interface Props {
  "jcr:title"?: string;
  "kind"?: OutletKind;
  "cuisine"?: string;
  "location"?: string;
  "teaser"?: string;
  "body"?: string;
  "hoursNote"?: string;
  "telephone"?: string;
  "email"?: string;
  "ctaLabel"?: string;
  "j:linkType"?: "none" | "internal" | "external";
}
