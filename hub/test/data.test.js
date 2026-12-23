// Tests for the data and views of hostelgames.com (hub/lib/), without a template engine.
// Run with the core tests: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { HUB_PAGES, MENU, hubCategories, hubData, hubMenu } from "../lib/data.js";
import { artItems, countText, fill, gameHref, gameHrefIn, gameName, gameTile, playersText, randomGameUrls, siteAddress } from "../lib/view.js";
import { createSite } from "@hostelgames/core/site";

const preview = { indexable: false, pathPrefix: "/hostelgames/" };
const live = { indexable: true, pathPrefix: "/" };
const en = { code: "en", path: "/", url: "https://hostelgames.com/", htmlLang: "en" };
const de = { code: "de", path: "/de/", url: "https://hostelgames.com/de/", htmlLang: "de" };
const kniffel = { slug: "kniffel", name: "Kniffel", path: "kniffel", languages: ["en", "de"], pages: ["rules", "scoresheet"], players: { min: 1, max: 6 }, duration: "30 min", status: "live", category: "dice" };
const shithead = { slug: "shithead", name: "Shithead", path: "shitheadgame", domain: "https://shitheadgame.de", languages: ["en"], pages: ["rules", "play"], players: { min: 2, max: 2 }, status: "live", category: "cards" };
const t = { mPlayers: "{min}–{max} players", mPlayersN: "{n} players", games: { kniffel: { name: "Yahtzee", tagline: "Five dice" } } };

test("texts with placeholders", () => {
  assert.equal(fill("{n} of {n}", { n: 3 }), "3 of 3");
  assert.equal(fill("cost $&", { n: 1 }), "cost $&");
  assert.equal(countText({ countOne: "1 game", count: "{n} games" }, 1), "1 game");
  assert.equal(countText({ countOne: "1 game", count: "{n} games" }, 4), "4 games");
});

test("links to a game", () => {
  assert.equal(gameHref(kniffel, de, preview), "/kniffel/de/");
  assert.equal(gameHref(kniffel, de, live, "scoresheet/"), "/kniffel/de/scoresheet/");
  // A language the game doesn't have: its English start page
  assert.equal(gameHref(shithead, de, preview), "/shitheadgame/");
  // Own domain only on hostelgames.com
  assert.equal(gameHref(shithead, en, live, "play/"), "https://shitheadgame.de/play/");
  assert.equal(gameHrefIn(kniffel, "de", live), "/kniffel/de/");
  assert.equal(gameHrefIn(kniffel, "en", live), "/kniffel/");
  assert.deepEqual(randomGameUrls([kniffel, shithead], en, preview), ["/hostelgames/kniffel/", "/hostelgames/shitheadgame/"]);
  assert.deepEqual(randomGameUrls([shithead], en, live), ["https://shitheadgame.de/"]);
});

test("names, players and pictures", () => {
  assert.equal(gameName(kniffel, t), "Yahtzee");
  assert.equal(gameName(shithead, t), "Shithead");
  assert.equal(playersText(kniffel, t), "1–6 players");
  assert.equal(playersText(shithead, t), "2 players");
  assert.equal(playersText({}, t), "");
  assert.deepEqual(artItems([["K", "♥"], 5]), [{ rank: "K", suit: "♥" }, { die: 5 }]);
  assert.deepEqual(artItems(undefined), []);
});

test("tile of a game", () => {
  const tile = gameTile(kniffel, de, t, live);
  assert.equal(tile.name, "Yahtzee");
  assert.equal(tile.meta, "1–6 players · 30 min");
  assert.equal(tile.sheet, true);
  assert.equal(tile.href, "/kniffel/de/");
  const soon = gameTile({ ...kniffel, soon: true, status: "draft" }, de, t, live);
  assert.equal(soon.soon, true);
  assert.equal(soon.sheet, false);
  assert.equal(soon.draft, false);
  assert.equal(gameTile(kniffel, de, t, live, "en").href, "/kniffel/");
  assert.equal(gameTile(shithead, en, t, live).meta, "2 players");
});

test("menu and start page sections from the games", () => {
  const menu = hubMenu([kniffel, shithead]);
  assert.equal(menu.hero, shithead);
  const cards = menu.categories.find((c) => c.key === "cards");
  assert.equal(cards.featured, shithead);
  // Popular games the site doesn't show are skipped; "more" lists the games coming soon
  assert.deepEqual(cards.popular, []);
  assert.deepEqual(cards.more.map((e) => e.soon), MENU.cards.soon.slice().sort());
  assert.deepEqual(menu.categories.find((c) => c.key === "dice").sheets, [kniffel]);
  assert.deepEqual(menu.footerPopular, [{ game: shithead }, { soon: "bullshit" }]);
  assert.deepEqual(hubCategories([kniffel, shithead]).map((c) => [c.key, c.games.length]), [["cards", 1], ["dice", 1], ["drinking", 0]]);
});

test("menu: Arschloch in German, President in every other language", () => {
  const game = (slug) => ({ ...shithead, slug, name: slug });
  const games = [shithead, game("asshole"), game("president")];
  const cards = (code) => hubMenu(games, code).categories.find((c) => c.key === "cards");
  assert.deepEqual(cards("de").popular.map((g) => g.slug), ["asshole"]);
  assert.deepEqual(cards("en").popular.map((g) => g.slug), ["president"]);
  // The other one stays in the menu, further down
  assert.ok(cards("de").more.some((e) => e.game?.slug === "president"));
  assert.ok(cards("en").more.some((e) => e.game?.slug === "asshole"));
  assert.ok(hubMenu(games, "de").footerPopular.some((e) => e.game?.slug === "asshole"));
  assert.deepEqual(hubMenu([shithead, game("president")], "de").categories[0].popular.map((g) => g.slug), ["president"]);
});

test("menu: \"soon\" goes away by itself once the site shows the game", () => {
  const dice = (games) => hubMenu(games, "de").categories.find((c) => c.key === "dice");
  const liarsdice = { ...kniffel, slug: "liarsdice", name: "Liar’s Dice" };
  assert.deepEqual(dice([kniffel]).popularSoon, ["liarsdice"]);
  assert.deepEqual(dice([kniffel, liarsdice]).popularSoon, []);
  assert.deepEqual(dice([kniffel, liarsdice]).popular.map((g) => g.slug), ["kniffel", "liarsdice"]);
  assert.ok(dice([kniffel]).more.some((e) => e.soon === "maexchen"));
  assert.ok(!dice([{ ...kniffel, slug: "maexchen" }]).more.some((e) => e.soon === "maexchen"));
  assert.ok(hubMenu([liarsdice], "en").footerPopular.some((e) => e.game?.slug === "liarsdice"));
});

test("all data of the hub from the repo", () => {
  const data = hubData(createSite(null));
  assert.equal(hubData(data.site), data, "worked out once per site");
  assert.deepEqual(data.hubpages.list.map((p) => p.key), HUB_PAGES);
  for (const lang of data.languages) {
    for (const key of HUB_PAGES) assert.match(data.hubpages.url(key, lang), new RegExp(`^${lang.path}[a-z0-9-]+/$`), `${key} ${lang.code}`);
    assert.equal(data.hubpages.url("nope", lang), "");
    // Every view works for every language
    const v = data.views;
    assert.ok(v.menu(lang).categories.length);
    assert.ok(v.footer(lang).games.length);
    assert.ok(v.gamesAZ(lang).groups.length);
    // Rank by playing time: shortest first by the lower end, longest first by the upper end, without duration last
    const az = v.gamesAZ(lang).groups.flatMap((g) => g.games);
    for (const key of ["short", "long"]) {
      const order = [...az].sort((a, b) => a.rank[key] - b.rank[key]);
      assert.deepEqual(order.map((g) => g.rank[key]), az.map((_, i) => i));
      const timed = order.filter((g) => g.minutes);
      assert.deepEqual(order.slice(0, timed.length), timed);
      for (let i = 1; i < timed.length; i++) {
        if (key === "short") assert.ok(timed[i - 1].minutes[0] <= timed[i].minutes[0]);
        else assert.ok(timed[i - 1].minutes[1] >= timed[i].minutes[1]);
      }
    }
    assert.ok(v.hubHome(lang).categories.length);
    assert.equal(v.gamesByPlayers(lang).sections.at(-1).id, "players-more");
  }
  // One route per page of each type and language, each with its page from the register
  for (const [type, list] of Object.entries(data.hubpages.byType)) {
    assert.ok(list.length >= data.languages.length, type);
    for (const route of list) assert.equal(route.page.type, type);
  }
  assert.ok(data.hubpages.byType["games-with-tag"].every((route) => route.tag));
});

test("structured data: website on the start page, FAQ and lists on the other pages", () => {
  const data = hubData(createSite(null));
  const de = data.languages.find((l) => l.code === "de");
  const start = data.routes.start.find((r) => r.lang.code === "de");
  assert.deepEqual(data.views.structuredData(start, de).map((b) => b["@type"]), ["WebSite"]);
  const quick = data.hubpages.byType["games-with-tag"].find((r) => r.key === "quick" && r.lang.code === "de");
  const blocks = data.views.structuredData(quick, de);
  assert.deepEqual(blocks.map((b) => b["@type"]), ["ItemList", "BreadcrumbList", "FAQPage"]);
  assert.equal(blocks[2].mainEntity.length, de.t.quick.faq.length);
  assert.doesNotMatch(JSON.stringify(blocks[2]), /<[a-z]/, "answers without HTML");
  assert.deepEqual(blocks[1].itemListElement.map((i) => i.name), ["Hostelgames", de.t.quick.h1]);
  assert.equal(blocks[1].itemListElement[0].item, de.url);
  for (const item of blocks[0].itemListElement) assert.match(item.url, /^https:\/\//);
});

test("structured data of an article: Article with dates, image, author and page; breadcrumb over the Guide", () => {
  const data = hubData(createSite(null));
  const de = data.languages.find((l) => l.code === "de");
  const route = data.guide.routes.find((r) => r.lang.code === "de");
  const [article, crumbs] = data.views.structuredData(route, de);
  assert.equal(article["@type"], "Article");
  for (const field of ["datePublished", "dateModified", "image", "author", "mainEntityOfPage"]) assert.ok(article[field], field);
  assert.ok(article.dateModified >= article.datePublished);
  assert.equal(article.author.name, "Hostelgames");
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.deepEqual(crumbs.itemListElement.map((i) => i.name), ["Hostelgames", de.t.guide.h1, route.article.langs.de.title]);
  for (const item of crumbs.itemListElement) assert.match(item.item, /^https:\/\//);
});

test("links in the Guide: a game with its own domain lives there on hostelgames.com, in the preview next to the hub", () => {
  const games = [{ path: "shitheadgame", domain: "https://shitheadgame.de" }, { path: "kniffel" }];
  const live = siteAddress(createSite(null, { origin: "https://hostelgames.com", pathPrefix: "/" }), games);
  const preview = siteAddress({ withPrefix: (a) => (a.startsWith("/") ? `/hostelgames${a}` : a), indexable: false }, games);
  assert.equal(live("/shitheadgame/de/"), "https://shitheadgame.de/de/");
  assert.equal(live("/shitheadgame/"), "https://shitheadgame.de/");
  assert.equal(live("/kniffel/de/scoresheet/"), "/kniffel/de/scoresheet/");
  assert.equal(live("/de/alle-spiele/"), "/de/alle-spiele/");
  assert.equal(preview("/shitheadgame/de/"), "/hostelgames/shitheadgame/de/");
  assert.equal(preview("/kniffel/"), "/hostelgames/kniffel/");
  assert.equal(live("#top"), "#top");
});

test("online dice view: game presets from game.json, menu CTA link and next box to dice games", () => {
  const data = hubData(createSite(null));
  for (const lang of data.languages) {
    const dice = data.views.diceOnline(lang);
    assert.ok(dice.presets.some((p) => p.slug === "kniffel" && p.count === 5 && p.hold && p.rolls === 3 && p.sum));
    assert.ok(dice.presets.some((p) => p.slug === "jule" && p.count === 1 && !p.hold && !p.hidden));
    assert.ok(dice.presets.some((p) => p.slug === "maexchen" && p.count === 2 && p.hidden && p.sum === false));
    // Drinking variant is available via ?game= deep link without duplicating the Mäxchen preset button
    assert.ok("maexchen-trinkspiel" in dice.config.games);
    assert.equal(dice.presets.some((p) => p.slug === "maexchen-trinkspiel"), false);
    // Dice category menu tile links to the online dice page
    const diceCat = data.views.menu(lang).categories.find((c) => c.key === "dice");
    assert.equal(diceCat.diceOnline, data.hubpages.url("diceOnline", lang));
    // Next box on diceOnline links to the dice games category page
    const route = data.hubpages.byType["info-page"].find((r) => r.key === "diceOnline" && r.lang.code === lang.code);
    const info = data.views.infoPage(route, lang);
    assert.equal(info.next[0][2], data.hubpages.url("dice", lang));
  }
});
