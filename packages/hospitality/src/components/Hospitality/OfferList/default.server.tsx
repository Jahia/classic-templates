import { getNodesByJCRQuery, jahiaComponent } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import { today } from "../../../lib/format.js";
import { offerEntry } from "../../../lib/hospitality.js";
import { useT } from "../../../lib/i18n.js";
import { languageTag } from "../../../lib/locale.js";
import { FETCH_LIMIT, buildListQuery } from "../../../lib/query.js";
import { kindFilter, maxItems, offerSort, selectOffers } from "../../../lib/select.js";
import { CardList, useListStart } from "../shared/CardList.js";
import type { Props } from "./types.js";

/**
 * An offer list: the offers found under the start node, translated into the page's language, of
 * the kind and for the property chosen, on sale today, sorted, limited, rendered as cards. Kind,
 * property, sale state and sort are applied in code (lib/select.ts). The list depends on today's
 * date (offers enter and leave it): its cache expires after an hour.
 */
jahiaComponent(
  {
    componentType: "view",
    nodeType: "cths:offerList",
    displayName: "Offer list",
    properties: { "cache.expiration": "3600" },
  },
  (props: Props, { jcrSession, currentResource }) => {
    const t = useT();
    const { start, missing, propertyId } = useListStart(props);
    const locale = currentResource.getLocale();
    let items: JCRNodeWrapper[] = [];
    let summary = "";
    if (!missing) {
      const rows = getNodesByJCRQuery(
        jcrSession,
        buildListQuery("cths:offer", start.getPath()),
        FETCH_LIMIT,
      );
      const translated = rows.filter((node) => node.hasI18N(locale as never));
      const selection = selectOffers(translated.map(offerEntry), {
        kind: kindFilter(props.kind),
        propertyId,
        sort: offerSort(props.sort),
        max: maxItems(props.maxItems),
        day: today(),
        compare: new Intl.Collator(languageTag(locale)).compare,
      });
      items = selection.items.map((entry) => entry.node);
      summary = t("list.offerSummary", {
        shown: items.length,
        found: rows.length,
        ended: selection.ended,
        upcoming: selection.upcoming,
        filtered: selection.filtered,
        untranslated: rows.length - translated.length,
      });
    }
    return (
      <CardList
        props={props}
        items={items}
        testId="cths-offer-list"
        summary={summary}
        missing={missing}
      />
    );
  },
);
