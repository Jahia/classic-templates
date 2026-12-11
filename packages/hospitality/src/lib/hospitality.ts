import { buildNodeUrl, server } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import type { RenderContext } from "org.jahia.services.render";
import { readNumber, readReference, readString } from "./props.js";
import { pathRegex } from "./query.js";
import type { Capacities, OfferEntry } from "./select.js";
import { LAYOUTS } from "./select.js";

/** Every node a multiple weakreference points at that resolves here (set, not deleted, published). */
export const readReferences = (node: JCRNodeWrapper, name: string): JCRNodeWrapper[] => {
  if (!node.hasProperty(name)) return [];
  const nodes: JCRNodeWrapper[] = [];
  for (const value of node.getProperty(name).getValues()) {
    try {
      const target = (value as unknown as { getNode(): JCRNodeWrapper | null }).getNode();
      if (target) nodes.push(target);
    } catch {
      // deleted, or not published in this workspace
    }
  }
  return nodes;
};

/** Every value of a multiple string property, empty values left out. */
export const readStrings = (node: JCRNodeWrapper, name: string): string[] => {
  if (!node.hasProperty(name)) return [];
  const property = node.getProperty(name);
  if (!property.isMultiple()) return [property.getString()].filter(Boolean);
  return [...property.getValues()].map((value) => value.getString()).filter(Boolean);
};

/** A long property read as a number, or undefined when absent or not positive. */
export const readCount = (node: JCRNodeWrapper, name: string): number | undefined => {
  const value = readNumber(node, name);
  return value !== undefined && value > 0 ? value : undefined;
};

/**
 * Titles of the amenities `node` picks, in its order. Each amenity is a cache dependency: renaming
 * or translating it in the shared list refreshes every room and property that shows it.
 */
export const amenityNames = (node: JCRNodeWrapper, renderContext: RenderContext): string[] =>
  readReferences(node, "amenities")
    .map((amenity) => {
      server.render.addCacheDependency({ node: amenity }, renderContext);
      return readString(amenity, "jcr:title");
    })
    .filter((name): name is string => Boolean(name));

/** A property as other items show it (a kicker link, a JSON-LD place). */
export interface PropertyRef {
  node: JCRNodeWrapper;
  title?: string;
  kind?: string;
  url: string;
}

export const toPropertyRef = (node: JCRNodeWrapper, renderContext: RenderContext): PropertyRef => {
  server.render.addCacheDependency({ node }, renderContext);
  return {
    node,
    title: readString(node, "jcr:title"),
    kind: readString(node, "kind"),
    url: buildNodeUrl(node),
  };
};

/** The property an item belongs to (cthsmix:ofProperty), when it resolves here. */
export const itemProperty = (
  node: JCRNodeWrapper,
  renderContext: RenderContext,
): PropertyRef | undefined => {
  const property = readReference(node, "property");
  return property ? toPropertyRef(property, renderContext) : undefined;
};

/** An offer as a list entry (lib/select.ts), with its node. */
export const offerEntry = (node: JCRNodeWrapper): OfferEntry & { node: JCRNodeWrapper } => ({
  id: node.getIdentifier(),
  node,
  title: readString(node, "jcr:title"),
  kind: readString(node, "kind"),
  price: readNumber(node, "price"),
  saleStarts: readString(node, "saleStarts"),
  saleEnds: readString(node, "saleEnds"),
  validFrom: readString(node, "validFrom"),
  validTo: readString(node, "validTo"),
  propertyIds: readReferences(node, "properties").map((property) => property.getIdentifier()),
});

/** Capacity of a function room for each seating layout it offers. */
export const readCapacities = (node: JCRNodeWrapper): Capacities => {
  const capacities: Capacities = {};
  for (const layout of LAYOUTS) {
    const value = readCount(node, layout);
    if (value !== undefined) capacities[layout] = value;
  }
  return capacities;
};

/** One service of an outlet (cths:serviceHours). */
export interface Service {
  id: string;
  title?: string;
  days: string[];
  opens?: string;
  closes?: string;
}

/**
 * The services of an outlet, in the editor's order. The outlet's views depend on everything under
 * it: adding, editing or reordering a service refreshes them.
 */
export const readServices = (outlet: JCRNodeWrapper, renderContext: RenderContext): Service[] => {
  server.render.addCacheDependency(
    { flushOnPathMatchingRegexp: `${pathRegex(outlet.getPath())}/.*` },
    renderContext,
  );
  const services: Service[] = [];
  for (const node of outlet.getNodes()) {
    if (!node.isNodeType("cths:serviceHours")) continue;
    services.push({
      id: node.getIdentifier(),
      title: readString(node, "jcr:title"),
      days: readStrings(node, "days"),
      opens: readString(node, "opens"),
      closes: readString(node, "closes"),
    });
  }
  return services;
};

/** Titles of the Jahia categories set on a node (j:defaultCategory), in the page's language. */
export const categoryNames = (node: JCRNodeWrapper): { id: string; title: string }[] =>
  readReferences(node, "j:defaultCategory")
    .map((category) => ({
      id: category.getIdentifier(),
      title: readString(category, "jcr:title") ?? category.getName(),
    }))
    .filter((category) => category.title);
