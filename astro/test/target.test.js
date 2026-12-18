// Tests for which sites and pages a build makes (astro/target.js) and which parts it compiles (astro/config.js).
// The rule that matters most: drafts are only in the preview, never in a live build.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join, sep } from "node:path";
import { test } from "node:test";
import allGames from "../../packages/core/lib/games.js";
import { isExternal, partsModule } from "../config.js";
import { ROOT, staticPaths, target } from "../target.js";

const PREVIEW = {};
const MAIN = { SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/" };
const games = allGames();
const onMain = (g) => g.status === "live" && !g.domain;
const gameSites = (build) => build.sites.filter((s) => s.kind === "game");

test("preview: the hub and every game below /hostelgames/<path>/, drafts included", async () => {
  const build = await target(PREVIEW);
  assert.equal(build.base, "/hostelgames/");
  assert.equal(build.outDir, join(ROOT, "_site"));
  assert.equal(build.sites[0].kind, "hub");
  assert.equal(build.sites[0].site.pathPrefix, "/hostelgames/");
  assert.deepEqual(gameSites(build).map((s) => s.name).sort(), games.map((g) => g.slug).sort());
  for (const s of gameSites(build)) {
    assert.equal(s.folder, `${s.site.game.path}/`);
    assert.equal(s.site.pathPrefix, `/hostelgames/${s.site.game.path}/`);
    assert.equal(s.site.indexable, false);
  }
});

test("hostelgames.com: the hub and only live games without a domain of their own", async () => {
  const build = await target(MAIN);
  assert.equal(build.base, "/");
  assert.deepEqual(gameSites(build).map((s) => s.name).sort(), games.filter(onMain).map((g) => g.slug).sort());
  for (const s of gameSites(build)) {
    assert.equal(s.site.game.status, "live", `${s.name} is a draft`);
    assert.equal(s.site.game.domain, undefined, `${s.name} has its own domain`);
    assert.equal(s.site.pathPrefix, `/${s.site.game.path}/`);
    assert.equal(s.site.indexable, true);
  }
});

test("one game on its own domain, at the root", async () => {
  const build = await target({ HG_SITES: "shithead", SITE_ORIGIN: "https://shitheadgame.de", SITE_PATH_PREFIX: "/" });
  assert.equal(build.base, "/");
  assert.equal(build.outDir, join(ROOT, "games/shithead/_site"));
  assert.equal(build.sites.length, 1);
  assert.equal(build.sites[0].site.ownDomain, true);
});

test("one site alone in the preview: its folder below /hostelgames/", async () => {
  const kniffel = await target({ HG_SITES: "kniffel" });
  assert.equal(kniffel.base, "/hostelgames/kniffel/");
  assert.equal(kniffel.sites[0].site.indexable, false);
  const hub = await target({ HG_SITES: "hub" });
  assert.equal(hub.base, "/hostelgames/");
  assert.equal(hub.outDir, join(ROOT, "hub/_site"));
  await assert.rejects(target({ HG_SITES: "nosuchgame" }), /no games\/nosuchgame\/game\.json/);
});

test("pages: one address each, every game with its 404 page", async () => {
  for (const env of [PREVIEW, MAIN]) {
    const paths = await staticPaths(env);
    const seen = paths.map((p) => p.params.path ?? "");
    assert.equal(new Set(seen).size, seen.length, "an address appears twice");
    assert.ok(seen.includes(""), "start page of the hub");
    assert.ok(seen.includes("404"), "404 page of the hub");
    for (const s of gameSites(await target(env))) {
      assert.ok(seen.includes(`${s.folder}404`), `${s.name}: 404 page`);
      assert.ok(seen.includes(s.folder.slice(0, -1)), `${s.name}: rules page`);
    }
  }
  const own = (await staticPaths({ HG_SITES: "shithead", SITE_PATH_PREFIX: "/" })).map((p) => p.params.path ?? "");
  assert.ok(own.includes("") && own.includes("404") && own.includes("de"));
});

test("parts: a live build compiles no file of a draft (a broken draft cannot stop it)", async () => {
  const main = partsModule((await target(MAIN)).sites);
  for (const g of games) {
    const folder = `/games/${g.slug}/`;
    if (onMain(g)) continue;
    assert.ok(!main.includes(folder), `${g.slug} is compiled on hostelgames.com`);
  }
  assert.ok(main.includes("/hub/pages/hub-home.astro"));
  const preview = partsModule((await target(PREVIEW)).sites);
  for (const g of games) {
    assert.ok(preview.includes(`/games/${g.slug}/art/hero-art.astro`), `${g.slug}: hero in the preview`);
    // figures.js as a fixed import (no import with a computed path that Vite cannot follow).
    if (existsSync(new URL("figures.js", g.dir))) assert.ok(preview.includes(`/games/${g.slug}/figures.js`), `${g.slug}: figures.js`);
  }
});

test("build: plain JavaScript of the repo is imported by Node, components and packages are bundled", () => {
  const id = (path) => `${ROOT.split(sep).join("/")}${path}`;
  for (const path of ["packages/core/lib/view.js", "packages/core/data/fonts.js", "hub/lib/data.js", "games/jule/figures.js", "astro/target.js", "games/jule/helpers/new.mjs"]) {
    assert.equal(isExternal(id(path)), true, path);
  }
  for (const path of ["packages/core/components/index.js", "hub/components/index.js", "games/jule/art/hero-art.astro", "node_modules/astro/dist/index.js", "packages/core/lib/view.js?raw"]) {
    assert.equal(isExternal(id(path)), false, path);
  }
  assert.equal(isExternal("/somewhere/else/lib/x.js"), false);
});
