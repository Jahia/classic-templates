import { buildNodeUrl, useServerContext } from "@jahia/javascript-modules-library";
import { Cta } from "../../../lib/Cta.js";
import { EditNote } from "../../../lib/EditNote.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { itemProperty, readServices } from "../../../lib/hospitality.js";
import { useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { readReference } from "../../../lib/props.js";
import { RichText } from "../../../lib/RichText.js";
import { buildOutletLd } from "../../../lib/schema.js";
import { Styles } from "../../../lib/Styles.js";
import cards from "../shared/cards.module.css";
import { Email, Phone } from "../shared/Contact.js";
import { Facts } from "../shared/Facts.js";
import { Hours } from "../shared/Hours.js";
import page from "../shared/page.module.css";
import { Untitled } from "../shared/Untitled.js";
import type { OutletKind, Props } from "./types.js";

const KINDS = new Set<OutletKind>(["restaurant", "cafe", "bar", "lounge", "spa", "other"]);

const useOutlet = (props: Props) => {
  const t = useT();
  const { currentNode, renderContext } = useServerContext();
  const kind = props.kind && KINDS.has(props.kind) ? t(`outletKind.${props.kind}`) : undefined;
  const property = itemProperty(currentNode, renderContext);
  const services = readServices(currentNode, renderContext);
  return { t, currentNode, renderContext, kind, property, services };
};

/**
 * The outlet's own page: kind and property as the kicker, its name as the page's `<h1>`, the
 * reservation call to action, the image, the facts (cuisine, location, contact), the opening hours
 * from its services, the description, and a schema.org Restaurant (or cafe, bar, spa) with
 * structured opening hours, inside its property.
 */
export const OutletFull = ({ props }: { props: Props }) => {
  const { t, currentNode, renderContext, kind, property, services } = useOutlet(props);
  const toAbsolute = useAbsoluteUrl();
  const title = props["jcr:title"];
  const id = currentNode.getIdentifier();
  const image = readReference(currentNode, "image");
  const hasHours = services.some((service) => service.opens && service.closes);
  return (
    <article className={page.full} data-testid="cths-outlet-full">
      <Styles />
      <div className={page.top}>
        <header className={page.head}>
          {(kind || property?.title) && (
            <p className={page.kicker}>
              {kind && <span>{kind}</span>}
              {property?.title && <a href={property.url}>{property.title}</a>}
            </p>
          )}
          {title ? <h1 className={page.title}>{title}</h1> : <Untitled />}
          {props.teaser && <p className={page.lead}>{props.teaser}</p>}
          <Facts
            className={page.facts}
            facts={[
              { key: "cuisine", label: t("outlet.cuisine"), value: props.cuisine },
              { key: "location", label: t("outlet.location"), value: props.location },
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
            ]}
          />
          <Cta node={currentNode} renderContext={renderContext} />
        </header>
        {image && (
          <figure className={page.figure}>
            <Image node={image} owner={currentNode} renderContext={renderContext} priority />
          </figure>
        )}
      </div>
      {(hasHours || props.hoursNote) && (
        <section className={page.block} aria-labelledby={`cths-hours-${id}`}>
          <h2 id={`cths-hours-${id}`}>{t("outlet.hours")}</h2>
          <Hours services={services} className={page.hours} />
          {props.hoursNote && <p>{props.hoursNote}</p>}
        </section>
      )}
      {!hasHours && (
        <EditNote level="hidden" testId="cths-outlet-no-services">
          {t("outlet.noServices")}
        </EditNote>
      )}
      {props.body && (
        <div className={page.block}>
          <RichText html={props.body} headingLevel={2} />
        </div>
      )}
      {title && (
        <JsonLd
          data={buildOutletLd({
            url: toAbsolute(buildNodeUrl(currentNode)),
            name: title,
            kind: props.kind,
            description: props.teaser,
            image: image ? toAbsolute(buildNodeUrl(image)) : undefined,
            cuisine: props.cuisine,
            telephone: props.telephone,
            email: props.email,
            hours: services,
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

/** An outlet card: image, kind and cuisine, linked name, teaser, location. */
export const OutletCard = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, renderContext, kind } = useOutlet(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const image = readReference(currentNode, "image");
  return (
    <article className={cards.card} data-testid="cths-outlet-card">
      <Styles />
      {image && (
        <div className={cards.media}>
          <Image node={image} renderContext={renderContext} decorative />
        </div>
      )}
      <div className={cards.body}>
        {(kind || props.cuisine) && (
          <p className={cards.meta}>
            {kind && <span className={cards.kind}>{kind}</span>}
            {props.cuisine && <span>{props.cuisine}</span>}
          </p>
        )}
        <Heading level={level} className={cards.title}>
          <a className={cards.stretched} href={buildNodeUrl(currentNode)}>
            {title}
          </a>
        </Heading>
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
        {props.location && <p className={cards.meta}>{props.location}</p>}
      </div>
    </article>
  );
};

/** A compact row: linked name, kind and location. */
export const OutletCompact = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const { currentNode, kind } = useOutlet(props);
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const meta = [kind, props.location].filter(Boolean).join(", ");
  return (
    <article className={cards.compact} data-testid="cths-outlet-compact">
      <Styles />
      <Heading level={level} className={cards.compactTitle}>
        <a href={buildNodeUrl(currentNode)}>{title}</a>
      </Heading>
      {meta && <p className={cards.meta}>{meta}</p>}
    </article>
  );
};
