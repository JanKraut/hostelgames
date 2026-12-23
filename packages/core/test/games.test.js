// Tests for game.json (lib/games.js) and the languages (lib/languages.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import games, { gameTitle, readGame, visibleGames } from "../lib/games.js";
import { createLanguages } from "../lib/languages.js";

const BASE = {
  slug: "kniffel",
  name: "Kniffel",
  category: "dice",
  status: "draft",
  languages: ["en", "de"],
  pages: ["rules"],
  sections: [{ id: "setup", h: "setupH", content: [] }, { id: "how-to-play", h: "playH", content: [] }, { id: "scoring", h: "winH", content: [] }, "variants", "faq"],
};
/** Sections with content from a list of anchors (standard ones stay plain). */
const sec = (ids) => ids.map((id) => (["variants", "faq", "practice"].includes(id) ? id : { id, h: "h", content: [] }));

/** Writes a game folder with game.json and the given page files (figures/rules.astro, pages/play.astro …),
 *  returns the game.json path. */
function gameDir(json, templates = [], texts = {}) {
  const dir = mkdtempSync(join(tmpdir(), "game-"));
  mkdirSync(join(dir, "figures"), { recursive: true });
  mkdirSync(join(dir, "pages"), { recursive: true });
  mkdirSync(join(dir, "i18n"), { recursive: true });
  for (const file of templates) writeFileSync(join(dir, file), "");
  for (const [code, content] of Object.entries(texts)) writeFileSync(join(dir, `i18n/${code}.json`), JSON.stringify(content));
  writeFileSync(join(dir, "game.json"), JSON.stringify(json));
  return join(dir, "game.json");
}

test("a minimal draft game is valid; folder without domain is the slug", () => {
  const game = readGame(gameDir(BASE));
  assert.equal(game.path, "kniffel");
  assert.deepEqual(game.related, []);
});

test("folder = domain without its ending", () => {
  assert.equal(readGame(gameDir({ ...BASE, domain: "https://kniffelgame.de" })).path, "kniffelgame");
});

for (const [what, change, message] of [
  ["category missing", { category: undefined }, /"category"/],
  ["unknown category", { category: "board" }, /"category" must be one of cards, dice, drinking/],
  ["status missing",{ status: undefined }, /"status"/],
  ["unknown status", { status: "beta" }, /"status"/],
  ["languages as a number", { languages: 15 }, /"languages" must be a list/],
  ["unknown language", { languages: ["en", "de", "xx"] }, /unknown language "xx"/],
  ["without German", { languages: ["en"] }, /must contain "de"/],
  ["language twice", { languages: ["en", "de", "de"] }, /twice/],
  ["unknown page", { pages: ["rules", "faq"] }, /unknown page "faq"/],
  ["without rules", { pages: [] }, /must contain "rules"/],
  ["sections missing", { sections: undefined }, /the content of the page "rules"/],
  ["section without faq", { sections: sec(["setup", "how-to-play", "variants"]) }, /must contain "faq"/],
  ["old section name", { sections: sec(["setup", "turn", "variants", "faq"]) }, /use "how-to-play"/],
  ["section twice", { sections: sec(["setup", "how-to-play", "variants", "faq", "faq"]) }, /twice/],
  ["scoring before how-to-play", { sections: sec(["setup", "scoring", "how-to-play", "variants", "faq"]) }, /in this order/],
  ["path set by hand", { path: "foo" }, /remove "path"/],
  ["tagline in game.json", { tagline: "Test" }, /remove "tagline"/],
  ["bad players", { players: { min: 4, max: 2 } }, /"players"/],
  ["bad alternateName", { alternateName: "Shithead" }, /"alternateName"/],
]) {
  test(`error: ${what}`, () => {
    assert.throws(() => readGame(gameDir({ ...BASE, ...change })), message);
  });
}

test("pages and page files must agree, both ways", () => {
  assert.throws(() => readGame(gameDir({ ...BASE, pages: ["rules", "play"] })), /pages\/play\.astro is missing/);
  assert.throws(() => readGame(gameDir(BASE, ["figures/rules.astro", "pages/play.astro"])), /"pages" must contain "play"/);
  assert.throws(() => readGame(gameDir(BASE, ["figures/strategy.astro"])), /"pages" must contain "strategy"/);
  assert.ok(readGame(gameDir({ ...BASE, pages: ["rules", "play"] }, ["figures/rules.astro", "pages/play.astro"])));
  assert.ok(readGame(gameDir({ ...BASE, pages: ["rules", "scoresheet"] }, ["pages/scoresheet.astro"])));
});

test("factsheet: scales with two info texts and 0–100, two groups of 1–3 people", () => {
  const ok = { scales: [["luck", "skill", 35], ["easy", "complex", 0]], people: [1, 3] };
  assert.ok(readGame(gameDir({ ...BASE, factsheet: ok })));
  assert.ok(readGame(gameDir({ ...BASE, factsheet: { ...ok, id: "steckbrief" } })));
  assert.throws(() => readGame(gameDir({ ...BASE, factsheet: { ...ok, scales: [["luck", "skill", 120]] } })), /factsheet\.scales/);
  assert.throws(() => readGame(gameDir({ ...BASE, factsheet: { ...ok, people: [2] } })), /factsheet\.people/);
  assert.throws(() => readGame(gameDir({ ...BASE, factsheet: { ...ok, id: "Fact Sheet" } })), /factsheet\.id/);
});

test("dice: optional preset for Online Dice (count 1–6, optional hold, rolls, hidden)", () => {
  assert.ok(readGame(gameDir({ ...BASE, dice: { count: 5, hold: true, rolls: 3 } })));
  assert.ok(readGame(gameDir({ ...BASE, dice: { count: 2, hidden: true } })));
  assert.ok(readGame(gameDir({ ...BASE, dice: { count: 1 } })));
  assert.throws(() => readGame(gameDir({ ...BASE, dice: 5 })), /"dice" must be an object/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 0 } })), /"dice\.count"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 7 } })), /"dice\.count"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 5, hold: "yes" } })), /"dice\.hold"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 5, rolls: 0 } })), /"dice\.rolls"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 2, hidden: 1 } })), /"dice\.hidden"/);
  assert.ok(readGame(gameDir({ ...BASE, dice: { count: 2, hidden: true, sum: false } })));
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 5, rolls: 11 } })), /"dice\.rolls"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 2, sum: "no" } })), /"dice\.sum"/);
  assert.throws(() => readGame(gameDir({ ...BASE, dice: { count: 2, sides: 20 } })), /unknown field/);
});

test("languages: codes from game.json, menu order and flags from the core, texts with fallback", () => {
  const file = gameDir({ ...BASE, languages: ["de", "en", "es-419"] }, [], {
    en: { title: "Rules", extra: "Extra" },
    de: { title: "Regeln" },
    "es-419": { title: "Reglas" },
  });
  const site = { origin: "https://example.com", pathPrefix: "/", game: readGame(file) };
  const langs = createLanguages(site, pathToFileURL(file.replace("game.json", "i18n/")));
  assert.deepEqual(langs.map((l) => l.code), ["en", "de", "es-419"]); // core order, English first
  assert.equal(langs[1].flag, "🇩🇪");
  assert.equal(langs[1].t.title, "Regeln");
  assert.equal(langs[1].t.extra, "Extra"); // missing text → English
  assert.deepEqual(langs[2].fallback, []); // es is not offered, so English fills the gap
  assert.equal(langs[2].htmlLang, "es-419");
  assert.equal(langs[1].url, "https://example.com/de/");
});

test("the games in this repo are valid, drafts are hidden live", () => {
  const all = games();
  assert.ok(all.some((game) => game.slug === "shithead"));
  const live = visibleGames({ indexable: true });
  assert.ok(live.every((game) => game.status === "live"));
  assert.equal(visibleGames({ indexable: false }).length, all.length);
});

test("gameTitle: name or h1 and tagline of a language, then its fallback and English, then game.json", () => {
  const file = gameDir({ ...BASE, languages: ["en", "de", "es", "es-419"] }, [], {
    en: { h1: "Yatzy", tagline: "Five dice" },
    de: { h1: "Kniffel", tagline: "Fünf Würfel" },
    es: { h1: "Generala" },
    "es-419": { sub: "only what differs" },
  });
  const game = { ...readGame(file), dir: pathToFileURL(file.replace("game.json", "")) };
  assert.deepEqual(gameTitle(game, "de"), { name: "Kniffel", tagline: "Fünf Würfel" });
  assert.deepEqual(gameTitle(game, "es"), { name: "Generala", tagline: "Five dice" });
  assert.deepEqual(gameTitle(game, "es-419"), { name: "Generala", tagline: "Five dice" });
  assert.deepEqual(gameTitle(game, "fr"), { name: "Yatzy", tagline: "Five dice" });

  // "name" wins over "h1" (when the heading is more than the name), in every language.
  const named = gameDir(BASE, [], { en: { h1: "Kniffel in 3 minutes", name: "Kniffel" }, de: { h1: "Kniffel in 3 Minuten" } });
  assert.equal(gameTitle({ ...readGame(named), dir: pathToFileURL(named.replace("game.json", "")) }, "de").name, "Kniffel");

  // Without texts: the name from game.json, no tagline.
  const bare = gameDir(BASE);
  assert.deepEqual(gameTitle({ ...readGame(bare), dir: pathToFileURL(bare.replace("game.json", "")) }, "de"), { name: "Kniffel" });
});

test("every game in this repo has its name and tagline in en and de (hub page)", () => {
  for (const game of games()) {
    for (const code of ["en", "de"]) {
      const { name, tagline } = gameTitle(game, code);
      assert.ok(name && !/&nbsp;|</.test(name), `${game.slug} ${code}: name "${name}" – set "name" in common.json if "h1" is more than the name`);
      assert.ok(tagline, `${game.slug} ${code}: "tagline" missing in i18n/${code}/common.json`);
    }
  }
});

test("filter tags come from game.json", async () => {
  const { gameTags, minutesOf } = await import("../lib/games.js");
  assert.deepEqual(minutesOf("10–20 min"), [10, 20]);
  assert.deepEqual(minutesOf("30 min"), [30, 30]);
  assert.equal(minutesOf(undefined), null);
  const game = { ...BASE, category: "cards", pages: ["rules", "scoresheet"], players: { min: 2, max: 8 }, duration: "10–20 min" };
  assert.deepEqual(gameTags(game), ["cards", "two", "groups", "quick", "scoresheet"]);
  assert.deepEqual(gameTags({ ...game, players: { min: 4, max: 4 }, duration: "60–120 min", pages: ["rules", "play"] }), ["cards", "online"]);
  assert.deepEqual(gameTags({ ...game, category: "drinking", players: undefined, duration: undefined, pages: ["rules"], tags: ["nogear"] }), ["drinking", "nogear"]);
  assert.throws(() => readGame(gameDir({ ...BASE, tags: ["quick"] })), /unknown tag "quick"/);
  assert.equal(readGame(gameDir({ ...BASE, tags: ["nogear"] })).tags[0], "nogear");
});

test("files in art/ of every game are slots or its own parts (lib/slots.js)", async () => {
  const { slotProblems } = await import("../lib/slots.js");
  for (const game of games()) assert.deepEqual(slotProblems(new URL(".", game.dir).pathname), [], game.slug);
});

test("own pages: any name with its sections, needs both sides", () => {
  const own = { pages: ["rules", "ideas"], ideasSections: sec(["kitchen", "faq"]) };
  const read = (change) => readGame(gameDir({ ...BASE, ...change }));
  assert.deepEqual(read(own).ideasSections, ["kitchen", "faq"]);
  assert.deepEqual(read(own).content.ideas.length, 2);
  assert.throws(() => read({ pages: ["rules", "ideas"] }), /needs "ideasSections"/);
  assert.throws(() => read({ ideasSections: sec(["kitchen"]) }), /without the page "ideas"/);
  assert.throws(() => read({ pages: ["rules", "gift-ideas"], "gift-ideasSections": sec(["kitchen"]) }), /only lowercase letters/);
  assert.throws(() => read({ ...own, ideasSections: ["variants"] }), /ideasSections/);
});

test("pages more and variants: sections of their own, variants only with more, languages of a page", () => {
  const more = { pages: ["rules", "more"], moreSections: sec(["about", "faq"]) };
  const variants = { pages: ["rules", "more", "variants"], moreSections: sec(["about", "faq"]), variantsSections: sec(["order"]) };
  const read = (change) => readGame(gameDir({ ...BASE, languages: ["en", "de", "fr"], ...change }));
  assert.deepEqual(read(more).moreSections, ["about", "faq"]);
  assert.deepEqual(read(variants).variantsSections, ["order"]);
  assert.deepEqual(read({ pages: ["rules", "adults"], adultsSections: sec(["agree"]) }).adultsSections, ["agree"]);
  assert.throws(() => read({ pages: ["rules", "adults"] }), /adultsSections/);
  assert.throws(() => read({ pages: ["rules", "more"] }), /moreSections/);
  assert.throws(() => read({ moreSections: sec(["about"]) }), /without the page "more"/);
  assert.throws(() => read({ pages: ["rules", "variants"], variantsSections: sec(["order"]) }), /needs the page "more"/);

  assert.deepEqual(read({ ...more, pageLanguages: { more: ["en", "de"] } }).pageLanguages, { more: ["en", "de"] });
  assert.throws(() => read({ ...more, pageLanguages: { more: ["en"] } }), /with en and de/);
  assert.throws(() => read({ ...more, pageLanguages: { more: ["en", "de", "it"] } }), /no language "it"/);
  assert.throws(() => read({ ...more, pageLanguages: { strategy: ["en", "de"] } }), /pageLanguages\.strategy/);
  assert.throws(() => read({ ...more, pageLanguages: { rules: ["en", "de"] } }), /pageLanguages\.rules/);
});
