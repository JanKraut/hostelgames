// Tests for the Guide (hub/lib/guide.js) with articles in test/fixtures/guide/.
// Run with the core tests: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { guideArticles, guideRoutes, readArticleFile } from "../lib/guide.js";

const FIXTURES = new URL("fixtures/guide/", import.meta.url);
const en = { code: "en", path: "/", htmlLang: "en" };
const de = { code: "de", path: "/de/", htmlLang: "de" };
const es = { code: "es", path: "/es/", htmlLang: "es" };
const languages = [en, de, es];

/** A copy of the fixtures with only the given articles. */
function only(...ids) {
  const dir = mkdtempSync(join(tmpdir(), "guide-"));
  for (const id of ids) cpSync(new URL(id, FIXTURES), join(dir, id), { recursive: true });
  return pathToFileURL(`${dir}/`);
}

test("front matter and text of a file", () => {
  const { meta, body } = readArticleFile("---\nslug: a\ngames: [x, y]\n---\nText");
  assert.deepEqual(meta, { slug: "a", games: ["x", "y"] });
  assert.equal(body, "Text");
  assert.throws(() => readArticleFile("no front matter"), /front matter/);
});

test("articles: every language, English where a file is missing, Markdown as HTML", () => {
  const [article] = guideArticles(languages, { dir: only("best-games"), gameSlugs: ["shithead"] });
  assert.equal(article.id, "best-games");
  assert.deepEqual(article.games, ["shithead"]);
  assert.equal(article.langs.de.title, "Beste Spiele");
  assert.equal(article.langs.de.own, true);
  assert.equal(article.langs.es.title, "Best games");
  assert.equal(article.langs.es.own, false);
  assert.equal(article.langs.en.seoT, "Best games | Hostelgames");
  assert.match(article.langs.en.html, /<h2>Heading<\/h2>/);
});

test("problems stop the build", () => {
  assert.throws(() => guideArticles(languages, { dir: only("broken"), gameSlugs: ["shithead"] }), (error) => {
    for (const part of [/slug must be/, /description is missing/, /date must be/, /no game "nogame"/, /use ## for headings/]) assert.match(error.message, part);
    return true;
  });
});

test("drafts only in the preview", () => {
  const dir = mkdtempSync(join(tmpdir(), "guide-"));
  mkdirSync(join(dir, "draft"));
  writeFileSync(join(dir, "draft/en.md"), "---\nslug: draft\ntitle: Draft\ndescription: Soon.\ndate: 2026-12-01\ndraft: true\n---\nText");
  const url = pathToFileURL(`${dir}/`);
  assert.equal(guideArticles(languages, { dir: url, indexable: false }).length, 1);
  assert.equal(guideArticles(languages, { dir: url, indexable: true }).length, 0);
});

test("routes below the Guide's folder, with the article's folder in every language", () => {
  const articles = guideArticles(languages, { dir: only("best-games"), gameSlugs: ["shithead"] });
  const routes = guideRoutes(languages, articles, { en: "guide/", de: "guide/", es: "guia/" });
  assert.deepEqual(routes.map((r) => r.path), ["/guide/best-games/", "/de/guide/beste-spiele/", "/es/guia/best-games/"]);
  assert.deepEqual(routes[1].subpaths, { en: "guide/best-games/", de: "guide/beste-spiele/", es: "guia/best-games/" });
  assert.equal(routes[1].title, "Beste Spiele | Hostelgames");
});
