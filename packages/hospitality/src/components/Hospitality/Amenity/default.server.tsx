import { jahiaComponent } from "@jahia/javascript-modules-library";
import { Untitled } from "../shared/Untitled.js";
import type { Props } from "./types.js";

jahiaComponent(
  { componentType: "view", nodeType: "cths:amenity", displayName: "Amenity" },
  (props: Props) =>
    props["jcr:title"] ? (
      <span data-testid="cths-amenity">{props["jcr:title"]}</span>
    ) : (
      <Untitled />
    ),
);
