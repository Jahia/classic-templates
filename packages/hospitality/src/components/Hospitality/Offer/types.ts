import type { OfferKind } from "../../../lib/select.js";

export interface Props {
  "jcr:title"?: string;
  "kind"?: OfferKind;
  "teaser"?: string;
  "body"?: string;
  "saleStarts"?: string;
  "saleEnds"?: string;
  "validFrom"?: string;
  "validTo"?: string;
  "terms"?: string;
  "price"?: number;
  "currency"?: string;
  "priceNote"?: string;
  "ctaLabel"?: string;
  "j:linkType"?: "none" | "internal" | "external";
}
