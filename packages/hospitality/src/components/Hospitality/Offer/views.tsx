import { buildNodeUrl, useServerContext } from "@jahia/javascript-modules-library";
import { Cta } from "../../../lib/Cta.js";
import { EditNote } from "../../../lib/EditNote.js";
import { formatDate, isoDay, periodKind, today } from "../../../lib/format.js";
import { Heading, useParamHeadingLevel } from "../../../lib/Heading.js";
import { readReferences, toPropertyRef } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { Image } from "../../../lib/Image.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { languageTag } from "../../../lib/locale.js";
import { Price } from "../../../lib/Price.js";
import { readReference } from "../../../lib/props.js";
import { RichText } from "../../../lib/RichText.js";
import { buildOfferLd } from "../../../lib/schema.js";
import { offerKind, offerState } from "../../../lib/select.js";
import { Styles } from "../../../lib/Styles.js";
import cards from "../shared/cards.module.css";
import { type Fact, Facts } from "../shared/Facts.js";
import page from "../shared/page.module.css";
import { Untitled } from "../shared/Untitled.js";
import type { Props } from "./types.js";

/** Everything an offer view shows, in the page's language, and where the offer stands today. */
const useOffer = (props: Props, style: "medium" | "long") => {
  const t = useT();
  const { currentNode, renderContext, currentResource } = useServerContext();
  const language = languageTag(currentResource.getLocale());
  const kind = offerKind(props.kind);
  const properties = readReferences(currentNode, "properties").map((node) =>
    toPropertyRef(node, renderContext),
  );
  const outletNode = readReference(currentNode, "outlet");
  const outlet = outletNode ? toPropertyRef(outletNode, renderContext) : undefined;
  const state = offerState(props, today());
  const date = (iso?: string) =>
    isoDay(iso) && <time dateTime={isoDay(iso)}>{formatDate(iso, language, style)}</time>;
  const validity = periodKind(props.validFrom, props.validTo);
  const period =
    validity === "none"
      ? undefined
      : t(`offer.period.${validity}`, {
          from: formatDate(props.validFrom, language, style),
          to: formatDate(props.validTo, language, style),
          ...RAW,
        });
  const saleFact =
    state === "upcoming"
      ? { key: "sale", label: t("offer.onSaleFrom"), value: date(props.saleStarts) }
      : {
          key: "sale",
          label: state === "ended" ? t("offer.saleEnded") : t("offer.bookBy"),
          value: date(props.saleEnds),
        };
  const facts = [{ key: "valid", label: t("offer.valid"), value: period }, saleFact];
  return {
    t,
    currentNode,
    renderContext,
    kind: kind && t(`offerKind.${kind}`),
    properties,
    outlet,
    state,
    facts,
  };
};

/** Where the offer applies: its properties, and the outlet that serves it, as links. */
const placeFacts = ({ t, properties, outlet }: ReturnType<typeof useOffer>): Fact[] => {
  const named = properties.filter((property) => property.title);
  const facts: Fact[] = [];
  if (named.length > 0) {
    facts.push({
      key: "properties",
      label: t("offer.availableAt"),
      value: (
        <ul className={page.related}>
          {named.map((property) => (
            <li key={property.node.getIdentifier()}>
              <a href={property.url}>{property.title}</a>
            </li>
          ))}
        </ul>
      ),
    });
  }
  if (outlet?.title) {
    facts.push({
      key: "outlet",
      label: t("offer.servedAt"),
      value: <a href={outlet.url}>{outlet.title}</a>,
    });
  }
  return facts;
};

/** In edit mode, why visitors do not see this offer in lists today. */
const StateNote = ({ offer }: { offer: ReturnType<typeof useOffer> }) =>
  offer.state === "onSale" ? null : (
    <EditNote level="hidden" testId="cths-offer-state">
      {offer.t(`offer.editState.${offer.state}`)}
    </EditNote>
  );

/**
 * The offer's own page: its kind as the kicker, its title as the page's `<h1>`, a notice once the
 * offer has ended or before its sale opens (the page stays reachable from old links and search
 * results), the "from" price, the validity and sale dates, where it applies, the call to action
 * while it is on sale, the image, the description and the terms. A schema.org Offer tells the sale
 * period from the period of use.
 */
export const OfferFull = ({ props }: { props: Props }) => {
  const offer = useOffer(props, "long");
  const { t, currentNode, renderContext, kind, properties, state, facts } = offer;
  const toAbsolute = useAbsoluteUrl();
  const title = props["jcr:title"];
  const id = currentNode.getIdentifier();
  const image = readReference(currentNode, "image");
  return (
    <article className={page.full} data-testid="cths-offer-full" data-state={state}>
      <Styles />
      <div className={page.top}>
        <header className={page.head}>
          {kind && (
            <p className={page.kicker}>
              <span>{kind}</span>
            </p>
          )}
          {title ? <h1 className={page.title}>{title}</h1> : <Untitled />}
          {state !== "onSale" && (
            <p className={`${page.state} ${page.ended}`} role="status">
              {t(`offer.${state}`)}
            </p>
          )}
          {props.teaser && <p className={page.lead}>{props.teaser}</p>}
          <Price amount={props.price} currency={props.currency} note={props.priceNote} large />
          <Facts className={page.facts} facts={[...facts, ...placeFacts(offer)]} />
          {state === "onSale" && <Cta node={currentNode} renderContext={renderContext} />}
          <StateNote offer={offer} />
        </header>
        {image && (
          <figure className={page.figure}>
            <Image node={image} owner={currentNode} renderContext={renderContext} priority />
          </figure>
        )}
      </div>
      {props.body && (
        <div className={page.block}>
          <RichText html={props.body} headingLevel={2} />
        </div>
      )}
      {props.terms && (
        <section className={page.block} aria-labelledby={`cths-terms-${id}`}>
          <h2 id={`cths-terms-${id}`}>{t("offer.terms")}</h2>
          <RichText html={props.terms} headingLevel={3} />
        </section>
      )}
      {title && (
        <JsonLd
          data={buildOfferLd({
            url: toAbsolute(buildNodeUrl(currentNode)),
            name: title,
            description: props.teaser,
            image: image ? toAbsolute(buildNodeUrl(image)) : undefined,
            kind: props.kind,
            price: props.price,
            currency: props.currency,
            saleStarts: isoDay(props.saleStarts),
            saleEnds: isoDay(props.saleEnds),
            validFrom: isoDay(props.validFrom),
            validTo: isoDay(props.validTo),
            places: properties
              .filter((property) => property.title)
              .map((property) => ({
                url: toAbsolute(property.url),
                name: property.title,
                kind: property.kind,
              })),
          })}
        />
      )}
    </article>
  );
};

/** An offer card: image, kind and first property, linked title, teaser, price and dates. */
export const OfferCard = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const offer = useOffer(props, "medium");
  const { currentNode, renderContext, kind, properties, state, facts } = offer;
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  const image = readReference(currentNode, "image");
  const place = properties.map((property) => property.title).filter(Boolean)[0];
  return (
    <article className={cards.card} data-testid="cths-offer-card" data-state={state}>
      <Styles />
      {image && (
        <div className={cards.media}>
          <Image node={image} renderContext={renderContext} decorative />
        </div>
      )}
      <div className={cards.body}>
        {(kind || place) && (
          <p className={cards.meta}>
            {kind && <span className={cards.kind}>{kind}</span>}
            {place && <span>{place}</span>}
          </p>
        )}
        <Heading level={level} className={cards.title}>
          <a className={cards.stretched} href={buildNodeUrl(currentNode)}>
            {title}
          </a>
        </Heading>
        {props.teaser && <p className={cards.teaser}>{props.teaser}</p>}
        <Price amount={props.price} currency={props.currency} note={props.priceNote} />
        <Facts className={cards.facts} facts={facts} />
        <StateNote offer={offer} />
      </div>
    </article>
  );
};

/** A compact row: linked title, kind, price, last day of sale. */
export const OfferCompact = ({ props }: { props: Props }) => {
  const level = useParamHeadingLevel();
  const offer = useOffer(props, "medium");
  const { currentNode, kind, facts, state } = offer;
  const title = props["jcr:title"];
  if (!title) return <Untitled />;
  return (
    <article className={cards.compact} data-testid="cths-offer-compact" data-state={state}>
      <Styles />
      <Heading level={level} className={cards.compactTitle}>
        <a href={buildNodeUrl(currentNode)}>{title}</a>
      </Heading>
      {kind && <p className={cards.meta}>{kind}</p>}
      <Price amount={props.price} currency={props.currency} />
      <Facts className={cards.facts} facts={facts.filter((fact) => fact.key === "sale")} />
      <StateNote offer={offer} />
    </article>
  );
};
