import { jahiaComponent } from "@jahia/javascript-modules-library";
import type { Props } from "./types.js";
import { OutletCard, OutletCompact, OutletFull } from "./views.js";

const card = (props: Props) => <OutletCard props={props} />;
jahiaComponent({ componentType: "view", nodeType: "cths:outlet", displayName: "Card" }, card);
jahiaComponent(
  { componentType: "view", nodeType: "cths:outlet", name: "card", displayName: "Card" },
  card,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:outlet", name: "compact", displayName: "Compact" },
  (props: Props) => <OutletCompact props={props} />,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:outlet", name: "fullPage", displayName: "Full page" },
  (props: Props) => <OutletFull props={props} />,
);
