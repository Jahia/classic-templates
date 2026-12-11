import { jahiaComponent, useServerContext } from "@jahia/javascript-modules-library";
import { formatNumber } from "../../../lib/format.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { itemProperty, readCapacities } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { languageTag } from "../../../lib/locale.js";
import { readReference } from "../../../lib/props.js";
import { maxCapacity } from "../../../lib/select.js";
import { Styles } from "../../../lib/Styles.js";
import cards from "../shared/cards.module.css";
import { Facts } from "../shared/Facts.js";
import { Untitled } from "../shared/Untitled.js";
import type { Props } from "./types.js";

/**
 * A function room as a card (a content list, a column): image, property, name, teaser, then area,
 * dimensions, location and the largest capacity. A function room has no page of its own: the card
 * has no link, and the capacity chart compares every room.
 */
const FunctionRoomCard = ({ props }: { props: Props }) => {
  const t = useT();
  const level = useParamHeadingLevel();
  const { currentNode, renderContext, currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const property = itemProperty(currentNode, renderContext);
  const image = readReference(currentNode, "image");
  const area = formatNumber(props.area, language);
  const max = maxCapacity(readCapacities(currentNode));
  return (
    <article className={cards.card} data-testid="cths-function-room-card">
      <Styles />
      {image && (
        <div className={cards.media}>
          <Image node={image} owner={currentNode} renderContext={renderContext} />
        </div>
      )}
      <div className={cards.body}>
        {property?.title && (
          <p className={cards.meta}>
            <span className={cards.kind}>{property.title}</span>
          </p>
        )}
        <Heading level={level} className={cards.title}>
          {title}
        </Heading>
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
        <Facts
          className={cards.facts}
          facts={[
            {
              key: "area",
              label: t("functionRoom.area"),
              value: area && t("functionRoom.areaValue", { area, ...RAW }),
            },
            { key: "dimensions", label: t("functionRoom.dimensions"), value: props.dimensions },
            { key: "location", label: t("functionRoom.location"), value: props.location },
            {
              key: "capacity",
              label: t("functionRoom.capacity"),
              value: max && t("functionRoom.upTo", { count: max }),
            },
          ]}
        />
      </div>
    </article>
  );
};

const card = (props: Props) => <FunctionRoomCard props={props} />;
jahiaComponent({ componentType: "view", nodeType: "cths:functionRoom", displayName: "Card" }, card);
jahiaComponent(
  { componentType: "view", nodeType: "cths:functionRoom", name: "card", displayName: "Card" },
  card,
);
