import {
  AddResources,
  Render,
  buildModuleFileUrl,
  buildNodeUrl,
  getNodesByJCRQuery,
  jahiaComponent,
} from "@jahia/javascript-modules-library";
import { Heading, useHeadingLevel } from "../../../lib/Heading.js";
import { categoryNames, itemProperty } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { innerLevel } from "../../../lib/level.js";
import { languageTag } from "../../../lib/locale.js";
import { readReference, readString } from "../../../lib/props.js";
import { FETCH_LIMIT, buildListQuery } from "../../../lib/query.js";
import { resolveLink } from "../../../lib/resolveLink.js";
import { buildStoreListLd } from "../../../lib/schema.js";
import { selectByProperty } from "../../../lib/select.js";
import cards from "../shared/cards.module.css";
import { CardList, type ListProps, useListStart } from "../shared/CardList.js";
import classes from "./directory.module.css";

/**
 * A mall's store directory: every store found under the start node (of the property chosen), A to
 * Z, each with its card view. The whole list is in the HTML, so search engines and AI crawlers read
 * the directory; static/js/store-directory.js then reveals the filters (sector, floor, name), hides
 * the stores that do not match and announces how many are left. Sectors are the stores' Jahia
 * categories. The stores are also one schema.org ItemList of Stores in the mall.
 */
jahiaComponent(
  { componentType: "view", nodeType: "cths:storeDirectory", displayName: "Store directory" },
  (props: ListProps, { jcrSession, currentResource, currentNode, renderContext }) => {
    const t = useT();
    const toAbsolute = useAbsoluteUrl();
    const level = useHeadingLevel(currentNode);
    const { start, missing, propertyId } = useListStart(props);
    const locale = currentResource.getLocale();
    const language = languageTag(locale);
    const compare = new Intl.Collator(language, { numeric: true }).compare;
    const rows = missing
      ? []
      : getNodesByJCRQuery(jcrSession, buildListQuery("cths:store", start.getPath()), FETCH_LIMIT);
    const translated = rows.filter((node) => node.hasI18N(locale as never));
    const stores = selectByProperty(
      translated.map((node) => {
        const property = itemProperty(node, renderContext);
        return {
          node,
          title: readString(node, "jcr:title"),
          floor: readString(node, "floor"),
          lot: readString(node, "lot"),
          sectors: categoryNames(node),
          property,
          propertyId: property?.node.getIdentifier(),
        };
      }),
      { propertyId, compare },
    );
    const sectors = [
      ...new Map(stores.flatMap((store) => store.sectors).map((s) => [s.id, s.title])),
    ].sort((a, b) => compare(a[1], b[1]));
    const floors = [...new Set(stores.map((store) => store.floor).filter(Boolean))] as string[];
    floors.sort(compare);
    const id = `cths-directory-${currentNode.getIdentifier()}`;
    const itemLevel = innerLevel(level, Boolean(props["jcr:title"]));
    const isEdit = renderContext.isEditMode();
    return (
      <CardList
        props={props}
        items={stores.map((store) => store.node)}
        testId="cths-store-directory"
        summary={t("list.storeSummary", {
          shown: stores.length,
          untranslated: rows.length - translated.length,
        })}
        missing={missing}
      >
        <div data-cths-directory="" data-testid="cths-store-directory-root">
          <form
            className={classes.filters}
            role="search"
            aria-labelledby={`${id}-filters`}
            hidden
            data-cths-directory-filters=""
          >
            <Heading level={itemLevel} id={`${id}-filters`} className={classes.title}>
              {t("directory.filters")}
            </Heading>
            {sectors.length > 0 && (
              <p className={classes.field}>
                <label htmlFor={`${id}-sector`}>{t("directory.category")}</label>
                <select id={`${id}-sector`} name="sector">
                  <option value="">{t("directory.allCategories")}</option>
                  {sectors.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </p>
            )}
            {floors.length > 1 && (
              <p className={classes.field}>
                <label htmlFor={`${id}-floor`}>{t("directory.floor")}</label>
                <select id={`${id}-floor`} name="floor">
                  <option value="">{t("directory.allFloors")}</option>
                  {floors.map((floor) => (
                    <option key={floor} value={floor}>
                      {floor}
                    </option>
                  ))}
                </select>
              </p>
            )}
            <p className={classes.field}>
              <label htmlFor={`${id}-name`}>{t("directory.name")}</label>
              <input id={`${id}-name`} name="name" type="search" autoComplete="off" />
            </p>
            <p className={classes.field}>
              <button type="reset" className={classes.reset}>
                {t("directory.reset")}
              </button>
            </p>
            <p
              className={classes.count}
              aria-live="polite"
              data-cths-directory-count=""
              data-language={language}
              data-one={t("directory.count_one", { replace: { count: "{n}" }, ...RAW })}
              data-other={t("directory.count_other", { replace: { count: "{n}" }, ...RAW })}
            />
          </form>
          <ul className={cards.grid}>
            {stores.map((store) => (
              <li
                key={store.node.getIdentifier()}
                data-sectors={store.sectors.map((sector) => sector.id).join(" ")}
                data-floor={store.floor ?? ""}
                data-name={store.title?.toLocaleLowerCase(language)}
              >
                <Render
                  node={store.node}
                  view="card"
                  parameters={{ headingLevel: String(itemLevel) }}
                />
              </li>
            ))}
          </ul>
          <p className={cards.empty} hidden data-cths-directory-none="">
            {t("directory.none")}
          </p>
        </div>
        <JsonLd
          data={buildStoreListLd(
            props["jcr:title"],
            stores.map((store) => {
              const logo = readReference(store.node, "image");
              const site = resolveLink(store.node).link?.href;
              return {
                name: store.title ?? "",
                description: readString(store.node, "teaser"),
                telephone: readString(store.node, "telephone"),
                url: site ? toAbsolute(site) : undefined,
                logo: logo ? toAbsolute(buildNodeUrl(logo)) : undefined,
                lot: [store.floor, store.lot].filter(Boolean).join(", "),
                property: store.property && {
                  url: toAbsolute(store.property.url),
                  name: store.property.title,
                  kind: store.property.kind,
                },
              };
            }),
          )}
        />
        {!isEdit && (
          <AddResources
            type="javascript"
            resources={buildModuleFileUrl("static/js/store-directory.js")}
            key="cths-store-directory"
          />
        )}
      </CardList>
    );
  },
);
