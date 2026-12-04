import { jahiaComponent } from "@jahia/javascript-modules-library";
import type { Props } from "./types.js";
import { OfferCard, OfferCompact, OfferFull } from "./views.js";

/** Whether an offer is on sale depends on today's date: every view expires after an hour. */
const CACHE = { "cache.expiration": "3600" };

const card = (props: Props) => <OfferCard props={props} />;
jahiaComponent(
  { componentType: "view", nodeType: "cths:offer", displayName: "Card", properties: CACHE },
  card,
);
jahiaComponent(
  {
    componentType: "view",
    nodeType: "cths:offer",
    name: "card",
    displayName: "Card",
    properties: CACHE,
  },
  card,
);
jahiaComponent(
  {
    componentType: "view",
    nodeType: "cths:offer",
    name: "compact",
    displayName: "Compact",
    properties: CACHE,
  },
  (props: Props) => <OfferCompact props={props} />,
);
jahiaComponent(
  {
    componentType: "view",
    nodeType: "cths:offer",
    name: "fullPage",
    displayName: "Full page",
    properties: CACHE,
  },
  (props: Props) => <OfferFull props={props} />,
);
