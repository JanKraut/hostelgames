// Tests for the files next to the pages (astro/assets.js): what the dev server sends, without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { devFile, moveNotFound } from "../assets.js";
import { ROOT, target } from "../target.js";

const jule = await target({ HG_SITES: "jule" });

test("dev server: files of the game, of the core and made from data", () => {
  const styles = devFile(jule, "/hostelgames/jule/assets/styles.css");
  assert.equal(styles.file, join(ROOT, "games/jule/assets/styles.css"));
  assert.match(styles.type, /^text\/css/);
  assert.equal(devFile(jule, "/hostelgames/jule/assets/core/core.js").file, join(ROOT, "packages/core/assets/core.js"));
  const coreCss = devFile(jule, "/hostelgames/jule/assets/core/core.css").text;
  assert.match(coreCss, /^@font-face \{/);
  assert.match(coreCss, /manrope-latin-700-normal\.woff2/);
  assert.match(coreCss, /--/);
  assert.equal(devFile(jule, "/hostelgames/jule/assets/core/fonts.css"), null);
  assert.equal(devFile(jule, "/hostelgames/jule/favicon.ico").file, join(ROOT, "games/jule/favicon.ico"));
});

test("dev server: nothing outside the copied files and folders", () => {
  // Decoded addresses like /assets/..%2F..%2F..%2Fpackage.json
  assert.equal(devFile(jule, "/hostelgames/jule/assets/../../../package.json"), null);
  assert.equal(devFile(jule, "/hostelgames/jule/assets/core/../../../../../package.json"), null);
  assert.equal(devFile(jule, "/hostelgames/jule/assets/../game.json"), null);
  // package.json exists, so null means refused, not missing.
  assert.ok(readFileSync(join(ROOT, "package.json")));
});

test("dev server: other addresses go on to Astro", () => {
  assert.equal(devFile(jule, "/hostelgames/jule/"), null);
  assert.equal(devFile(jule, "/hostelgames/jule/de/strategy/"), null);
  assert.equal(devFile(jule, "/somewhere/else.css"), null);
  assert.equal(devFile(jule, "/hostelgames/jule/assets/missing.css"), null);
});

test("dev server, all sites (npm start): each address goes to the site whose folder it is in", async () => {
  // The hub's folder "" matches every address: a game's folder has to win over it.
  const all = await target({});
  const file = (path) => devFile(all, path)?.file;
  assert.equal(file("/hostelgames/jule/assets/styles.css"), join(ROOT, "games/jule/assets/styles.css"));
  assert.equal(file("/hostelgames/jule/assets/favicon.svg"), join(ROOT, "games/jule/assets/favicon.svg"));
  assert.equal(file("/hostelgames/assets/favicon.svg"), join(ROOT, "hub/assets/favicon.svg"));
  assert.equal(file("/hostelgames/jule/favicon.ico"), join(ROOT, "games/jule/favicon.ico"));
  assert.equal(file("/hostelgames/favicon.ico"), join(ROOT, "hub/favicon.ico"));
  // Files made from data belong to their site too: the game's manifest, none for the hub.
  assert.equal(JSON.parse(devFile(all, "/hostelgames/jule/manifest.webmanifest").text).name, "Jule");
  assert.equal(devFile(all, "/hostelgames/manifest.webmanifest"), null);
  // A game with a domain is in the folder of its domain, not of its slug.
  assert.equal(file("/hostelgames/shitheadgame/favicon.ico"), join(ROOT, "games/shithead/favicon.ico"));
  assert.equal(devFile(all, "/hostelgames/shithead/favicon.ico"), null);
  // No way out of a site's folder, neither from the hub nor into another game.
  assert.equal(devFile(all, "/hostelgames/assets/../../games/jule/game.json"), null);
  assert.equal(devFile(all, "/hostelgames/jule/assets/../../kniffel/assets/styles.css"), null);
});

test("404 page of a game below another site: <path>/404/index.html becomes <path>/404.html", () => {
  const out = mkdtempSync(join(tmpdir(), "hg-404-"));
  try {
    mkdirSync(join(out, "404"));
    writeFileSync(join(out, "404/index.html"), "<p>not found</p>");
    moveNotFound(out);
    assert.equal(readFileSync(join(out, "404.html"), "utf8"), "<p>not found</p>");
    assert.equal(existsSync(join(out, "404")), false);
    // Nothing to move (a game at the root of its build already has 404.html): no change, no error.
    moveNotFound(out);
    assert.ok(existsSync(join(out, "404.html")));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("dev server: files made from data are worked out once, until forgotten", () => {
  const written = new Map();
  const first = devFile(jule, "/hostelgames/jule/assets/core/core.css", written);
  assert.equal(written.size, 1);
  // The second request uses what is kept (here: changed on purpose), not a new core.css.
  written.set([...written.keys()][0], { "assets/core/core.css": "kept" });
  assert.equal(devFile(jule, "/hostelgames/jule/assets/core/core.css", written).text, "kept");
  written.clear();
  assert.equal(devFile(jule, "/hostelgames/jule/assets/core/core.css", written).text, first.text);
});
