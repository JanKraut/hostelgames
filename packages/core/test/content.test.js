// Tests for the content of pages as data (lib/content.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { contentKeys, contentProblems, figuresOf, fromData, quickOf, sectionsOf, splitContent, textOf } from "../lib/content.js";
import games from "../lib/games.js";
import { readTexts } from "../lib/texts.js";

const game = () =>
  splitContent({
    pages: ["rules", "strategy", "quickstart"],
    sections: [
      { id: "setup", h: "setupH", lead: "setupLead", content: [{ sub: "dealH" }, { list: ["a", "b"] }, { figure: "deal" }] },
      { id: "how-to-play", h: "playH", content: [{ sub: "turnH" }, { steps: "playS" }, { p: "/goal" }] },
      "variants",
      "faq",
      "practice",
    ],
    strategySections: [{ id: "principle", h: "principleH", lead: "principle", content: [{ sub: "upH" }, { strats: "items" }] }, "mistakes"],
    quickstart: { content: [{ rule: ["ruleH", "rule"], icon: "4" }, { block: "/rules.playH", content: [{ note: "n" }, { figure: "rows" }] }] },
  });
const t = {
  goal: "Win",
  rules: { setupH: "Setup", setupLead: "Lead", dealH: "Deal", a: "A", b: "B", playH: "Play", turnH: "Turn", playS: [{ h: "1", p: "x" }] },
  strategy: { principleH: "P", principle: "Lead", upH: "Up", items: ["i"] },
  quick: { h: "Cheat", ruleH: "R", rule: "r", n: "note" },
};

test("game.json: sections stay a list of anchors, the content goes to game.content", () => {
  const g = game();
  assert.deepEqual(g.sections, ["setup", "how-to-play", "variants", "faq", "practice"]);
  assert.deepEqual(g.strategySections, ["principle", "mistakes"]);
  assert.ok(fromData(g, "rules") && fromData(g, "strategy") && fromData(g, "quickstart"));
  assert.equal(g.quickstart, undefined);
  for (const page of ["rules", "strategy", "quickstart"]) assert.deepEqual(contentProblems(g, page), []);
});

test("plain lists of anchors are not built from data", () => {
  const g = splitContent({ sections: ["setup", "how-to-play", "variants", "faq"] });
  assert.equal(fromData(g, "rules"), false);
  assert.deepEqual(g.sections, ["setup", "how-to-play", "variants", "faq"]);
});

test("keys: texts of the page, with / from the top", () => {
  assert.equal(textOf(t, "rules", "setupH"), "Setup");
  assert.equal(textOf(t, "rules", "playS.0.h"), "1");
  assert.equal(textOf(t, "rules", "/goal"), "Win");
  assert.equal(textOf(t, "quickstart", "/rules.playH"), "Play");
  assert.deepEqual(contentKeys(game(), "rules"), ["setupH", "setupLead", "dealH", "a", "b", "playH", "turnH", "playS", "/goal"]);
});

test("sections with their texts; opening sub heading closer only without lead (strategy: always)", () => {
  const [setup, play, variants] = sectionsOf(game(), "rules", t);
  assert.equal(setup.blocks[0].first, false);
  assert.equal(play.blocks[0].first, true);
  assert.deepEqual(setup.blocks[1], { type: "list", texts: ["A", "B"] });
  assert.deepEqual(variants, { id: "variants", standard: true });
  assert.equal(sectionsOf(game(), "strategy", t)[0].blocks[0].first, true);
  const quick = quickOf(game(), t);
  assert.equal(quick.two, true);
  assert.equal(quick.blocks[1].h, "Play");
  assert.deepEqual(quick.blocks[1].content[0], { type: "note", text: "note" });
});

test("figures and problems", () => {
  assert.deepEqual(figuresOf(game(), "rules"), [{ name: "deal", section: "setup" }]);
  assert.deepEqual(figuresOf(game(), "quickstart").map((f) => f.name), ["rows"]);
  const bad = splitContent({ sections: [{ id: "setup", h: "x", content: [{ p: "a", note: "b" }, { html: "<p>" }] }, "swap"] });
  const problems = contentProblems(bad, "rules");
  assert.equal(problems.length, 3);
  assert.match(problems.join("\n"), /"swap" needs/);
});

test("hints to other games ({ game: key }) name another game that exists, in German and English", () => {
  const all = games();
  const slugs = all.map((g) => g.slug);
  for (const g of all) {
    const keys = Object.values(g.content).flatMap((page) => (Array.isArray(page) ? page : [])).flatMap((entry) => entry.content ?? []).filter((block) => block.game).map((block) => block.game);
    for (const code of keys.length ? ["en", "de"] : []) {
      for (const key of keys) {
        const text = textOf(readTexts(new URL("i18n/", g.dir), code), "rules", key);
        const linked = [...text.matchAll(/\]\(([^)]*)\)/g)].map((m) => m[1]);
        assert.ok(linked.length, `${g.slug} ${code}: no link in "${text}"`);
        for (const slug of linked) assert.ok(slug !== g.slug && slugs.includes(slug), `${g.slug} ${code}: (${slug})`);
      }
    }
  }
});
