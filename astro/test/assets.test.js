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
  assert.match(devFile(jule, "/hostelgames/jule/assets/core/core.css").text, /--/);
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
