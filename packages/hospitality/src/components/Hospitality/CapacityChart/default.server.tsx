import { getNodesByJCRQuery, jahiaComponent } from "@jahia/javascript-modules-library";
import { formatNumber } from "../../../lib/format.js";
import { itemProperty, readCapacities } from "../../../lib/hospitality.js";
import { RAW, useT } from "../../../lib/i18n.js";
import { JsonLd, useAbsoluteUrl } from "../../../lib/JsonLd.js";
import { languageTag } from "../../../lib/locale.js";
import { readNumber, readString } from "../../../lib/props.js";
import { FETCH_LIMIT, buildListQuery } from "../../../lib/query.js";
import shared from "../../../lib/shared.module.css";
import { buildMeetingRoomLd, buildRoomListLd } from "../../../lib/schema.js";
import { factsInUse, layoutsInUse, maxCapacity, selectByProperty } from "../../../lib/select.js";
import { CardList, type ListProps, useListStart } from "../shared/CardList.js";
import chart from "./chart.module.css";

/**
 * A capacity chart: the function rooms found under the start node (of the property chosen), A to Z,
 * in one table with a row per room and a column per fact or seating layout that at least one room fills.
 * The table scrolls sideways on a narrow screen, in a focusable box so the keyboard can scroll it (Safari
 * does not focus a scroller itself); its caption names what the figures are. The rooms
 * are also one schema.org ItemList of MeetingRooms, each with its largest capacity.
 */
jahiaComponent(
  { componentType: "view", nodeType: "cths:capacityChart", displayName: "Capacity chart" },
  (props: ListProps, { jcrSession, currentResource, currentNode, renderContext }) => {
    const t = useT();
    const toAbsolute = useAbsoluteUrl();
    const { start, missing, propertyId } = useListStart(props);
    const locale = currentResource.getLocale();
    const language = languageTag(locale);
    const rows = missing
      ? []
      : getNodesByJCRQuery(
          jcrSession,
          buildListQuery("cths:functionRoom", start.getPath()),
          FETCH_LIMIT,
        );
    const translated = rows.filter((node) => node.hasI18N(locale as never));
    const rooms = selectByProperty(
      translated.map((node) => {
        const property = itemProperty(node, renderContext);
        return {
          node,
          title: readString(node, "jcr:title"),
          area: readNumber(node, "area"),
          dimensions: readString(node, "dimensions"),
          capacities: readCapacities(node),
          property,
          propertyId: property?.node.getIdentifier(),
        };
      }),
      { propertyId, compare: new Intl.Collator(language).compare },
    );
    const layouts = layoutsInUse(rooms);
    const facts = factsInUse(rooms);
    const id = `cths-capacity-${currentNode.getIdentifier()}`;
    return (
      <CardList
        props={props}
        items={rooms.map((room) => room.node)}
        testId="cths-capacity-chart"
        summary={t("list.roomSummary", {
          shown: rooms.length,
          untranslated: rows.length - translated.length,
        })}
        missing={missing}
      >
        <section
          className={chart.scroll}
          aria-labelledby={id}
          tabIndex={0} // NOSONAR (S6845): a scroller the keyboard must reach, axe scrollable-region-focusable
        >
          <table className={chart.table}>
            <caption id={id}>{t("chart.caption")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("chart.room")}</th>
                {facts.area && <th scope="col">{t("functionRoom.area")}</th>}
                {facts.dimensions && <th scope="col">{t("functionRoom.dimensions")}</th>}
                {layouts.map((layout) => (
                  <th scope="col" key={layout}>
                    {t(`layout.${layout}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => {
                const area = formatNumber(room.area, language);
                return (
                  <tr key={room.node.getIdentifier()}>
                    <th scope="row">{room.title}</th>
                    {facts.area && (
                      <td>{area ? t("functionRoom.areaValue", { area, ...RAW }) : ""}</td>
                    )}
                    {facts.dimensions && <td>{room.dimensions ?? ""}</td>}
                    {layouts.map((layout) => {
                      const value = room.capacities[layout];
                      return (
                        <td key={layout}>
                          {value ? (
                            formatNumber(value, language)
                          ) : (
                            <>
                              <span aria-hidden="true">-</span>
                              <span className={shared.visuallyHidden}>{t("chart.none")}</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <JsonLd
          data={buildRoomListLd(
            props["jcr:title"],
            rooms.map((room) =>
              buildMeetingRoomLd(
                { name: room.title ?? "", area: room.area, capacities: room.capacities },
                maxCapacity(room.capacities),
                room.property && {
                  url: toAbsolute(room.property.url),
                  name: room.property.title,
                  kind: room.property.kind,
                },
              ),
            ),
          )}
        />
      </CardList>
    );
  },
);
