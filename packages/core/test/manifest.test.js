// Tests for manifest.webmanifest generation (lib/manifest.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import games from "../lib/games.js";
import { buildManifest } from "../lib/manifest.js";

test("buildManifest includes svg and whichever PNG icons exist", () => {
  const dir = mkdtempSync(join(tmpdir(), "manifest-"));
  const game = { name: "Demo" };
  const texts = { tagline: "Fast card game" };
  assert.deepEqual(
    buildManifest(game, dir).icons.map((i) => i.src),
    ["assets/favicon.svg"],
  );
  writeFileSync(join(dir, "icon-192.png"), "");
  writeFileSync(join(dir, "icon-512.png"), "");
  writeFileSync(join(dir, "icon-maskable-512.png"), "");
  const manifest = buildManifest(game, dir, texts);
  assert.equal(manifest.name, "Demo");
  assert.equal(manifest.short_name, "Demo");
  assert.equal(manifest.description, "Fast card game");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.display, "standalone");
  assert.deepEqual(
    manifest.icons.map((i) => [i.src, i.sizes, i.purpose]),
    [
      ["assets/favicon.svg", "any", "any"],
      ["assets/icon-192.png", "192x192", "any"],
      ["assets/icon-512.png", "512x512", "any"],
      ["assets/icon-maskable-512.png", "512x512", "maskable"],
    ],
  );
});

test("every game in this repo has all 5 app icon files", () => {
  for (const game of games()) {
    const dir = fileURLToPath(game.dir);
    const manifest = buildManifest(game, join(dir, "src/assets"));
    assert.equal(manifest.icons.length, 4, `${game.slug}: expected svg + 3 PNG icons`);
  }
});
