// Tests for the hub link of a game (lib/site.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { createSite, gamesInBuild, isIndexable } from "../lib/site.js";

const GAME = new URL("../../../games/shithead/game.json", import.meta.url);

function withEnv(env, fn) {
  const saved = { SITE_ORIGIN: process.env.SITE_ORIGIN, SITE_PATH_PREFIX: process.env.SITE_PATH_PREFIX };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}

test("own domain links to hostelgames.com, in the hub's languages", () => {
  const site = withEnv({ SITE_ORIGIN: "https://shitheadgame.de", SITE_PATH_PREFIX: "/" }, () => createSite(GAME));
  assert.equal(site.hubUrl("en"), "https://hostelgames.com/");
  assert.equal(site.hubUrl("de"), "https://hostelgames.com/de/");
  // A language the hub does not have falls back to the English start page.
  assert.equal(site.hubUrl("pl"), "https://hostelgames.com/");
});

test("GitHub Pages preview links to the hub preview", () => {
  const site = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(GAME));
  assert.equal(site.hubUrl("en"), "https://jankraut.github.io/hostelgames/");
  assert.equal(site.hubUrl("de"), "https://jankraut.github.io/hostelgames/de/");
});

test("own domain (gets the .htaccess): a game on its domain, the hub on hostelgames.com", () => {
  const own = (env, file) => withEnv(env, () => createSite(file)).ownDomain;
  const main = { SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/" };
  assert.equal(own({ SITE_ORIGIN: "https://shitheadgame.de", SITE_PATH_PREFIX: "/" }, GAME), true);
  assert.equal(own(main, null), true);
  // A game below hostelgames.com/<slug>/ and every GitHub Pages preview: no .htaccess.
  assert.equal(own({ ...main, SITE_PATH_PREFIX: "/shitheadgame/" }, GAME), false);
  assert.equal(own({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, null), false);
  assert.equal(own({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, GAME), false);
});

test("preview or for visitors: one rule (isIndexable), and which games a build of all sites has", () => {
  assert.equal(isIndexable("https://jankraut.github.io"), false);
  assert.equal(isIndexable("https://hostelgames.com"), true);
  assert.equal(isIndexable("https://shitheadgame.de"), true);
  const games = [
    { slug: "a", status: "live" },
    { slug: "b", status: "draft" },
    { slug: "c", status: "live", domain: "https://c.de" },
  ];
  assert.deepEqual(gamesInBuild(games, "https://jankraut.github.io").map((g) => g.slug), ["a", "b", "c"]);
  assert.deepEqual(gamesInBuild(games, "https://hostelgames.com").map((g) => g.slug), ["a"]);
});

test("withPrefix: addresses of the site with its path prefix, others unchanged", () => {
  const preview = createSite(GAME, { origin: "https://jankraut.github.io", pathPrefix: "/hostelgames/shitheadgame/" });
  assert.equal(preview.withPrefix("/de/"), "/hostelgames/shitheadgame/de/");
  assert.equal(preview.withPrefix("/assets/core/core.css?v=1"), "/hostelgames/shitheadgame/assets/core/core.css?v=1");
  assert.equal(preview.withPrefix("#faq"), "#faq");
  assert.equal(preview.withPrefix("https://hostelgames.com/"), "https://hostelgames.com/");
  assert.equal(preview.withPrefix(undefined), undefined);
  const own = createSite(GAME, { origin: "https://shitheadgame.de", pathPrefix: "/" });
  assert.equal(own.withPrefix("/de/"), "/de/");
});
