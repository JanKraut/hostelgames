// Command lines for one site (a game or the hub), shared by scripts/run.js and scripts/build-all.js.
// Neither games nor the hub have a package.json or a config of their own: one Astro project builds all of
// them (astro.config.mjs, astro/, run by scripts/astro.js), Playwright and the translation check are
// installed once in the root and run in the site's folder.
//
//   games/<slug>/   tests with packages/core/config/playwright.js (the same for every game)
//   hub/            tests with hub/playwright.config.js
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CORE = join(ROOT, "packages/core");
const ASTRO = join(ROOT, "scripts/astro.js");
const PLAYWRIGHT = join(ROOT, "node_modules/@playwright/test/cli.js");
const CHECK_I18N = join(CORE, "scripts/check-i18n.js");
const node = process.execPath;

// Languages of the hub that must be complete (hub.json "strict"; the others fall back to English, as a warning).
const HUB_STRICT = JSON.parse(readFileSync(join(ROOT, "hub/hub.json"), "utf8")).strict ?? ["en", "de"];

const HUB = {
  name: "hub",
  dir: join(ROOT, "hub"),
  check: ["--dir", "i18n", "--languages", "lib/languages.js", "--strict", HUB_STRICT.join(",")],
  tests: join(ROOT, "hub/playwright.config.js"),
};

/** Name, folder, arguments of the translation check and the Playwright config of its browser tests. */
export function site(name) {
  if (name === "hub") return HUB;
  return { name, dir: join(ROOT, "games", name), check: [], tests: join(CORE, "config/playwright.js") };
}

/** Command lines (each [program, ...args]) of a script for one site, run in its folder. */
export function commands(script, { name, check, tests }, rest = []) {
  switch (script) {
    case "check":
      return [[node, CHECK_I18N, ...check, ...rest]];
    case "build":
      return [[node, CHECK_I18N, ...check], [node, ASTRO, "build", name, ...rest]];
    case "start":
      return [[node, ASTRO, "dev", name, ...rest]];
    case "test":
      return tests ? [[node, PLAYWRIGHT, "test", `--config=${tests}`, ...rest]] : [];
    default:
      return undefined;
  }
}
