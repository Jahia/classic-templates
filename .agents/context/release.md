# Releasing classic-templates

The eleven packages (template set, classic-travel, classic-media, classic-commerce, classic-hospitality, the six pre-packaged sites) share one version and
are released together. The org CI account cannot push releases to this repository yet, so a release
follows the manual path of the AIStartupKit harness (`$AISTARTUPKIT/.agents/context/jahia-release-and-ci.md`,
"Manual release when the release workflow cannot run"). This page is the checklist for this
repository; a release is done when every step is.

## 1. Changelog and version

1. Every change merged since the last release carries its `.chachalog/` fragment (and its README,
   `docs/` and `.agents/` lines). The chachalog bot keeps a "chore: release classic-templates @ vX.Y.Z"
   PR open on branch `release`: check it lists every fragment, then squash-merge it.
2. Commit `chore: release classic-templates X.Y.Z` on `main`: `X.Y.Z-SNAPSHOT` becomes `X.Y.Z` in the
   seventeen files: the root `pom.xml`, the eleven `packages/*/pom.xml` and the five `package.json`
   (template set, travel, media, commerce, hospitality). `grep -rl X.Y.Z-SNAPSHOT --include=pom.xml --include=package.json .`
   (outside `node_modules`) lists them. Nothing else.
3. Wait until that commit's `On merge to main` run is **in progress** (`gh run view <id> --json status`),
   then commit `chore: next development version X.(Y+1).0-SNAPSHOT; README for the X.Y.Z release`
   (the next minor, as after every release so far; the release PR sets the real number from the
   fragments):
   the SNAPSHOT version back in the same seventeen files, and the README's "Latest release" line pointing
   to the new tag. Pushed while the release run is still waiting, it replaces that run (one waiting
   run per concurrency group); `gh run rerun <id>` brings it back.

On the release commit's run, `Publish module`, `SBOM processing` and the integration tests are red,
by design: the test provisioning installs `*-SNAPSHOT` files only and the release builds `X.Y.Z`
ones, so no test site is created. The tests that count are those of the next-SNAPSHOT commit's run,
on the same code.

Do not merge anything else into `main` before the release run's `Build Module` job has finished: a
newer push cancels the older `main` run, release included once it is past waiting.

## 2. GitHub release

1. When `Build Module` has finished, download `build-artifacts`
   (`gh api repos/Jahia/classic-templates/actions/artifacts/<id>/zip`) and take the seventeen assets:
   - `packages/template-set/target/classic-templates-X.Y.Z.tgz`
   - `packages/travel/target/classic-travel-X.Y.Z.tgz`
   - `packages/media/target/classic-media-X.Y.Z.tgz`
   - `packages/commerce/target/classic-commerce-X.Y.Z.tgz` (it needs shopify-edp 1.0.0 or later, on Jahia's Nexus)
   - `packages/hospitality/target/classic-hospitality-X.Y.Z.tgz`
   - `packages/prepackaged-site/target/classic-templates-prepackaged-website-X.Y.Z.jar`, and
     `prepackaged/classic-dev.zip` renamed `classic-templates-prepackaged-website-X.Y.Z-import.zip`
   - `packages/prepackaged-skylantern/target/skylantern-prepackaged-website-X.Y.Z.jar`, and
     `prepackaged/skylantern.zip` renamed `skylantern-prepackaged-website-X.Y.Z-import.zip`
   - `packages/prepackaged-kestrel/target/kestrel-bay-prepackaged-website-X.Y.Z.jar`, and
     `prepackaged/kestrel-bay.zip` renamed `kestrel-bay-prepackaged-website-X.Y.Z-import.zip`
   - for each Orvane site (`orvane-signal`, `orvane-live`, `orvane-portal`): `packages/prepackaged-<site>/target/<site>-prepackaged-website-X.Y.Z.jar`, and
     `prepackaged/<site>.zip` renamed `<site>-prepackaged-website-X.Y.Z-import.zip`
2. Check them: version `X.Y.Z` (`package.json` of the `.tgz`, `Bundle-Version` of the jars), MIT
   licence and a LICENSE file in each `.tgz`, the expected `jahia.module-dependencies` and
   `Jahia-Depends`, the site zip inside each jar, and no `/Users/` anywhere.
3. `gh release create X_Y_Z --target <release commit> --title "classic-templates_X.Y.Z"
--notes-file <the X.Y.Z section of CHANGELOG.md>` with the seventeen assets.

## 3. Deliverables that copy the release

Both are outside this repository and both are updated in the same session as the release.

**Replication kit** (`0.Modules/demo-replication`): it installs released packages on a demo
instance (Hyper Avitron) and imports the demo sites.

- Replace the four classic-templates packages in `modules/` with the new release's files, update the
  `MODULES` list in `replicate.sh` and the versions in its README.
- Run `./replicate.sh http://localhost:8080 --modules-only` against the local Jahia: every module
  reaches STARTED, then the demo pages still answer 200.
- The kit never replaces a newer version, nor any running SNAPSHOT build, whatever its number: the
  demo instance runs classic-travel from the `demo-live` branch (0.6.0-SNAPSHOT), with components the
  release does not have yet, and a higher release number would otherwise replace it. Locally, a
  SNAPSHOT of the template set is left too: install the release over it from Administration >
  Modules (or the module API) after the kit test when the Store screenshots need the release.

**Jahia Store submission packs**: one per module listed on the Store, each in
`0.Modules/store-submissions/<module>/`, all brought to the release in the same session:

| Pack                  | Package                         | Screenshots taken on                                                       |
| --------------------- | ------------------------------- | -------------------------------------------------------------------------- |
| `classic-templates`   | `classic-templates-X.Y.Z.tgz`   | `docs/images/`, or the classic-dev demo site for a screen it lacks         |
| `classic-travel`      | `classic-travel-X.Y.Z.tgz`      | the Skylantern pre-packaged site                                           |
| `classic-media`       | `classic-media-X.Y.Z.tgz`       | the Orvane sites, or a scratch site from `scripts/seed-media-test-site.py` |
| `classic-commerce`    | `classic-commerce-X.Y.Z.tgz`    | a site with shopify-edp and a test shop                                    |
| `classic-hospitality` | `classic-hospitality-X.Y.Z.tgz` | a scratch site from `scripts/seed-hospitality-test-site.py`                |

A package released for the first time gets its pack in that release (classic-travel, classic-media
and classic-commerce were missed until 0.13.0; classic-hospitality got its pack with 0.14.0, its
first release). A scratch site is seeded with the release installed, then removed with its
`systemsite` categories. The six pre-packaged sites are not on the Store:
the add-on listings point to them. Each pack is checked like the template set's below: the release
asset, the change log, the screenshot rows matching the files, no em or en dash.

What is pasted into the Store form and uploaded follows the AIStartupKit harness ("Jahia Store
submission pack"); for the template set:

- `classic-templates-X.Y.Z.tgz`: the release asset itself, the previous version's file removed.
- `screenshots/NN-<subject>.png`, 1280 px wide, numbered in upload order. A release that adds a theme
  or a component adds a screenshot, taken from `docs/images/` (the theme pages are there in light and
  dark).
- `listing.html`, EN and FR side by side:
  - the upload table (file, `X_Y_Z` link, version, dependencies, screenshot range);
  - the summary and the description: themes listed by name and counted, components, the two
    pre-packaged sites;
  - the FAQ: the theme list, and field names quoted as the editor shows them
    (`settings/resources/classic-templates_en.properties`, `_fr.properties`);
  - the change log: one entry per release since the last pack, for Store users (features and fixes
    they see; the CI, workflow and demo-tooling lines stay in `CHANGELOG.md`).
- Check: `grep -n "<previous version>" listing.html` finds only that version's own change-log entry,
  the page parses, no em or en dash.

The Store upload itself is done by the person submitting, under their account.
