import { jahiaComponent } from "@jahia/javascript-modules-library";
import type { Props } from "./types.js";
import { RoomCard, RoomCompact, RoomFull } from "./views.js";

const card = (props: Props) => <RoomCard props={props} />;
jahiaComponent({ componentType: "view", nodeType: "cths:roomType", displayName: "Card" }, card);
jahiaComponent(
  { componentType: "view", nodeType: "cths:roomType", name: "card", displayName: "Card" },
  card,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:roomType", name: "compact", displayName: "Compact" },
  (props: Props) => <RoomCompact props={props} />,
);
jahiaComponent(
  { componentType: "view", nodeType: "cths:roomType", name: "fullPage", displayName: "Full page" },
  (props: Props) => <RoomFull props={props} />,
);
