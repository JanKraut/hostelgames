// Tests for the header menu (lib/nav.js, i18n/), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import games from "../lib/games.js";
import { createNav, HUB_PAGES, hubSlug, navTexts, POPULAR } from "../lib/nav.js";
import { LANGUAGES } from "../lib/languages.js";
import { createSite } from "../lib/site.js";

const GAME = new URL("../../../games/shithead/game.json", import.meta.url);
const KNIFFEL = new URL("../../../games/kniffel/game.json", import.meta.url);
const read = (code) => JSON.parse(readFileSync(new URL(`../i18n/${code}.json`, import.meta.url), "utf8"));

function withEnv(env, fn) {
  const saved = { SITE_ORIGIN: process.env.SITE_ORIGIN, SITE_PATH_PREFIX: process.env.SITE_PATH_PREFIX };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}

test("header texts: every language complete, regional variants only store what differs", () => {
  const keys = Object.keys(read("en")).sort();
  for (const { code, fallback } of LANGUAGES) {
    const own = read(code);
    for (const value of Object.values(own)) assert.ok(value.trim(), code);
    for (const key of Object.keys(own)) assert.ok(keys.includes(key), `${code}: unknown key ${key}`);
    if (!fallback) assert.deepEqual(Object.keys(own).sort(), keys, code);
  }
  assert.equal(navTexts("de").navAll, "Alle Spiele");
  assert.equal(navTexts("es-419").navAll, "Todos los juegos");
  assert.equal(navTexts("es-419").navPlay, "Jugar en línea");
});

test("every game under Popular exists", () => {
  const slugs = games().map((game) => game.slug);
  for (const slug of POPULAR) assert.ok(slugs.includes(slug), slug);
});

test("popular: Arschloch in German, President in every other language", () => {
  const site = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(KNIFFEL));
  const names = (code) => createNav(site).links(code).popular.map((game) => game.name);
  assert.ok(names("de").includes("Arschloch") && !names("de").includes("President"), names("de").join());
  for (const code of ["en", "es"]) assert.ok(names(code).includes("President") && !names(code).includes("Asshole"), names(code).join());
  // Only one of the two can be shown: it takes the place in every language
  const president = { slug: "president", name: "President", path: "president", languages: ["en", "de"], pages: ["rules"] };
  assert.deepEqual(createNav(site, [president]).links("de").popular.map((game) => game.name), ["President"]);
});

test("own domain: links to other live games and to hostelgames.com, drafts left out", () => {
  const site = withEnv({ SITE_ORIGIN: "https://shitheadgame.de", SITE_PATH_PREFIX: "/" }, () => createSite(GAME));
  const all = [
    { slug: "shithead", name: "Shithead", path: "shitheadgame", domain: "https://shitheadgame.de", languages: ["en", "de"], pages: ["rules", "play"] },
    { slug: "kniffel", name: "Kniffel", path: "kniffel", languages: ["en", "de"], pages: ["rules", "scoresheet"] },
    { slug: "cabo", name: "Cabo", path: "cabogame", domain: "https://cabogame.de", languages: ["en"], pages: ["rules"] },
  ];
  const links = createNav(site, all).links("de");
  assert.equal(links.hub, "https://hostelgames.com/de/");
  // Overview pages of the hub, with their German folders
  assert.equal(links.allGames, "https://hostelgames.com/de/alle-spiele/");
  assert.equal(links.players, "https://hostelgames.com/de/spiele-nach-spieleranzahl/");
  assert.equal(links.categories[1].href, "https://hostelgames.com/de/wuerfelspiele/");
  assert.equal(links.noGear, "https://hostelgames.com/de/spiele-ohne-karten-und-wuerfel/");
  assert.equal(links.play, "https://hostelgames.com/de/online-spielen/");
  assert.equal(links.sheets, "https://hostelgames.com/de/online-spielbloecke/");
  // No game finder page yet: the hub
  assert.equal(links.find, "https://hostelgames.com/de/");
  // Cabo has no German page: its English one.
  assert.deepEqual(links.popular, [
    { name: "Shithead", href: "https://shitheadgame.de/de/", current: true },
    { name: "Cabo", href: "https://cabogame.de/", current: false },
  ]);
  assert.deepEqual(links.random, ["https://hostelgames.com/kniffel/de/", "https://cabogame.de/"]);
});

test("live: only games with status live are linked", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/kniffel/" }, () => createSite(KNIFFEL));
  const live = games().filter((game) => game.status === "live").map((game) => game.name);
  for (const { name } of createNav(site).links("en").popular) assert.ok(live.includes(name), name);
});

test("preview: every game, on GitHub Pages", () => {
  const site = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(KNIFFEL));
  const all = [
    { slug: "a", name: "A", path: "a", languages: ["en"], pages: ["rules", "play"] },
    { slug: "b", name: "B", path: "b", languages: ["en"], pages: ["rules", "play"] },
  ];
  const links = createNav(site, all).links("en");
  assert.equal(links.play, `https://jankraut.github.io/hostelgames/${hubSlug("online", "en")}`);
  assert.deepEqual(links.random, ["https://jankraut.github.io/hostelgames/a/", "https://jankraut.github.io/hostelgames/b/"]);
});

test("similar games in factsheet: links visible games (incl. localized h1), leaves external names as text", () => {
  const PRESIDENT = new URL("../../../games/president/game.json", import.meta.url);
  const preview = withEnv({ SITE_ORIGIN: undefined, SITE_PATH_PREFIX: undefined }, () => createSite(PRESIDENT));
  const itemsDe = createNav(preview).similar("de", "Arschloch, Shithead, Big Two");
  assert.deepEqual(itemsDe, [
    { name: "Arschloch", href: "https://jankraut.github.io/hostelgames/asshole/de/" },
    { name: "Shithead", href: "https://jankraut.github.io/hostelgames/shitheadgame/de/" },
    { name: "Big Two", href: null },
  ]);

  // Live: only live games are linked; drafts (asshole) remain plain text.
  const live = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/president/" }, () => createSite(PRESIDENT));
  const liveDe = createNav(live).similar("de", "Arschloch, Shithead, Big Two");
  assert.deepEqual(liveDe, [
    { name: "Arschloch", href: null },
    { name: "Shithead", href: "https://shitheadgame.de/de/" },
    { name: "Big Two", href: null },
  ]);

  // Related slugs not named in info.similar are appended when visible.
  const extra = createNav(preview).similar("en", "Big Two");
  assert.deepEqual(extra, [
    { name: "Big Two", href: null },
    { name: "Asshole", href: "https://jankraut.github.io/hostelgames/asshole/" },
  ]);
});

test("menu links: every hub page exists in every hub language, other languages get English", () => {
  const site = withEnv({ SITE_ORIGIN: "https://hostelgames.com", SITE_PATH_PREFIX: "/kniffel/" }, () => createSite(KNIFFEL));
  const hubLanguages = JSON.parse(readFileSync(new URL("../../../hub/hub.json", import.meta.url), "utf8")).languages;
  for (const code of hubLanguages) {
    for (const key of [...Object.values(HUB_PAGES), "cards", "dice", "drinking"]) assert.match(hubSlug(key, code), /^[a-z0-9-]+\/$/, `${key} ${code}`);
  }
  const fr = createNav(site, []).links("fr");
  assert.equal(fr.allGames, `https://hostelgames.com/${hubSlug("allGames", "en")}`);
});

test("search: the index of this domain, and those of the others", () => {
  const live = [{ slug: "shithead", path: "shitheadgame", domain: "https://shitheadgame.de", languages: ["en", "de"] }, { slug: "kniffel", path: "kniffel", languages: ["en", "de"] }];
  const search = (game, prefix, origin, code = "de") => withEnv({ SITE_ORIGIN: origin, SITE_PATH_PREFIX: prefix }, () => createNav(createSite(game), live).search(code));
  const hub = search(null, "/", "https://hostelgames.com");
  assert.equal(hub.index, "/pagefind/");
  assert.deepEqual(hub.others, [{ index: "https://shitheadgame.de/pagefind/", site: "shitheadgame.de" }]);
  assert.equal(hub.box, false);
  // A game below the hub is in the hub's index.
  const kniffel = search(KNIFFEL, "/kniffel/", "https://hostelgames.com");
  assert.equal(kniffel.index, "https://hostelgames.com/pagefind/");
  assert.deepEqual([kniffel.others, kniffel.box], [hub.others, false]);
  // On its own domain: its own index, the hub's results in a box.
  const shithead = search(GAME, "/", "https://shitheadgame.de");
  assert.equal(shithead.index, "/pagefind/");
  assert.deepEqual([shithead.others, shithead.box], [[{ index: "https://hostelgames.com/pagefind/", site: "hostelgames.com" }], true]);
  // Preview: everything below /hostelgames/.
  assert.equal(search(GAME, undefined, undefined).index, "/hostelgames/shitheadgame/pagefind/");
  assert.equal(search(KNIFFEL, undefined, undefined).index, "https://jankraut.github.io/hostelgames/pagefind/");
  // Languages by preference.
  assert.deepEqual(search(null, "/", undefined, "es-419").order, ["es-419", "es", "en"]);
  assert.deepEqual(search(null, "/", undefined, "en").order, ["en"]);
});
