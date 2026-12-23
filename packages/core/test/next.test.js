// Tests for the "Weiter"-Kästen (lib/next.js). Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextStepItems, nextTargets, nextText } from "../lib/next.js";

const ALL = ["rules", "strategy", "quickstart"];

test("rules page: strategy, then score sheet – or the game against bots – or the quick start", () => {
  assert.deepEqual(nextTargets("rules", ALL), ["strategy", "quickstart"]);
  assert.deepEqual(nextTargets("rules", [...ALL, "scoresheet"]), ["strategy", "scoresheet"]);
  assert.deepEqual(nextTargets("rules", [...ALL, "play"]), ["strategy", "play"]);
  assert.deepEqual(nextTargets("rules", [...ALL, "play", "scoresheet"]), ["strategy", "scoresheet"]);
  assert.deepEqual(nextTargets("rules", ["rules", "quickstart"]), ["quickstart"]);
});

test("strategy page: rules first, then score sheet, game against bots or quick start", () => {
  assert.deepEqual(nextTargets("strategy", ALL), ["rules", "quickstart"]);
  assert.deepEqual(nextTargets("strategy", [...ALL, "scoresheet"]), ["rules", "scoresheet"]);
  assert.deepEqual(nextTargets("strategy", [...ALL, "play"]), ["rules", "play"]);
});

test("quick start: rules, then score sheet or strategy; tools: rules and quick start", () => {
  assert.deepEqual(nextTargets("quickstart", ALL), ["rules", "strategy"]);
  assert.deepEqual(nextTargets("quickstart", [...ALL, "scoresheet", "play"]), ["rules", "scoresheet"]);
  assert.deepEqual(nextTargets("scoresheet", [...ALL, "scoresheet"]), ["rules", "quickstart"]);
  assert.deepEqual(nextTargets("play", [...ALL, "play"]), ["rules", "quickstart"]);
});

test("more: variants first, then rules and strategy; variants: rules, then more", () => {
  assert.deepEqual(nextTargets("more", [...ALL, "more"]), ["rules", "strategy"]);
  assert.deepEqual(nextTargets("more", [...ALL, "more", "variants"]), ["variants", "rules"]);
  assert.deepEqual(nextTargets("variants", [...ALL, "more", "variants"]), ["rules", "more"]);
});

test("adults: a game without strategy and quick start still has two boxes on every page", () => {
  const pages = ["rules", "adults", "more"];
  assert.deepEqual(nextTargets("rules", pages), ["adults", "more"]);
  assert.deepEqual(nextTargets("adults", pages), ["rules", "more"]);
  assert.deepEqual(nextTargets("more", pages), ["rules", "adults"]);
  assert.deepEqual(nextTargets("rules", [...ALL, ...pages.slice(1)]), nextTargets("rules", ALL));
});

test("own pages: the rules lead to them, they lead to the rules and to each other", () => {
  const pages = ["rules", "swap", "ideas", "extras"];
  assert.deepEqual(nextTargets("rules", pages), ["swap", "ideas"]);
  assert.deepEqual(nextTargets("ideas", pages), ["rules", "swap"]);
  assert.deepEqual(nextTargets("swap", pages), ["rules", "ideas"]);
  const t = { rules: { ctaIdeasH: "Ideas?", ctaIdeasP: "Fifty", ctaIdeasBtn: "Go" }, strategy: { ctaRulesH: "Rules?", ctaRulesP: "All", ctaRulesBtn: "Read" } };
  assert.deepEqual(nextStepItems(t, "/de/", "extras/", ["rules", "ideas", "extras"]), [["Rules?", "All", "/de/", "Read"], ["Ideas?", "Fifty", "/de/ideas/", "Go"]]);
});

test("texts: the page's own first, then the standard texts, then the other pages; missing text = error", () => {
  const t = {
    strategy: { ctaRulesH: "Strategy: rules", ctaQuickP: "Quick from the strategy page" },
    quick: { ctaRulesH: "Quick: rules" },
    next: { ctaSheetH: "Standard sheet" },
    rules: { ctaSheetH: "Rules: sheet" },
  };
  assert.equal(nextText(t, "quickstart", "rules", "H"), "Quick: rules");
  assert.equal(nextText(t, "strategy", "rules", "H"), "Strategy: rules");
  assert.equal(nextText(t, "rules", "quickstart", "P"), "Quick from the strategy page");
  assert.equal(nextText(t, "rules", "scoresheet", "H"), "Rules: sheet");
  assert.equal(nextText(t, "strategy", "scoresheet", "H"), "Standard sheet");
  assert.throws(() => nextText(t, "rules", "strategy", "Btn"), /ctaStratBtn/);
});

test("items: heading, text, address in the language folder, button", () => {
  const t = { strategy: { ctaRulesH: "H", ctaRulesP: "P", ctaRulesBtn: "B", ctaQuickH: "QH", ctaQuickP: "QP", ctaQuickBtn: "QB" } };
  assert.deepEqual(nextStepItems(t, "/de/", "strategy/", ALL), [
    ["H", "P", "/de/", "B"],
    ["QH", "QP", "/de/quickstart/", "QB"],
  ]);
});
