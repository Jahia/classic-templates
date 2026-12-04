import { jahiaComponent } from "@jahia/javascript-modules-library";
import type { Props } from "./types.js";
import { PropertyCard, PropertyCompact, PropertyFull } from "./views.js";

const card = (props: Props) => <PropertyCard props={props} />;
jahiaComponent({ componentType: "view", nodeType: "cths:property", displayName: "Card" }, card);
jahiaComponent(
  { componentType: "view", nodeType: "cths:property", name: "card", displayName: "Card" },
  card,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:property", name: "compact", displayName: "Compact" },
  (props: Props) => <PropertyCompact props={props} />,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:property", name: "fullPage", displayName: "Full page" },
  (props: Props) => <PropertyFull props={props} />,
);
