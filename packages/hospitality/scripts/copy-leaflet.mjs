#!/usr/bin/env node
/**
 * Copies Leaflet (the version package.json pins) from node_modules into static/vendor/leaflet, which
 * the location map loads from the module: a view never loads code from a host the site does not
 * operate. Run by `yarn build`; static/vendor is not committed.
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const source = dirname(require.resolve("leaflet/package.json"));
const target = new URL("../static/vendor/leaflet", import.meta.url).pathname;

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const file of ["dist/leaflet.js", "dist/leaflet.css", "dist/images", "LICENSE"]) {
  cpSync(join(source, file), join(target, file.replace(/^dist\//, "")), { recursive: true });
}
