// Tests for sitemap.xml and robots.txt (lib/sitemap.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { visibleGames } from "../lib/games.js";
import { languageList } from "../lib/languages.js";
import { createSite } from "../lib/site.js";
import { pagesIn } from "../lib/routes.js";
import { sitemapFiles } from "../lib/sitemap.js";

const SHITHEAD = new URL("../../../games/shithead/game.json", import.meta.url);
const KNIFFEL = new URL("../../../games/kniffel/game.json", import.meta.url);
const ASSHOLE = new URL("../../../games/asshole/game.json", import.meta.url);

function withEnv(env, fn) {
  const saved = { SITE_ORIGIN: process.env.SITE_ORIGIN, SITE_PATH_PREFIX: process.env.SITE_PATH_PREFIX };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}

test("hub on hostelgames.com includes its own pages and live games without own domain", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/" }, () => createSite(null));
  const languages = languageList(["en", "de"], site.origin + site.pathPrefix);
  const hostedGames = visibleGames(site).filter((game) => !game.domain);
  const files = sitemapFiles(site, languages, { games: hostedGames });

  assert.deepEqual(Object.keys(files), ["sitemap.xml", "robots.txt"]);

  const robots = files["robots.txt"];
  assert.equal(robots, "User-agent: *\nAllow: /\n\nSitemap: https://hostelgames.com/sitemap.xml\n");

  const xml = files["sitemap.xml"];
  // Hub start pages
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/de\/<\/loc>/);
  // Hosted live game (Kniffel): all pages and languages (including BCP 47 hreflang)
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/kniffel\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/kniffel\/de\/scoresheet\/<\/loc>/);
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="pt-BR" href="https:\/\/hostelgames\.com\/kniffel\/pt-br\/strategy\/"\/>/);
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="x-default" href="https:\/\/hostelgames\.com\/kniffel\/scoresheet\/"\/>/);
  // "Mehr" page of Kniffel only in the languages from "pageLanguages"
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/kniffel\/de\/more\/<\/loc>/);
  assert.doesNotMatch(xml, /kniffel\/fr\/more\//);
  // Games with their own domain or still draft must not be in the hub sitemap
  assert.doesNotMatch(xml, /shithead/);
  assert.doesNotMatch(xml, /kingscup/);
  assert.doesNotMatch(xml, /maumau/);
  assert.doesNotMatch(xml, /asshole/);

  const expectedCount = languages.length + hostedGames.reduce((sum, g) => sum + g.pages.reduce((n, page) => n + (g.pageLanguages?.[page] ?? g.languages).length, 0), 0);
  assert.equal((xml.match(/<url>/g) ?? []).length, expectedCount);
});

test("live game with own domain gets its own sitemap.xml and robots.txt", () => {
  const site = withEnv({ SITE_ORIGIN: "https://shitheadgame.de", SITE_PATH_PREFIX: "/" }, () => createSite(SHITHEAD));
  const languages = languageList(site.game.languages, site.origin + site.pathPrefix);
  const files = sitemapFiles(site, languages);

  assert.deepEqual(Object.keys(files), ["sitemap.xml", "robots.txt"]);
  assert.equal(files["robots.txt"], "User-agent: *\nAllow: /\n\nSitemap: https://shitheadgame.de/sitemap.xml\n");

  const xml = files["sitemap.xml"];
  assert.match(xml, /<loc>https:\/\/shitheadgame\.de\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/shitheadgame\.de\/de\/play\/<\/loc>/);
  // Every page in every language that offers it ("more" only in the languages of pageLanguages).
  const pages = site.game.languages.flatMap((code) => pagesIn(site.game, code));
  assert.equal((xml.match(/<url>/g) ?? []).length, pages.length);
  assert.match(xml, /<loc>https:\/\/shitheadgame\.de\/de\/more\/<\/loc>/);
  assert.doesNotMatch(xml, /\/fr\/more\//);
});

test("live game without own domain (below hostelgames.com) gets neither sitemap.xml nor robots.txt", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/kniffel/" }, () => createSite(KNIFFEL));
  const languages = languageList(site.game.languages, site.origin + site.pathPrefix);
  assert.deepEqual(sitemapFiles(site, languages), {});
});

test("draft game on hostelgames.com gets neither sitemap.xml nor robots.txt", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/asshole/" }, () => createSite(ASSHOLE));
  const languages = languageList(site.game.languages, site.origin + site.pathPrefix);
  assert.deepEqual(sitemapFiles(site, languages), {});
});

test("GitHub Pages preview gets neither sitemap.xml nor robots.txt", () => {
  const hubSite = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(null));
  const hubLangs = languageList(["en", "de"], hubSite.origin + hubSite.pathPrefix);
  assert.deepEqual(sitemapFiles(hubSite, hubLangs, { games: visibleGames(hubSite) }), {});

  const gameSite = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(SHITHEAD));
  const gameLangs = languageList(gameSite.game.languages, gameSite.origin + gameSite.pathPrefix);
  assert.deepEqual(sitemapFiles(gameSite, gameLangs), {});
});

test("hub sitemap lists the hub's own pages in every language", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/" }, () => createSite(null));
  const languages = languageList(["en", "de"], site.origin + site.pathPrefix);
  const xml = sitemapFiles(site, languages, { paths: ["offline/", { en: "who-goes-first/", de: "wer-faengt-an/" }] })["sitemap.xml"];

  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/offline\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/hostelgames\.com\/de\/wer-faengt-an\/<\/loc>/);
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="x-default" href="https:\/\/hostelgames\.com\/offline\/"\/>/);
  assert.equal((xml.match(/<url>/g) ?? []).length, 3 * languages.length);
});

test("lastmod: last change of the sources of each page, the same in every build; none without dates", async () => {
  const { gameSources, latestChange } = await import("../lib/lastmod.js");
  const dates = {
    "games/kniffel/game.json": "2026-12-01",
    "games/kniffel/i18n/de/rules.json": "2026-12-05",
    "games/kniffel/i18n/es/rules.json": "2026-12-07",
    "games/kniffel/i18n/en/rules.json": "2026-12-03",
    "hub/i18n/en/common.json": "2026-12-02",
    "hub/i18n/de/offline.json": "2026-12-09",
  };
  assert.equal(latestChange(dates, gameSources("kniffel", "de")), "2026-12-05");
  assert.equal(latestChange(dates, gameSources("kniffel", "es-419")), "2026-12-07", "es-419 holds only differences from es");
  assert.equal(latestChange(dates, gameSources("kniffel", "fi")), "2026-12-01", "game.json counts for every language");
  assert.equal(latestChange(null, gameSources("kniffel", "de")), null);

  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/" }, () => createSite(null));
  const languages = languageList(["en", "de"], site.origin + site.pathPrefix);
  const kniffel = visibleGames(site).find((g) => g.slug === "kniffel");
  const options = { games: [kniffel], home: (code) => [`hub/i18n/${code}/common.json`], paths: [{ at: { en: "offline/", de: "offline/" }, sources: (code) => [`hub/i18n/${code}/offline.json`] }] };
  const xml = sitemapFiles(site, languages, { ...options, dates })["sitemap.xml"];
  const lastmodOf = (loc) => xml.match(new RegExp(`<loc>${loc.replace(/[.\/]/g, "\\$&")}</loc>\\n\\s*<lastmod>([^<]+)</lastmod>`))?.[1];
  assert.equal(lastmodOf("https://hostelgames.com/"), "2026-12-02");
  assert.equal(lastmodOf("https://hostelgames.com/de/"), undefined, "no source changed: no lastmod");
  assert.equal(lastmodOf("https://hostelgames.com/de/offline/"), "2026-12-09");
  assert.equal(lastmodOf("https://hostelgames.com/kniffel/de/"), "2026-12-05");
  assert.equal(lastmodOf("https://hostelgames.com/kniffel/fi/strategy/"), "2026-12-01");
  assert.equal(sitemapFiles(site, languages, { ...options, dates })["sitemap.xml"], xml, "same input, same file");
  assert.doesNotMatch(sitemapFiles(site, languages, { ...options, dates: null })["sitemap.xml"], /<lastmod>/);
});
