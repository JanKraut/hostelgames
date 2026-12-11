// Tests for the helpers of the special parts' data (lib/figures.js) and every game's figures.js.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { cardValues, escapeHtml, numberedRows, oddsItems, textCards } from "../lib/figures.js";
import games from "../lib/games.js";
import { readTexts } from "../lib/texts.js";
import { standardTexts } from "../lib/languages.js";

test("card values", () => {
  assert.deepEqual(cardValues([["A", "♠", "1"]]), [{ cards: [["A", "♠"]], value: "1" }]);
  assert.deepEqual(cardValues([["K", "♥", "0"], ["K", "♠", "13"]], { best: "0" }).map((v) => v.best), [true, false]);
});

test("rows from numbered texts", () => {
  assert.deepEqual(numberedRows({ sc1: "Win", sc1v: "1", sc2: "Schneider", sc2v: "2" }, "sc", 2), [["Win", "1"], ["Schneider", "2"]]);
});

test("rule cards from text keys", () => {
  const texts = { c_aH: "Ace", c_aP: "Waterfall" };
  assert.deepEqual(textCards(texts, "c_", [["a", "A", "♠"]]), [{ card: ["A", "♠"], h: "Ace", p: "Waterfall" }]);
  assert.equal(textCards(texts, "c_", [["a", "A", "♠"]], { withId: true })[0].id, "a");
});

test("odds and escaping", () => {
  assert.deepEqual(oddsItems(["a six"], [[[[6, "held"]], "17 %"]]), [{ dice: [[6, "held"]], goal: "a six", pct: "17 %" }]);
  assert.equal(escapeHtml(`Tom & "Jerry" <b>'s`), "Tom &amp; &quot;Jerry&quot; &lt;b&gt;&#39;s");
});

test("every figures.js: each function works with the English texts and finds its texts", async () => {
  for (const game of games()) {
    const file = new URL("figures.js", game.dir);
    if (!existsSync(file)) continue;
    const t = { ...standardTexts("en"), ...readTexts(new URL("i18n/", game.dir), "en") };
    for (const [name, fn] of Object.entries(await import(file))) {
      if (typeof fn !== "function") continue;
      const data = fn(t);
      assert.ok(data, `${game.slug}: figures.${name}`);
      // No heading, text or name may be missing (undefined would print nothing); optional fields like list may
      const TEXTS = ["h", "p", "name", "goal", "text", "sub", "french"];
      assert.doesNotMatch(JSON.stringify(data, (k, v) => (v === undefined && TEXTS.includes(k) ? "__missing__" : v)), /__missing__/, `${game.slug}: figures.${name}`);
    }
  }
});
