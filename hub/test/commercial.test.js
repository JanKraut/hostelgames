// Commercial games (hub/lib/commercial.js): the real files load, the loader rejects what would break a page.
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import allGames from "@hostelgames/core/games";
import { commercialGames, commercialRoutes } from "../lib/commercial.js";

const languages = [{ code: "en", path: "/" }, { code: "de", path: "/de/" }];
const gameSlugs = allGames().map((game) => game.slug);

const answer = Array.from({ length: 45 }, (_, i) => `word${i}`).join(" ");
const file = (extra = "") => `---
slug: demo
title: Demo
tagline: Line
description: Short
seoT: Demo rules
answer: ${answer}
rules: https://example.com/rules.pdf
name: Demo
publisher: Maker
category: cards
players: { min: 2, max: 4 }
age: 8
date: 2026-12-01
checked: 2026-12-02
${extra}---
## Heading
Text
`;

/** A folder with one game "demo" whose en.md is the given text. */
function fixture(text) {
  const dir = mkdtempSync(join(tmpdir(), "commercial-"));
  mkdirSync(join(dir, "demo"));
  writeFileSync(join(dir, "demo", "en.md"), text);
  return pathToFileURL(`${dir}/`);
}

test("every game in hub/commercial/ loads, in every language", () => {
  const games = commercialGames([...languages, { code: "es", path: "/es/" }], { gameSlugs });
  assert.ok(games.length >= 6);
  for (const game of games) for (const code of ["en", "de", "es"]) assert.ok(game.langs[code].own, `${game.id}/${code}.md`);
});

test("a language without a file shows the English text and says so for the rules", () => {
  const [game] = commercialGames(languages, { dir: fixture(file()), gameSlugs });
  assert.equal(game.langs.de.own, false);
  assert.equal(game.langs.de.rulesLang, "en");
  assert.equal(game.langs.en.rulesLang, "");
  const routes = commercialRoutes(languages, [game], { en: "shop/", de: "laden/" });
  assert.deepEqual(routes.map((r) => r.path), ["/shop/demo/", "/de/laden/demo/"]);
});

test("drafts are left out on an indexable site", () => {
  assert.equal(commercialGames(languages, { dir: fixture(file("draft: true\n")), gameSlugs, indexable: true }).length, 0);
});

test("too long titles, short answers, unsafe links, unknown games and categories are rejected", () => {
  const broken = file("games: [nothing]\n")
    .replace("category: cards", "category: boards")
    .replace("Demo rules", "x".repeat(61))
    .replace(answer, "too short")
    .replace("https://example.com/rules.pdf", "http://example.com/rules.pdf");
  assert.throws(() => commercialGames(languages, { dir: fixture(broken), gameSlugs }), (error) =>
    [/seoT is longer/, /answer has 2 words/, /rules must be a https/, /no game "nothing"/, /category must be one of/].every((part) => part.test(error.message)));
});
