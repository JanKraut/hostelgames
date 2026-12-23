// Tests for what the components show (lib/view.js), without rendering.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CORE_FONTS,
  gameNoteParts,
  gearParts,
  alternateLinks,
  breadcrumbList,
  gameStructuredData,
  diePips,
  factsheetOf,
  gameHead,
  headerClass,
  heroTexts,
  isRed,
  languageLinks,
  menuCategories,
  pageTabs,
  playSettings,
  quizOf,
  redirectTargets,
  scriptJson,
  secnavLinks,
  sectionNavItems,
  specialClass,
} from "../lib/view.js";

const en = { code: "en", htmlLang: "en", name: "English", path: "/", url: "https://shitheadgame.de/" };
const de = { code: "de", htmlLang: "de", name: "Deutsch", path: "/de/", url: "https://shitheadgame.de/de/" };
const languages = [en, de];
const game = { name: "Shithead", status: "live", pages: ["rules", "strategy", "quickstart"], sections: ["setup", "faq", "practice"], strategySections: ["mistakes"] };
const site = { game, indexable: true, origin: "https://shitheadgame.de", pathPrefix: "/" };

test("preloaded core fonts cover all used latin weights", () => {
  assert.deepEqual(CORE_FONTS, ["manrope-latin-400-normal.woff2", "manrope-latin-700-normal.woff2", "manrope-latin-800-normal.woff2"]);
});

test("red suits", () => {
  assert.equal(isRed("♥"), true);
  assert.equal(isRed("♦"), true);
  assert.equal(isRed("♥♦"), true);
  assert.equal(isRed("♠"), false);
  assert.equal(isRed(""), false);
  assert.equal(isRed(undefined), false);
});

test("pips of a die", () => {
  assert.deepEqual(diePips(1), [false, false, false, false, true, false, false, false, false]);
  assert.equal(diePips(6).filter(Boolean).length, 6);
  assert.equal(diePips(0).some(Boolean), false);
  assert.equal(diePips(7).length, 9);
});

test("share image of a game without a domain: its own, else the hub's", () => {
  const below = { ...site, game: { ...game, domain: undefined }, origin: "https://hostelgames.com", pathPrefix: "/maumau/", hubUrl: () => "https://hostelgames.com/" };
  assert.equal(gameHead({ site: below, lang: en, languages }).ogImage.url, "https://hostelgames.com/assets/og-image.png");
  assert.equal(gameHead({ site: below, lang: en, languages, siteFiles: { ogImage: "assets/og-image.png" } }).ogImage.url, "https://hostelgames.com/maumau/assets/og-image.png");
  assert.equal(gameHead({ site: below, lang: en, languages, notFound: true }).ogImage, null);
});

test("head of a game page", () => {
  const head = gameHead({ site, lang: en, languages, subpath: "", pageDescription: "Rules", siteFiles: { ogImage: "assets/og-image.png" } });
  assert.equal(head.noindex, false);
  assert.equal(head.canonical, "https://shitheadgame.de/");
  assert.deepEqual(head.alternates.map((a) => a.hreflang), ["en", "de", "x-default"]);
  assert.equal(head.ogImage.url, "https://shitheadgame.de/assets/og-image.png");
  assert.deepEqual(head.jsonLd.map((d) => d["@type"]), ["WebSite", "Article"]);
  assert.equal(head.jsonLd[0].inLanguage, "en");
  assert.equal(head.jsonLd[1].image, "https://shitheadgame.de/assets/og-image.png");
  assert.equal(head.jsonLd[1].author.name, "Hostelgames");
  assert.equal(head.redirect, true);
  assert.equal(head.sectionNav, "rules");
  assert.deepEqual(head.stylesheets, ["/assets/core/core.css", "/assets/styles.css"]);

  const strategy = gameHead({ site, lang: de, languages, subpath: "strategy/" });
  assert.equal(strategy.canonical, "https://shitheadgame.de/de/strategy/");
  // No breadcrumb without the label of the page (texts pgStrategy …): this language has no texts here.
  assert.deepEqual(strategy.jsonLd.map((d) => d["@type"]), ["Article"]);
  assert.equal(strategy.jsonLd[0].mainEntityOfPage, "https://shitheadgame.de/de/strategy/");
  assert.equal(strategy.redirect, false);
  assert.equal(strategy.sectionNav, "strategy");

  const sheet = gameHead({ site, lang: en, languages, subpath: "scoresheet/", styles: ["/assets/x.css"] });
  assert.deepEqual(sheet.stylesheets, ["/assets/core/core.css", "/assets/core/sheet.css", "/assets/styles.css", "/assets/x.css"]);
  assert.equal(sheet.sectionNav, null);

  const notFound = gameHead({ site, lang: en, languages, subpath: "", notFound: true });
  assert.equal(notFound.noindex, true);
  assert.equal(notFound.canonical, null);
  assert.deepEqual(notFound.alternates, []);
  assert.deepEqual(notFound.jsonLd, []);
  assert.equal(notFound.redirect, false);
  assert.equal(notFound.sectionNav, null);

  assert.equal(gameHead({ site: { ...site, indexable: false }, lang: en, languages }).noindex, true);
  assert.equal(gameHead({ site: { ...site, game: { ...game, status: "draft" } }, lang: en, languages }).noindex, true);
});

test("structured data of a game page: WebSite in every language, Article on content pages, breadcrumbs", () => {
  const deT = { ...de, t: { pgStrategy: "Strategie", pgSheet: "Spielblock" } };
  const start = gameStructuredData({ site, lang: deT, sub: "", pageTitle: "Shithead Regeln", pageDescription: "Regeln" });
  assert.deepEqual(start.map((d) => d["@type"]), ["WebSite", "Article"]);
  assert.equal(start[0].inLanguage, "de");
  assert.equal(start[0].url, "https://shitheadgame.de/de/");

  // Own domain: game › page
  const sheet = gameStructuredData({ site, lang: deT, sub: "scoresheet/" });
  assert.deepEqual(sheet.map((d) => d["@type"]), ["BreadcrumbList"]);
  assert.deepEqual(sheet[0].itemListElement.map((i) => [i.name, i.item]), [["Shithead", "https://shitheadgame.de/de/"], ["Spielblock", "https://shitheadgame.de/de/scoresheet/"]]);

  // Below hostelgames.com: Hostelgames › game (› page)
  const below = { ...site, game: { ...game, name: "Kniffel" }, hubUrl: (code) => (code === "de" ? "https://hostelgames.com/de/" : "https://hostelgames.com/") };
  const kde = { ...deT, url: "https://hostelgames.com/kniffel/de/" };
  const home = gameStructuredData({ site: below, lang: kde, sub: "" });
  assert.deepEqual(home.at(-1).itemListElement.map((i) => i.item), ["https://hostelgames.com/de/", "https://hostelgames.com/kniffel/de/"]);
  const strat = gameStructuredData({ site: below, lang: kde, sub: "strategy/" });
  assert.deepEqual(strat.at(-1).itemListElement.map((i) => i.name), ["Hostelgames", "Kniffel", "Strategie"]);

  // Never HowTo or FAQPage
  assert.ok(![...start, ...sheet, ...home, ...strat].some((d) => ["HowTo", "FAQPage"].includes(d["@type"])));
});

test("breadcrumbList needs at least two steps", () => {
  assert.equal(breadcrumbList([{ name: "A", url: "https://a/" }]), null);
  assert.equal(breadcrumbList([{ name: "A", url: "https://a/" }, null, { name: "", url: "https://b/" }]), null);
  assert.equal(breadcrumbList([{ name: "A", url: "https://a/" }, { name: "B", url: "https://a/b/" }]).itemListElement[1].position, 2);
});

test("header class by kind of header", () => {
  assert.equal(headerClass("hero"), "hero");
  assert.equal(headerClass("sheet"), "hero hero-small");
  assert.equal(headerClass("notfound"), "hero notfound");
  assert.equal(headerClass(undefined), "hero");
});

test("alternate links with translated folders", () => {
  const folders = { en: "who-goes-first/", de: "wer-faengt-an/" };
  assert.deepEqual(alternateLinks(languages, (l) => folders[l.code]), [
    { hreflang: "en", href: "https://shitheadgame.de/who-goes-first/" },
    { hreflang: "de", href: "https://shitheadgame.de/de/wer-faengt-an/" },
    { hreflang: "x-default", href: "https://shitheadgame.de/who-goes-first/" },
  ]);
});

test("language menu and redirect", () => {
  assert.deepEqual(languageLinks(languages, de, "strategy/").map((l) => [l.href, l.current]), [["/strategy/", false], ["/de/strategy/", true]]);
  assert.deepEqual(languageLinks(languages, en, "", { en: "a/", de: "b/" }).map((l) => l.href), ["/a/", "/de/b/"]);
  assert.deepEqual(redirectTargets(languages, { pathPrefix: "/hostelgames/shitheadgame/" }, "play/"), [
    { code: "en", path: "/hostelgames/shitheadgame/", sub: "play/" },
    { code: "de", path: "/hostelgames/shitheadgame/de/", sub: "play/" },
  ]);
});

test("page tabs follow pages in game.json, play last, none with one page", () => {
  const t = { pgRules: "Rules", pgStrategy: "Strategy", pgQuick: "Quick", pgSheet: "Sheet" };
  const tabs = pageTabs({ pages: ["rules", "play", "quickstart"] }, t, { navPlay: "Play" }, "/de/", "quickstart/");
  assert.deepEqual(tabs, [
    { href: "/de/", label: "Rules", current: false, play: false },
    { href: "/de/quickstart/", label: "Quick", current: true, play: false },
    { href: "/de/play/", label: "Play", current: false, play: true },
  ]);
  assert.deepEqual(pageTabs({ pages: ["rules"] }, t, {}, "/", ""), []);
});

test("page tabs: more is called navMore, variants has no tab, a language without the page shows none", () => {
  const t = { pgRules: "Rules", pgStrategy: "Strategy", navMore: "More" };
  const game = { pages: ["rules", "strategy", "more", "variants"], pageLanguages: { more: ["en", "de"], variants: ["en", "de"] } };
  const labels = (code) => pageTabs(game, t, {}, "/", "", code).map((tab) => tab.label);
  assert.deepEqual(labels("de"), ["Rules", "Strategy", "More"]);
  assert.deepEqual(labels("fr"), ["Rules", "Strategy"]);
  assert.deepEqual(pageTabs({ pages: ["rules", "adults"] }, { pgRules: "Questions", pgAdults: "18+" }, {}, "/", "adults/").map((tab) => [tab.label, tab.current]), [["Questions", false], ["18+", true]]);
});

test("own pages: tab, section bar and structured data from their name", () => {
  const game = { name: "Swap", pages: ["rules", "ideas"], sections: ["setup"], ideasSections: ["kitchen", "faq"] };
  const t = { pgRules: "Play", rules: { nav: { faq: "FAQ" } }, ideas: { tab: "Gift ideas", nav: { kitchen: "Kitchen" } } };
  assert.deepEqual(pageTabs(game, t, {}, "/de/", "ideas/").map((tab) => [tab.href, tab.label, tab.current]), [["/de/", "Play", false], ["/de/ideas/", "Gift ideas", true]]);
  assert.deepEqual(sectionNavItems(t, game, "ideas"), [["kitchen", "Kitchen", ""], ["faq", "FAQ", ""]]);
});

test("menu categories", () => {
  const cats = menuCategories([{ key: "dice", href: "/dice/" }], { navDice: "Dice games" });
  assert.deepEqual(cats, [{ href: "/dice/", emoji: "🎲", label: "Dice games" }]);
});

test("hero texts by page", () => {
  const t = { h1: "Shithead", sub: "Intro", rules: { h1: "Rules", h1sub: "of Shithead" }, strategy: { h1: "Tips", h1sub: "", sub: "Win more" } };
  assert.deepEqual(heroTexts(t, ""), { heading: "Rules", second: "of Shithead", intro: "Intro" });
  assert.deepEqual(heroTexts(t, "quickstart/"), { heading: "Shithead", second: "", intro: "Intro" });
  assert.deepEqual(heroTexts(t, "strategy/"), { heading: "Tips", second: "", intro: "Win more" });
});

test("fact sheet", () => {
  const info = { luck: "Luck", skill: "Skill", players1: "2–3", mode1: "duel", players2: "4–6", mode2: "party" };
  const fs = factsheetOf(info, { scales: [["luck", "skill", 35]], people: [1, 3] });
  assert.equal(fs.id, "factsheet");
  assert.deepEqual(fs.scales, [{ from: "Luck", to: "Skill", value: 35 }]);
  assert.deepEqual(fs.groups, [
    { players: "2–3", mode: "duel", people: 1 },
    { players: "4–6", mode: "party", people: 3 },
  ]);
  assert.equal(factsheetOf(info, { id: "glance" }).id, "glance");
});

test("section bars", () => {
  assert.deepEqual(secnavLinks([["setup", "Setup"], ["/de/", "Home", "x"], ["#faq", "FAQ"]]), [
    { href: "#setup", label: "Setup", cls: undefined },
    { href: "/de/", label: "Home", cls: "x" },
    { href: "#faq", label: "FAQ", cls: undefined },
  ]);
  const t = { rules: { nav: { setup: "Setup", faq: "FAQ", practice: "Quiz" } }, strategy: { nav: { mistakes: "Mistakes" } } };
  assert.deepEqual(sectionNavItems(t, game), [["setup", "Setup", ""], ["faq", "FAQ", ""], ["practice", "Quiz", "js-only"]]);
  assert.deepEqual(sectionNavItems(t, game, "strategy"), [["mistakes", "Mistakes", ""]]);
});

test("class of a special card", () => {
  assert.equal(specialClass({ kind: "any", wide: true }), "any wide");
  assert.equal(specialClass({ wide: true }), "wide");
  assert.equal(specialClass({}), "");
});

test("quiz block", () => {
  assert.equal(quizOf({}, "", {}), null);
  const list = quizOf({ quiz: { h: "Quiz", questions: [{}] }, quick: { tryH: "Try it" } }, "quickstart/", {});
  assert.equal(list.h, "Try it");
  assert.equal(list.script, "/assets/core/quiz-list.js");
  const own = quizOf({ quiz: { h: "Quiz" } }, "", { quiz: true });
  assert.equal(own.h, "Quiz");
  assert.equal(own.script, "/assets/quiz.js");
});

test("settings of the game against bots", () => {
  assert.deepEqual(playSettings(), { bots: [1, 2, 3, 4], botsDefault: 2, levels: ["easy", "normal"], levelDefault: "normal" });
  assert.deepEqual(playSettings({ bots: [1, 2], levels: ["normal"] }).levels, ["normal"]);
});

test("scriptJson: JSON for a script element that no text can end early, read back unchanged", () => {
  const data = { q: "Is </script><b>x</b> & y allowed?", list: [1, "a<b"] };
  const json = scriptJson(data);
  assert.ok(!json.includes("<") && !json.includes(">") && !json.includes("&"));
  assert.deepEqual(JSON.parse(json), data);
});

test("gearParts: [text](dice) to the hub, [text](sheet) to the own score sheet or the hub", () => {
  const hub = { dice: "https://hostelgames.com/de/wuerfel-online/", sheets: "https://hostelgames.com/de/online-spielbloecke/" };
  const home = "https://hostelgames.com/kniffel/de/";
  assert.deepEqual(gearParts("[5 Würfel](dice), [Block & Stift](sheet)", { game: { pages: ["rules", "scoresheet"] }, home, hub }), [
    { text: "5 Würfel", href: hub.dice },
    { text: ", ", href: null },
    { text: "Block & Stift", href: `${home}scoresheet/` },
  ]);
  assert.deepEqual(gearParts("1 die, [paper & pen](sheet)", { game: { pages: ["rules"] }, home, hub }), [
    { text: "1 die, ", href: null },
    { text: "paper & pen", href: hub.sheets },
  ]);
  assert.deepEqual(gearParts("[5 Würfel](dice), [Block & Stift](sheet)", { game: { slug: "kniffel", dice: { count: 5, hold: true, rolls: 3 }, pages: ["rules", "scoresheet"] }, home, hub }), [
    { text: "5 Würfel", href: `${hub.dice}?game=kniffel` },
    { text: ", ", href: null },
    { text: "Block & Stift", href: `${home}scoresheet/` },
  ]);
  assert.deepEqual(gearParts("52 cards", { game: { pages: ["rules"] }, home, hub }), [{ text: "52 cards", href: null }]);
  assert.throws(() => gearParts("[cup](drinks)", { game: {}, home, hub }), /unknown link/);
});

test("gameNoteParts: a link only to a game the site shows", () => {
  const hrefOf = (slug) => (slug === "president" ? "https://hostelgames.com/president/" : undefined);
  assert.deepEqual(gameNoteParts("Read the [President rules](president).", hrefOf), [
    { text: "Read the ", href: null },
    { text: "President rules", href: "https://hostelgames.com/president/" },
    { text: ".", href: null },
  ]);
  assert.deepEqual(gameNoteParts("[Mäxchen](maexchen-trinkspiel)", hrefOf), [{ text: "Mäxchen", href: null }]);
});
