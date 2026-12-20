// Tests for reading .astro files with Astro's parser (lib/astro-source.js): special parts, section ids, elements.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { addresses, elements, importsFrom, parseAstro, sectionIds, specialParts } from "../lib/astro-source.js";

const PAGE = `---
import { DiceRolls, ScoreTable as Table } from "@hostelgames/core/components";
import Local from "../art/local.astro";
const { name } = Astro.props;
---
{name === "rolls" && (<DiceRolls items={figures.rolls(t)} label={r.exAlt} />)}
{"table" === name && <Table {...figures.scoring(t)} />}
{["a", "b"].includes(name) && (
  <div class="x">It's {"}"} a <b>{t.y}</b></div>
)}
{name === "local" && <Local />}
{name === "two" && (<><DiceRolls items={[]} /><DiceRolls items={[]} /></>)}
`;

test("special parts: names and whether a part is one core component", () => {
  const parts = specialParts(parseAstro(PAGE));
  assert.deepEqual(parts, [
    { names: ["rolls"], component: "DiceRolls" },
    { names: ["table"], component: "ScoreTable" },
    { names: ["a", "b"], component: null },
    { names: ["local"], component: null },
    { names: ["two"], component: null },
  ]);
  assert.deepEqual(importsFrom(parseAstro(PAGE), "@hostelgames/core/components"), { DiceRolls: "DiceRolls", Table: "ScoreTable" });
});

test("section ids: section elements, core section components, the quiz", () => {
  const file = parseAstro(`<section id="setup"><h2>x</h2></section>
<ContentSection
  id="swap" h={r.swapH}>x</ContentSection>
<Faq texts={r.faq} />
<Variants items={r.variants} id="house-rules" />
<ContentSection id={dynamic} />
<Quiz />`);
  assert.deepEqual(sectionIds(file), ["setup", "swap", "faq", "house-rules", "practice"]);
});

test("elements: name and plain attributes, others marked", () => {
  const [a, b] = elements(parseAstro(`<NextSteps items={x} />\n<div id="next-steps" hidden></div>`));
  assert.deepEqual([a.name, a.attributes.items], ["NextSteps", null]);
  assert.deepEqual([b.name, b.attributes.id, b.attributes.hidden], ["div", "next-steps", true]);
});

test("a syntax error names the file and line", () => {
  assert.throws(() => parseAstro("<p>{oops</p>", "figures/rules.astro"), /figures\/rules\.astro:1:\d+: /);
});

test("addresses: on HTML elements, with or without withPrefix(); components are left out", () => {
  const file = parseAstro(`<a href={withPrefix(lang.path)}>a</a><a href="/de/">b</a><a href="#faq">c</a><img src={pic} alt="" /><ScoreSheetCta href={lang.path} />`);
  assert.deepEqual(addresses(file), [
    { element: "a", attribute: "href", literal: null, prefixed: true },
    { element: "a", attribute: "href", literal: "/de/", prefixed: false },
    { element: "a", attribute: "href", literal: "#faq", prefixed: false },
    { element: "img", attribute: "src", literal: null, prefixed: false },
  ]);
});
