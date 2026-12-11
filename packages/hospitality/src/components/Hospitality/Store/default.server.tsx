import { jahiaComponent, useServerContext } from "@jahia/javascript-modules-library";
import { Cta } from "../../../lib/Cta.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { categoryNames } from "../../../lib/hospitality.js";
import { useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { readReference } from "../../../lib/props.js";
import { Styles } from "../../../lib/Styles.js";
import cards from "../shared/cards.module.css";
import { Phone } from "../shared/Contact.js";
import { Facts } from "../shared/Facts.js";
import { Untitled } from "../shared/Untitled.js";
import type { Props } from "./types.js";

/**
 * A store as a card (the store directory, a content list): its logo (alt text from the media
 * library, as the logo names the brand), its sectors (Jahia categories), its name, teaser, floor and
 * lot, hours and telephone, and its own website as the call to action. A store has no page of its
 * own: the name is not a link.
 */
const StoreCard = ({ props }: { props: Props }) => {
  const t = useT();
  const level = useParamHeadingLevel();
  const { currentNode, renderContext } = useServerContext();
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const logo = readReference(currentNode, "image");
  const sectors = categoryNames(currentNode).map((category) => category.title);
  return (
    <article className={cards.card} data-testid="cths-store-card">
      <Styles />
      {logo && (
        <div className={cards.logo}>
          <Image node={logo} owner={currentNode} renderContext={renderContext} />
        </div>
      )}
      <div className={cards.body}>
        {sectors.length > 0 && (
          <p className={cards.meta}>
            <span className={cards.kind}>{sectors.join(", ")}</span>
          </p>
        )}
        <Heading level={level} className={cards.title}>
          {title}
        </Heading>
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
        <Facts
          className={cards.facts}
          facts={[
            { key: "floor", label: t("store.floor"), value: props.floor },
            { key: "lot", label: t("store.lot"), value: props.lot },
            { key: "hours", label: t("store.hours"), value: props.hours },
            {
              key: "phone",
              label: t("contact.phone"),
              value: props.telephone && <Phone value={props.telephone} />,
            },
          ]}
        />
        <Cta node={currentNode} renderContext={renderContext} variant="secondary" />
      </div>
    </article>
  );
};

const card = (props: Props) => <StoreCard props={props} />;
jahiaComponent({ componentType: "view", nodeType: "cths:store", displayName: "Card" }, card);
jahiaComponent(
  { componentType: "view", nodeType: "cths:store", name: "card", displayName: "Card" },
  card,
);
