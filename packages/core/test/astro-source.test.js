// Tests for reading .astro files with Astro's parser (lib/astro-source.js): special parts, section ids, elements.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { elements, importsFrom, parseAstro, sectionIds, specialParts } from "../lib/astro-source.js";

const PAGE = `---
import { Rolls, Tariff as Table } from "@hostelgames/core/components";
import Local from "../art/local.astro";
const { name } = Astro.props;
---
{name === "rolls" && (<Rolls items={figures.rolls(t)} label={r.exAlt} />)}
{"table" === name && <Table {...figures.scoring(t)} />}
{["a", "b"].includes(name) && (
  <div class="x">It's {"}"} a <b>{t.y}</b></div>
)}
{name === "local" && <Local />}
{name === "two" && (<><Rolls items={[]} /><Rolls items={[]} /></>)}
`;

test("special parts: names and whether a part is one core component", () => {
  const parts = specialParts(parseAstro(PAGE));
  assert.deepEqual(parts, [
    { names: ["rolls"], component: "Rolls" },
    { names: ["table"], component: "Tariff" },
    { names: ["a", "b"], component: null },
    { names: ["local"], component: null },
    { names: ["two"], component: null },
  ]);
  assert.deepEqual(importsFrom(parseAstro(PAGE), "@hostelgames/core/components"), { Rolls: "Rolls", Table: "Tariff" });
});

test("section ids: section elements, core section components, the quiz", () => {
  const file = parseAstro(`<section id="setup"><h2>x</h2></section>
<Section
  id="swap" h={r.swapH}>x</Section>
<Faq texts={r.faq} />
<Variants items={r.variants} id="house-rules" />
<Section id={dynamic} />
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
