import assert from "node:assert/strict";
import { test } from "node:test";
import { COMBOS, comboRoutes, inCombo, shownCombos } from "../lib/combos.js";

const game = (slug, tags, min = 2, max = 4) => ({ slug, tags, players: { min, max } });
const lang = (code, slug) => ({ code, path: code === "en" ? "/" : `/${code}/`, t: { combos: { a: { slug }, b: { slug: `${slug}-2` } } } });

test("inCombo: all tags, any tag, number of players, fixed games", () => {
  const combo = { any: ["cards", "dice"], all: ["two"], players: 3 };
  assert.equal(inCombo(combo, game("a", ["cards", "two"])), true);
  assert.equal(inCombo(combo, game("a", ["drinking", "two"])), false);
  assert.equal(inCombo(combo, game("a", ["cards"])), false);
  assert.equal(inCombo(combo, game("a", ["cards", "two"], 4, 6)), false);
  assert.equal(inCombo({ games: ["kingscup"] }, game("maexchen", ["drinking"])), false);
});

test("drafts are only in the preview", () => {
  const combos = [{ key: "a", draft: true }, { key: "b" }];
  assert.equal(shownCombos({ indexable: true }, combos).length, 1);
  assert.equal(shownCombos({ indexable: false }, combos).length, 2);
});

test("comboRoutes: below the parent page or combination", () => {
  const combos = [{ key: "a", parent: "cards" }, { key: "b", parent: "a" }];
  const routes = comboRoutes([lang("en", "x"), lang("de", "y")], combos, () => ({ en: "card-games/", de: "kartenspiele/" }));
  assert.deepEqual(routes.map((r) => r.path), ["/card-games/x/", "/de/kartenspiele/y/", "/card-games/x/x-2/", "/de/kartenspiele/y/y-2/"]);
});

test("comboRoutes: rejects a missing slug and a taken top-level folder", () => {
  assert.throws(() => comboRoutes([lang("en")], [{ key: "a" }], () => ({})), /slug/);
  assert.throws(() => comboRoutes([lang("en", "shithead")], [{ key: "a" }], () => ({}), ["shithead"]), /game or a language/);
});

test("every parent combination comes before its children", () => {
  const seen = new Set();
  for (const combo of COMBOS) {
    if (COMBOS.some((c) => c.key === combo.parent)) assert.ok(seen.has(combo.parent), combo.key);
    seen.add(combo.key);
  }
});
