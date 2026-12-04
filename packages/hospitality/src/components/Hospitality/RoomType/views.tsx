import { buildNodeUrl, useServerContext } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import { Cta } from "../../../lib/Cta.js";
import { formatNumber } from "../../../lib/format.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { amenityNames, itemProperty, readReferences } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { languageTag } from "../../../lib/locale.js";
import { Price } from "../../../lib/Price.js";
import { readReference } from "../../../lib/props.js";
import { RichText } from "../../../lib/RichText.js";
import { buildRoomLd } from "../../../lib/schema.js";
import { Styles } from "../../../lib/Styles.js";
import { Amenities } from "../shared/Amenities.js";
import cards from "../shared/cards.module.css";
import { Facts } from "../shared/Facts.js";
import page from "../shared/page.module.css";
import { Untitled } from "../shared/Untitled.js";
import type { Props } from "./types.js";

const useRoom = (props: Props) => {
  const t = useT();
  const { currentNode, renderContext, currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  const property = itemProperty(currentNode, renderContext);
  const size = formatNumber(props.size, language);
  const facts = [
    { key: "size", label: t("room.size"), value: size && t("room.sizeValue", { size, ...RAW }) },
    { key: "beds", label: t("room.beds"), value: props.beds },
    { key: "view", label: t("room.view"), value: props.roomView },
    {
      key: "occupancy",
      label: t("room.occupancy"),
      value:
        props.maxOccupancy && props.maxOccupancy > 0
          ? t("room.occupancyValue", { count: props.maxOccupancy })
          : undefined,
    },
  ];
  return { t, currentNode, renderContext, property, facts };
};

const PropertyKicker = ({ title, url }: { title?: string; url: string }) =>
  title ? <a href={url}>{title}</a> : null;

/**
 * The room type's own page: its property as the kicker, the room's name as the page's `<h1>`, the
 * "from" price, the booking call to action, the main image, the room facts, the amenities, the
 * description, the extra pictures, and a schema.org HotelRoom inside its hotel.
 */
export const RoomFull = ({ props }: { props: Props }) => {
  const { t, currentNode, renderContext, property, facts } = useRoom(props);
  const toAbsolute = useAbsoluteUrl();
  const title = props["jcr:title"];
  const id = currentNode.getIdentifier();
  const image = readReference(currentNode, "image");
  const gallery = readReferences(currentNode, "gallery");
  const amenities = amenityNames(currentNode, renderContext);
  const url = toAbsolute(buildNodeUrl(currentNode));
  return (
    <article className={page.full} data-testid="cths-room-full">
      <Styles />
      <div className={page.top}>
        <header className={page.head}>
          {property?.title && (
            <p className={page.kicker}>
              <PropertyKicker title={property.title} url={property.url} />
            </p>
          )}
          {title ? <h1 className={page.title}>{title}</h1> : <Untitled />}
          {props.teaser && <p className={page.lead}>{props.teaser}</p>}
          <Price amount={props.price} currency={props.currency} note={props.priceNote} large />
          <Cta node={currentNode} renderContext={renderContext} />
        </header>
        {image && (
          <figure className={page.figure}>
            <Image node={image} owner={currentNode} renderContext={renderContext} priority />
          </figure>
        )}
      </div>
      {facts.some((fact) => fact.value) && (
        <section className={page.block} aria-labelledby={`cths-room-facts-${id}`}>
          <h2 id={`cths-room-facts-${id}`}>{t("room.facts")}</h2>
          <Facts className={page.facts} facts={facts} />
        </section>
      )}
      <Amenities names={amenities} id={`cths-amenities-${id}`} />
      {props.body && (
        <div className={page.block}>
          <RichText html={props.body} headingLevel={2} />
        </div>
      )}
      {gallery.length > 0 && (
        <section className={page.block} aria-labelledby={`cths-gallery-${id}`}>
          <h2 id={`cths-gallery-${id}`}>{t("room.gallery")}</h2>
          <ul className={page.gallery} data-testid="cths-room-gallery">
            {gallery.map((picture: JCRNodeWrapper) => (
              <li key={picture.getIdentifier()}>
                <Image
                  node={picture}
                  renderContext={renderContext}
                  sizes={["(min-width: 48rem) 33vw", "100vw"]}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {title && (
        <JsonLd
          data={buildRoomLd({
            url,
            name: title,
            description: props.teaser,
            image: image ? toAbsolute(buildNodeUrl(image)) : undefined,
            size: props.size,
            beds: props.beds,
            maxOccupancy: props.maxOccupancy,
            amenities,
            price: props.price,
            currency: props.currency,
            property: property && {
              url: toAbsolute(property.url),
              name: property.title,
              kind: property.kind,
            },
          })}
        />
      )}
    </article>
  );
};

/** A room card: image, property, linked name, teaser, "from" price and the main facts. */
export const RoomCard = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, renderContext, property, facts } = useRoom(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const image = readReference(currentNode, "image");
  return (
    <article className={cards.card} data-testid="cths-room-card">
      <Styles />
      {image && (
        <div className={cards.media}>
          <Image node={image} renderContext={renderContext} decorative />
        </div>
      )}
      <div className={cards.body}>
        {property?.title && (
          <p className={cards.meta}>
            <span className={cards.kind}>{property.title}</span>
          </p>
        )}
        <Heading level={level} className={cards.title}>
          <a className={cards.stretched} href={buildNodeUrl(currentNode)}>
            {title}
          </a>
        </Heading>
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
        <Price amount={props.price} currency={props.currency} note={props.priceNote} />
        <Facts className={cards.facts} facts={facts.filter((fact) => fact.key !== "view")} />
      </div>
    </article>
  );
};

/** A compact row: linked name, property, "from" price. */
export const RoomCompact = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, property } = useRoom(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  return (
    <article className={cards.compact} data-testid="cths-room-compact">
      <Styles />
      <Heading level={level} className={cards.compactTitle}>
        <a href={buildNodeUrl(currentNode)}>{title}</a>
      </Heading>
      {property?.title && <p className={cards.meta}>{property.title}</p>}
      <Price amount={props.price} currency={props.currency} />
    </article>
  );
};
