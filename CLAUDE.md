# classic-templates

Monorepo of ten Jahia packages, one version (root `pom.xml`):

- `packages/template-set`: the classic-templates JavaScript template set (React 19, Vite),
  namespaces `ctpl` / `ctplmix`.
- `packages/travel`: classic-travel, a JavaScript module on the template set, namespaces `ctrv` /
  `ctrvmix`.
- `packages/media`: classic-media, a JavaScript module on the template set (stories, people,
  sessions, feeds, agenda), namespaces `ctmd` / `ctmdmix`.
- `packages/commerce`: classic-commerce, a JavaScript module on the template set (product views
  for the shopify-edp connector, product carousel, brand spotlight, gift offer, shop the look),
  namespaces `ctcm` / `ctcmmix`.
- `packages/hospitality`: classic-hospitality, a JavaScript module on the template set (properties,
  room types, offers, outlets with opening hours, function rooms, store directory, booking bar),
  namespaces `cths` / `cthsmix`.
- `packages/prepackaged-site`: the `classic-dev` demo site as a pre-packaged project, written by
  `scripts/export-prepackaged.py`.
- `packages/prepackaged-skylantern`: the `skylantern` airline demo site (template set and
  classic-travel) as a pre-packaged project, written by
  `scripts/export-prepackaged.py --site skylantern`.
- `packages/prepackaged-orvane-signal` and `packages/prepackaged-orvane-live`: the two sites of the
  fictional Orvane media group (template set, classic-media and the add-ons they show), written by
  `scripts/export-prepackaged.py --site orvane-signal|orvane-live`.

Start with [`.agents/README.md`](.agents/README.md): it maps each task to the AIStartupKit skill to
use, lists the non-negotiables, and links the architecture decisions and the gates a change must
pass.

- Build and deploy a JavaScript package from its folder: `yarn build && yarn deploy` (never
  `yarn dev` from an agent). Build everything as the CI does: `mvn clean install` at the root
  (Java 17).
- Local Jahia: http://localhost:8080, `root` / `root1234`.
- Every GraphQL `curl` sends `-H "Origin: http://localhost:8080"`; content operations go through the
  `jahia` MCP server first.
