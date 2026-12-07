# classic-hospitality: architecture, rules and gates

The module lives in `packages/hospitality`. It follows the template set's conventions (heading
policy, theming tokens, link and media mixins, rich-text sanitizer) and the contract classic-travel
has with it: read [`travel.md`](travel.md) and [`architecture.md`](architecture.md) too.

## Non-negotiables

1. Namespaces are `cths` (types) and `cthsmix` (mixins), URIs `http://www.jahia.org/classic-hospitality/{nt,mix}/1.0`. Never rename them once content exists.
2. classic-templates is a declared dependency: reuse its mixins (`ctplmix:listable`, `ctplmix:media`, `ctplmix:cta`, `ctplmix:sectionStyle`, `ctplmix:pageComponent`), never redeclare their fields.
3. No TypeScript import from classic-templates; helpers copied into `src/lib` are kept in step, as in classic-travel (`sanitize.ts` with the `cths-` prefixes).
4. Every fact a page shows is a structured field, and the item's JSON-LD is built from the same values (`src/lib/schema.ts`): never a date, an opening hour or a capacity in body text.
5. A store's sector is a Jahia category (`j:defaultCategory`), never a field (AIStartupKit rule 21).
6. Whether an offer is on sale depends on today: offer views and the offer list set `cache.expiration` 3600. Lists filter and sort in code (`src/lib/select.ts`, unit tested), not in JCR-SQL2.
7. Every visible string is contributed content or a key in `settings/locales` (en, fr, ms, same keys); every type and field has EN and FR labels and a tooltip.
8. Deploy after each change: `yarn build && yarn deploy` from `packages/hospitality`. Never `yarn dev` from an agent.

## Types

| Type                  | Supertypes (besides `jnt:content`)                                                                                                                                                                                 | Views                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `cths:property`       | `mix:title`, `jmix:mainResource`, `jmix:editorialContent`, `cthsmix:component`, `ctplmix:listable`, `ctplmix:media`, `ctplmix:cta`, `cthsmix:contact`, `cthsmix:amenities`                                         | default (card), card, compact, fullPage |
| `cths:amenity`        | `mix:title`, `jmix:editorialContent`, `cthsmix:component`                                                                                                                                                          | default                                 |
| `cths:roomType`       | as a property, with `cthsmix:price` and `cthsmix:ofProperty` instead of contact                                                                                                                                    | default (card), card, compact, fullPage |
| `cths:offer`          | `mix:title`, `jmix:mainResource`, `jmix:editorialContent`, `cthsmix:component`, `ctplmix:listable`, `ctplmix:media`, `ctplmix:cta`, `cthsmix:price`                                                                | default (card), card, compact, fullPage |
| `cths:outlet`         | `mix:title`, `jmix:mainResource`, `jmix:editorialContent`, `cthsmix:component`, `ctplmix:listable`, `ctplmix:media`, `ctplmix:cta`, `cthsmix:contact`, `cthsmix:ofProperty` (orderable, `+ * (cths:serviceHours)`) | default (card), card, compact, fullPage |
| `cths:serviceHours`   | `mix:title`                                                                                                                                                                                                        | default                                 |
| `cths:functionRoom`   | `mix:title`, `jmix:editorialContent`, `cthsmix:component`, `ctplmix:listable`, `ctplmix:media`, `cthsmix:ofProperty`                                                                                               | default (card), card                    |
| `cths:store`          | as a function room, with `ctplmix:cta` and `cthsmix:contact`                                                                                                                                                       | default (card), card                    |
| `cths:offerList`      | `mix:title`, `cthsmix:pageComponent`, `ctplmix:sectionStyle`, `ctplmix:cta`, `cthsmix:listScope`, `cthsmix:listSize`, `jmix:list`, `jmix:renderableList`, `jmix:cache`                                             | default                                 |
| `cths:capacityChart`  | same as the offer list, without `cthsmix:listSize`                                                                                                                                                                 | default                                 |
| `cths:storeDirectory` | same as the capacity chart, without `ctplmix:cta`                                                                                                                                                                  | default                                 |
| `cths:bookingBar`     | `mix:title`, `cthsmix:pageComponent`, `ctplmix:sectionStyle`                                                                                                                                                       | default                                 |
| `cths:locationMap`    | `mix:title`, `cthsmix:pageComponent`, `ctplmix:sectionStyle`                                                                                                                                                       | default                                 |

Mixins: `cthsmix:component` (> `ctplmix:component`), `cthsmix:pageComponent` (> `cthsmix:component`,
`ctplmix:pageComponent`), `cthsmix:price` (price, currency, priceNote), `cthsmix:contact`
(telephone, email), `cthsmix:amenities` (weak references to `cths:amenity`), `cthsmix:ofProperty`
(the property an item belongs to), `cthsmix:listScope` (startNode, property, noResultText),
`cthsmix:listSize` (maxItems).

## Decisions

- **Two periods on an offer.** Sale (`saleStarts`, `saleEnds`) and validity (`validFrom`,
  `validTo`): an offer is listed during its sale and never after its validity. In JSON-LD the sale
  is `validFrom` / `validThrough` and the validity `availabilityStarts` / `availabilityEnds`.
- **Entities point at each other.** A property's entity has the `@id` `<page URL>#place`; rooms,
  outlets, offers, meeting rooms and stores point at it (`containedInPlace`, `offeredBy`).
- **A list scope that does not resolve shows nothing live.** A start folder or a property that is
  set but deleted or unpublished is reported in edit mode and never widens the list to the site.
- **Seating layouts are fields, one per layout.** `cths:functionRoom` has a `long` per layout
  (theatre, classroom, banquet, cluster, reception, boardroom, hollowSquare, uShape), and `LAYOUTS`
  in `src/lib/select.ts` gives their order: the capacity chart's columns, the card's "up to" figure
  and the MeetingRoom's `maximumAttendeeCapacity` all read it. A new layout is a CND field, its
  `types.ts` entry, a `LAYOUTS` entry, EN and FR labels with a tooltip and a `layout.<name>` key in
  every locale file.
- **A map loads nothing before the visitor asks.** `cths:locationMap` reads the property's address,
  latitude and longitude (never its own copy) and renders them with a link to openstreetmap.org;
  `static/js/location-map.js` loads Leaflet from `static/vendor/leaflet` (copied from npm by
  `scripts/copy-leaflet.mjs` during `yarn build`, pinned in package.json, not committed) and the
  tiles only when "Show the map" is pressed. The provider's addresses are in `src/lib/osm.ts`, one
  place. No geocoding at render time: coordinates are fields, filled by the editor or a seeder.
- **Browser scripts, not islands.** The store directory and the booking bar are server-rendered
  and enhanced by `static/js/store-directory.js` and `static/js/booking-bar.js` (the travel tools
  pattern): the directory stays readable without JavaScript, the booking bar falls back to links.
  The booking bar follows only `http` and `https` targets.

## Gates

Those of the template set ([`gates.md`](gates.md)), run from `packages/hospitality`: `yarn build`,
`TZ=UTC yarn test:unit`, `yarn lint && yarn prettier --check .`, `yarn check:tokens`, the CND
check, deploy and `ACTIVE`, then `python3 scripts/seed-hospitality-test-site.py` and axe on its
pages in English and French.
