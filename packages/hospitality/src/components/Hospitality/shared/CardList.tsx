import { Render, server, useServerContext } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import type { ReactNode } from "react";
import { Cta } from "../../../lib/Cta.js";
import { EditNote } from "../../../lib/EditNote.js";
import { Heading, useHeadingLevel } from "../../../lib/Heading.js";
import { innerLevel } from "../../../lib/level.js";
import { useT } from "../../../lib/i18n.js";
import { pathRegex } from "../../../lib/query.js";
import { Section } from "../../../lib/Section.js";
import { Styles } from "../../../lib/Styles.js";
import cards from "./cards.module.css";

/** Fields of cthsmix:listScope and cthsmix:listSize, plus the section's title, surface and call to action. */
export interface ListProps {
  "jcr:title"?: string;
  "startNode"?: JCRNodeWrapper;
  "property"?: JCRNodeWrapper;
  "maxItems"?: number;
  "noResultText"?: string;
  "ctplSurface"?: "default" | "sunken" | "accent";
  "ctaLabel"?: string;
  "j:linkType"?: "none" | "internal" | "external";
}

/** Which scope field is set but does not resolve here. */
export type Missing = "start" | "property";

/**
 * Where a list looks: its start node, or the whole site when none is set, and the property it keeps.
 * A start node or a property that is set but does not resolve (deleted, not yet published) is
 * reported as missing: the list then shows nothing on the live site rather than silently widening.
 * The list depends on everything under its start node and on its property: adding, editing or
 * publishing an item there refreshes it.
 */
export const useListStart = (props: ListProps) => {
  const { currentNode, renderContext } = useServerContext();
  const start: JCRNodeWrapper = props.startNode ?? renderContext.getSite();
  let missing: Missing | undefined;
  if (!props.startNode && currentNode.hasProperty("startNode")) missing = "start";
  else if (!props.property && currentNode.hasProperty("property")) missing = "property";
  if (!missing) {
    server.render.addCacheDependency(
      { flushOnPathMatchingRegexp: `${pathRegex(start.getPath())}(/.*)?` },
      renderContext,
    );
    if (props.property) server.render.addCacheDependency({ node: props.property }, renderContext);
  }
  return { start, missing, propertyId: props.property?.getIdentifier() };
};

/**
 * The section around a list: optional heading (h2, or h3 inside a titled column or free
 * zone), an edit-mode summary, the items rendered with their card view (one heading level below
 * the section's), the text shown when nothing matches, and the "see all" call to action. Nothing
 * on the live site when the list is empty and has no text for that case.
 */
export const CardList = ({
  props,
  items,
  testId,
  summary,
  missing,
  children,
}: {
  props: ListProps;
  items: JCRNodeWrapper[];
  testId: string;
  /** What the list shows in place of the card grid (a table, an island); the cards when unset. */
  children?: ReactNode;
  summary: ReactNode;
  missing?: Missing;
}) => {
  const t = useT();
  const { currentNode, renderContext } = useServerContext();
  const level = useHeadingLevel(currentNode);
  const isEdit = renderContext.isEditMode();
  if (!isEdit && (missing || (items.length === 0 && !props.noResultText))) return null;
  const title = props["jcr:title"];
  const headingId = `${testId}-${currentNode.getIdentifier()}`;
  return (
    <Section surface={props.ctplSurface} testId={testId} labelledBy={title ? headingId : undefined}>
      <Styles />
      <div className="ctpl-container">
        {title && (
          <Heading level={level} id={headingId}>
            {title}
          </Heading>
        )}
        <EditNote level="info" className={cards.panel} testId={`${testId}-summary`}>
          {missing ? t(`list.${missing}Missing`) : summary}
        </EditNote>
        {items.length > 0 && children}
        {items.length > 0 && !children && (
          <ul className={cards.grid}>
            {items.map((item) => (
              <li key={item.getIdentifier()}>
                <Render
                  node={item}
                  view="card"
                  parameters={{ headingLevel: String(innerLevel(level, Boolean(title))) }}
                />
              </li>
            ))}
          </ul>
        )}
        {items.length === 0 && (
          <p className={cards.empty}>{props.noResultText || t("list.empty")}</p>
        )}
        <Cta node={currentNode} renderContext={renderContext} variant="secondary" />
      </div>
    </Section>
  );
};
