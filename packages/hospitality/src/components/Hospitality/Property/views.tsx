import { buildNodeUrl, useServerContext } from "@jahia/javascript-modules-library";
import { Cta } from "../../../lib/Cta.js";
import { countryName, formatNumber, formatTime } from "../../../lib/format.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { amenityNames } from "../../../lib/hospitality.js";
import { useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { languageTag } from "../../../lib/locale.js";
import { readReference } from "../../../lib/props.js";
import { resolveLink } from "../../../lib/resolveLink.js";
import { RichText } from "../../../lib/RichText.js";
import { buildPropertyLd } from "../../../lib/schema.js";
import { Styles } from "../../../lib/Styles.js";
import { Amenities } from "../shared/Amenities.js";
import cards from "../shared/cards.module.css";
import { Email, Phone } from "../shared/Contact.js";
import { Facts } from "../shared/Facts.js";
import page from "../shared/page.module.css";
import { Untitled } from "../shared/Untitled.js";
import type { PropertyKind, Props } from "./types.js";

const KINDS = new Set<PropertyKind>([
  "hotel",
  "resort",
  "residence",
  "golfResort",
  "mall",
  "venue",
  "other",
]);

const useProperty = (props: Props) => {
  const t = useT();
  const { currentNode, renderContext, currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  const kind = props.kind && KINDS.has(props.kind) ? t(`propertyKind.${props.kind}`) : undefined;
  const stars =
    props.starRating && props.starRating >= 1 && props.starRating <= 5
      ? t("property.stars", { count: props.starRating })
      : undefined;
  const country = countryName(props.country, language);
  const street = [props.streetAddress, [props.postalCode, props.locality].filter(Boolean).join(" ")]
    .concat(props.addressRegion, country)
    .filter(Boolean);
  return { t, currentNode, renderContext, language, kind, stars, street };
};

export const PropertyFull = ({ props }: { props: Props }) => {
  const { t, currentNode, renderContext, language, kind, stars, street } = useProperty(props);
  const toAbsolute = useAbsoluteUrl();
  const title = props["jcr:title"];
  const id = currentNode.getIdentifier();
  const image = readReference(currentNode, "image");
  const amenities = amenityNames(currentNode, renderContext);
  const booking = resolveLink(currentNode).link;
  const url = toAbsolute(buildNodeUrl(currentNode));
  return (
    <article className={page.full} data-testid="cths-property-full">
      <Styles />
      <div className={page.top}>
        <header className={page.head}>
          {(kind || stars) && (
            <p className={page.kicker}>
              {kind && <span>{kind}</span>}
              {stars && <span>{stars}</span>}
            </p>
          )}
          {title ? <h1 className={page.title}>{title}</h1> : <Untitled />}
          {props.teaser && <p className={page.lead}>{props.teaser}</p>}
          <Cta node={currentNode} renderContext={renderContext} />
        </header>
        {image && (
          <figure className={page.figure}>
            <Image node={image} owner={currentNode} renderContext={renderContext} priority />
          </figure>
        )}
      </div>
      <section className={page.block} aria-labelledby={`cths-facts-${id}`}>
        <h2 id={`cths-facts-${id}`}>{t("property.facts")}</h2>
        <Facts
          className={page.facts}
          facts={[
            {
              key: "address",
              label: t("property.address"),
              value: street.length > 0 ? <address>{street.join(", ")}</address> : undefined,
            },
            {
              key: "phone",
              label: t("contact.phone"),
              value: props.telephone && <Phone value={props.telephone} />,
            },
            {
              key: "email",
              label: t("contact.email"),
              value: props.email && <Email value={props.email} />,
            },
            {
              key: "rooms",
              label: t("property.rooms"),
              value: formatNumber(props.roomCount, language),
            },
            {
              key: "checkIn",
              label: t("property.checkIn"),
              value: formatTime(props.checkInTime, language),
            },
            {
              key: "checkOut",
              label: t("property.checkOut"),
              value: formatTime(props.checkOutTime, language),
            },
          ]}
        />
      </section>
      <Amenities names={amenities} id={`cths-amenities-${id}`} />
      {props.body && (
        <div className={page.block}>
          <RichText html={props.body} headingLevel={2} />
        </div>
      )}
      {title && (
        <JsonLd
          data={buildPropertyLd({
            url,
            name: title,
            kind: props.kind,
            description: props.teaser,
            image: image ? toAbsolute(buildNodeUrl(image)) : undefined,
            telephone: props.telephone,
            email: props.email,
            starRating: props.starRating,
            roomCount: props.roomCount,
            streetAddress: props.streetAddress,
            postalCode: props.postalCode,
            locality: props.locality,
            region: props.addressRegion,
            country: props.country,
            latitude: props.latitude,
            longitude: props.longitude,
            checkInTime: props.checkInTime,
            checkOutTime: props.checkOutTime,
            amenities,
            bookingUrl: booking ? toAbsolute(booking.href) : undefined,
          })}
        />
      )}
    </article>
  );
};

export const PropertyCard = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, renderContext, kind, stars } = useProperty(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const image = readReference(currentNode, "image");
  const place = [props.locality, props.addressRegion].filter(Boolean).join(", ");
  return (
    <article className={cards.card} data-testid="cths-property-card">
      <Styles />
      {image && (
        <div className={cards.media}>
          <Image node={image} renderContext={renderContext} decorative />
        </div>
      )}
      <div className={cards.body}>
        {(kind || stars) && (
          <p className={cards.meta}>
            {kind && <span className={cards.kind}>{kind}</span>}
            {stars && <span>{stars}</span>}
          </p>
        )}
        <Heading level={level} className={cards.title}>
          <a className={cards.stretched} href={buildNodeUrl(currentNode)}>
            {title}
          </a>
        </Heading>
        {place && <p className={cards.meta}>{place}</p>}
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
      </div>
    </article>
  );
};

export const PropertyCompact = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, kind } = useProperty(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const place = [kind, props.locality].filter(Boolean).join(", ");
  return (
    <article className={cards.compact} data-testid="cths-property-compact">
      <Styles />
      <Heading level={level} className={cards.compactTitle}>
        <a href={buildNodeUrl(currentNode)}>{title}</a>
      </Heading>
      {place && <p className={cards.meta}>{place}</p>}
    </article>
  );
};
