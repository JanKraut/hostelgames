// Tests for the standard texts (i18n/standard/) and how they are merged with a site's texts.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import games from "../lib/games.js";
import { createLanguages, LANGUAGES, STANDARD_TEXTS, standardTexts } from "../lib/languages.js";

/** Flattens {a: "x", info: {b: "y"}} to {"a": "x", "info.b": "y"}. */
const flatten = (object, prefix = "") =>
  Object.entries(object).reduce(
    (flat, [key, value]) => (value && typeof value === "object" ? { ...flat, ...flatten(value, `${prefix}${key}.`) } : { ...flat, [prefix + key]: value }),
    {},
  );

test("standard texts: complete in every language, only known texts, regional variants only what differs", () => {
  const english = flatten(standardTexts("en"));
  const keys = Object.keys(english).sort();
  assert.ok(keys.includes("shBtn") && keys.includes("info.luck"));
  // A language without a fallback language has every text; the others get theirs from a complete one.
  for (const { code, fallback = [] } of LANGUAGES) {
    if (!fallback.length) assert.deepEqual(keys.filter((key) => !(key in flatten(standardTexts(code)))), [], `${code}: standard texts missing`);
    for (const base of fallback) assert.ok(!LANGUAGES.find((lang) => lang.code === base).fallback, `${code}: fallback ${base} must be complete itself`);
  }

  const codes = LANGUAGES.map((lang) => lang.code);
  for (const file of readdirSync(STANDARD_TEXTS)) assert.ok(codes.includes(file.replace(/\.json$/, "")), `unknown language ${file}`);

  const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
  for (const { code, fallback = [] } of LANGUAGES) {
    const own = flatten(standardTexts(code));
    for (const [key, value] of Object.entries(own)) {
      assert.ok(key in english, `${code}: unknown text ${key}`);
      assert.ok(typeof value === "string" && value.trim(), `${code} › ${key}: empty`);
      assert.equal(placeholders(value), placeholders(english[key]), `${code} › ${key}: placeholders differ from en`);
      for (const base of fallback) assert.notEqual(value, flatten(standardTexts(base))[key], `${code} › ${key}: same as ${base}`);
    }
  }
});

test("a site gets the standard texts in its language, its own texts win", () => {
  const dir = mkdtempSync(join(tmpdir(), "standard-"));
  mkdirSync(join(dir, "i18n"));
  writeFileSync(join(dir, "i18n/en.json"), JSON.stringify({ title: "Rules", shH: "Share this guide", info: { timeN: "10" } }));
  writeFileSync(join(dir, "i18n/de.json"), JSON.stringify({ title: "Regeln" }));
  const site = { origin: "https://example.com", pathPrefix: "/", game: { languages: ["en", "de"] } };
  const [en, de] = createLanguages(site, pathToFileURL(join(dir, "i18n/")));

  assert.equal(en.t.shBtn, standardTexts("en").shBtn);
  assert.equal(en.t.shH, "Share this guide"); // the site's own text wins
  assert.equal(en.t.info.luck, standardTexts("en").info.luck); // sections are merged text by text
  assert.equal(en.t.info.timeN, "10");
  // German: the core's German text, not the site's English one
  assert.equal(de.t.shBtn, standardTexts("de").shBtn);
  assert.equal(de.t.shH, standardTexts("de").shH);
  assert.equal(de.t.title, "Regeln");
});

test("menu texts (i18n/<code>.json): complete in every language", () => {
  const menu = (code) => JSON.parse(readFileSync(new URL(`../i18n/${code}.json`, import.meta.url), "utf8"));
  const keys = Object.keys(menu("en")).sort();
  for (const { code, fallback = [] } of LANGUAGES) {
    const own = menu(code);
    for (const key of Object.keys(own)) assert.ok(keys.includes(key) && own[key].trim(), `${code}: menu text ${key} unknown or empty`);
    if (!fallback.length) assert.deepEqual(keys.filter((key) => !(key in own)), [], `${code}: menu texts missing`);
  }
});

// Every text a core block shows is a standard text – or one of these, which each game writes itself.
// A new text in a block fails here until it is in i18n/standard/ (all languages) or on this list.
const FROM_GAME = [
  "h1", "sub", "goal", // header
  "nfCode", "nfP", "nfPunch", "nfBtnQuick", // optional
  "rules.h1", "rules.h1sub", "rules.varLead", "rules.variants", "rules.faq",
  "strategy.mistakes",
  "info.players", "info.mode", "info.timeN", "info.similar", "info.intro", "info.gearN", "info.gearAlt",
  "quiz.h", "quiz.lead", "quiz.q", "quiz.questions", "quiz.top", "quiz.mine", "quiz.card", "quick.tryH",
  "sheet.sub", "game.sub",
];

test("core blocks only use standard texts, or texts every game writes itself", () => {
  const read = (...files) => files.map((file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8").replace(/\{#[\s\S]*?#\}|^\s*(?:\/\/|\*|\/\*).*$/gm, "")).join("\n");
  // [texts, name of the variable in these files, files]
  const BLOCKS = [
    ["sheet", "s", ["components/ScoreSheet.astro", "components/HeadScoreSheet.astro"]],
    ["sheet", "t", ["assets/scoresheet.js", "assets/scoresheet-rounds.js"]],
    ["game", "g", ["components/BotGame.astro", "components/HeadBotGame.astro"]],
    ["game", "T", ["assets/play.js"]],
    ["quiz", "q", ["components/Quiz.astro", "components/QuizStage.astro"]],
    ["quiz", "text", ["assets/quiz.js", "assets/quiz-list.js"]],
    ["info", "i", ["components/Factsheet.astro", "components/FactsheetGear.astro", "components/FactsheetPlayers.astro"]],
    ["footer", "ft", ["components/GameFooter.astro"]],
    ["legal", "lt", ["components/GameFooter.astro", "components/ConsentBanner.astro", "components/CookieSettings.astro"]],
    ["", "t", ["components/ShareContent.astro", "components/ShareSection.astro", "components/SiteHead.astro", "components/ThemeSwitch.astro", "components/HeadHero.astro", "components/GameHeadNotFound.astro"]],
    ["", "lang.t", ["layouts/Game.astro", "components/GameFooter.astro"]],
  ];
  const english = flatten(standardTexts("en"));
  const used = [];
  for (const [space, name, files] of BLOCKS) {
    for (const [, key] of read(...files).matchAll(new RegExp(`(?<![\\w.])${name.replace(".", "\\.")}\\.([a-z][\\w.]*)`, "g"))) {
      const text = key.replace(/\.length$/, "");
      used.push(space ? `${space}.${text}` : text);
    }
  }
  // Labels of the setup fields: label: "optLimit"
  for (const [, key] of read("assets/scoresheet-rounds.js").matchAll(/label: "(opt\w+)"/g)) used.push(`sheet.${key}`);
  assert.ok(used.includes("sheet.who") && used.includes("legal.imprint") && used.includes("quiz.next"), "texts are found");

  const known = (key) => key in english || FROM_GAME.includes(key) || Object.keys(english).some((k) => k.startsWith(`${key}.`));
  assert.deepEqual([...new Set(used)].filter((key) => !known(key)), []);
});

test("scales of the fact sheet have standard texts", () => {
  const english = standardTexts("en");
  for (const game of games()) {
    for (const [left, right] of game.factsheet?.scales ?? []) for (const key of [left, right]) assert.ok(english.info[key], `${game.slug}: info.${key}`);
  }
});
