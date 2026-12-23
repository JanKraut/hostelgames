// Tests for the search index (astro/search.js), without Astro and without a browser: small pages instead of real ones.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { finishOutput } from "../assets.js";
import { NOT_SEARCHED, indexesOf, markPage } from "../search.js";
import { ROOT, target } from "../target.js";

const all = await target({});
const names = (sites) => indexesOf(sites).map(({ folder, sites: parts }) => [folder, parts.map((s) => s.name)]);

test("one index per domain: the hub with the games below it, a game with its own domain on its own", async () => {
  const [hub, ...games] = names(all.sites);
  assert.equal(hub[0], "");
  assert.ok(hub[1].includes("hub") && hub[1].includes("kniffel"));
  assert.ok(!hub[1].includes("shithead"));
  assert.deepEqual(games, [["shitheadgame/", ["shithead"]]]);
  assert.deepEqual(names((await target({ HG_SITES: "shithead" })).sites), [["", ["shithead"]]]);
  // Built alone, a game without a domain has none: its pages are in the hub's index.
  assert.deepEqual(names((await target({ HG_SITES: "kniffel" })).sites), []);
});

test("a page as Pagefind reads it: only header and main, with language, id and title", () => {
  const html = "<html><head></head><body><header class=\"hero\"><h1>A</h1></header><main class=\"wrap\"><b>10</b><small>min</small></main><footer>C</footer></body></html>";
  const page = markPage(html, { id: "hub/offline", lang: "de", title: "Karten \"&\" Würfel | Hostelgames", names: ["Mau-Mau"] });
  assert.match(page, /<meta data-pagefind-filter="game\[content\]" content="Mau-Mau"><\/head>/);
  assert.match(page, /<header data-pagefind-body data-pagefind-meta="title:Karten &quot;&amp;&quot; Würfel" class="hero">/);
  assert.match(page, /<main data-pagefind-body data-pagefind-filter="lang:de" data-pagefind-meta="id:hub\/offline" class="wrap">/);
  assert.match(page, /<b>10<\/b> <small>min<\/small>/);
  assert.throws(() => markPage("</head><main></main>", { id: "x/rules", lang: "en", title: "X" }), /x\/rules \(en\) has no <header/);
});

test("what is left out of the index still exists: a renamed class would let menus and lists of games in unnoticed", () => {
  const sources = ["packages/core/components", "packages/core/layouts", "hub", "games"].flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true }).filter((file) => file.endsWith(".astro")).map((file) => readFileSync(join(ROOT, dir, file), "utf8")));
  const missing = NOT_SEARCHED.filter((selector) => {
    const attribute = selector[0] === "#" ? "id" : "class(?::list)?";
    const used = new RegExp(`\\s${attribute}\\s*=\\s*(?:"[^"]*|\\{[^>]*)(?<![\\w-])${selector.slice(1)}(?![\\w-])`);
    return !sources.some((source) => used.test(source));
  });
  assert.deepEqual(missing, []);
});

test("the index of a build: every page once, and not in the service worker's list of files", async () => {
  const { sites } = await target({ HG_SITES: "shithead" });
  const out = mkdtempSync(join(tmpdir(), "search-"));
  try {
    for (const { path, route } of sites[0].paths) {
      mkdirSync(join(out, path), { recursive: true });
      writeFileSync(join(out, path, "index.html"), `<!DOCTYPE html><html lang="${route.lang.code}"><head></head><body><header><h1>${route.title}</h1><nav class="sitehead">Menu</nav></header><main><p>${path}</p></main></body></html>`);
    }
    await finishOutput(out, sites);

    assert.ok(existsSync(join(out, "pagefind/pagefind.js")));
    assert.doesNotMatch(readFileSync(join(out, "sw.js"), "utf8"), /pagefind/);

    const fragments = readdirSync(join(out, "pagefind/fragment")).map((file) => JSON.parse(gunzipSync(readFileSync(join(out, "pagefind/fragment", file))).toString().replace(/^pagefind_dcd/, "")));
    assert.equal(fragments.length, sites[0].paths.filter(({ route }) => !route.notFound).length);
    const strategy = fragments.find((page) => page.url === "/de/strategy/");
    assert.equal(strategy.meta.id, "shithead/strategy");
    assert.match(strategy.meta.title, /Shithead/);
    assert.deepEqual(strategy.filters, { lang: ["de"] });
    assert.doesNotMatch(strategy.content, /Menu/);
    const rules = fragments.find((page) => page.url === "/de/");
    assert.ok(rules.filters.game.includes("Shithead"));
    assert.equal(strategy.filters.game, undefined);
    // Only what the search window needs, not Pagefind's own windows.
    assert.deepEqual(readdirSync(join(out, "pagefind")).filter((file) => /ui|highlight/.test(file)), []);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
