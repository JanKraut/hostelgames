#!/usr/bin/env node
// Checks a game's translations before its site is built. Exits with 1 on any problem.
//
// Every language of the game (or the hub) must be complete: a missing or leftover text is an
// error, so a text change reaches every language the site already has (otherwise the page
// silently shows the English text). New languages besides en and de only on request (CLAUDE.md).
// Wrong placeholders, broken HTML and dead #links are errors in every language.
// Part of @hostelgames/core; every game runs it in `npm run check` (also part of its build):
//
// Texts: one folder per language, one file per page (i18n/<code>/common.json, rules.json …,
// see lib/texts.js). Messages name the key: rules.setupH lives in <code>/rules.json, h1 in <code>/common.json.
//
//   node packages/core/scripts/check-i18n.js [--dir i18n] [--languages <file>] [--templates a.astro,b.astro]
//                                           [--default en]
//
// Paths are relative to the current folder (the game's folder). Without --languages the
// languages of the game come from its game.json (@hostelgames/core/game); without --templates
// every .astro file of the site's folder and of the core's components counts.
// The standard texts of the core (i18n/standard/, see lib/languages.js) count as the
// game's own: a game only stores what it says differently. They are checked in the
// core's tests, here only the game's files.
// For every language it checks that
//   - every text exists, either in the language itself or in one of its fallback
//     languages, so nothing silently shows up in the default language;
//   - there are no texts that the default language doesn't have (typos, leftovers);
//   - placeholders like {mine} and {top} match the default language;
//   - a text may only be empty ("") if it is empty in the default language too (e.g. rules.h1sub:
//     no second line under the heading);
//   - HTML tags are balanced and the same tags as in the default language are used;
//   - links to #sections point to sections of the pages (game.json) or of the --templates.
// The content pages come from game.json (lib/content.js): every section has its label
// rules.nav.<id> / strategy.nav.<id> / more.nav.<id> / variants.nav.<id> / adults.nav.<id> (lib/games.js checks the standard anchors and their order), every
// text key of the content exists, every special part ({ "figure": … }) is a part of the page file
// (figures/<page>.astro: {name === "<name>" && …}) and every part there is used. Step lists are named
// <section>S (setupS, playS for how-to-play …).
// Numbered texts (faq1q, var1, playS1h …) are an error: lists are arrays.
// Values that are not text (answer and picture of a quiz question) are the same in every language;
// quiz questions in the texts (quiz.questions, components/Quiz.astro) are checked for their fields.
// Lists (FAQ, variants, steps, strategy tips) are arrays: a language that has a list shows its whole
// list, so its length must match the default language.
// Texts that still start with "TODO" (new games, scripts/new-game/template/) are listed as open, not an error.
// It also checks that the languages file and the JSON files match.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { standardTexts } from "../lib/languages.js";
import { COMMON, readTexts, textFiles, textLanguages } from "../lib/texts.js";
import { slotProblems } from "../lib/slots.js";
import { addresses, elements, readAstro, sectionIds as idsOf, specialParts } from "../lib/astro-source.js";
import { contentKeys, fieldOf, figuresOf, namespaceOf, sectionPagesOf } from "../lib/content.js";
import { fileOf } from "../lib/games.js";
import { hasPage, isContentPage, isOwnPage, seoKeyOf } from "../lib/routes.js";

const { values: args } = parseArgs({
  options: {
    dir: { type: "string", default: "i18n" },
    languages: { type: "string" },
    templates: { type: "string", default: "" },
    default: { type: "string", default: "en" },
  },
});

const DIR = pathToFileURL(resolve(args.dir) + "/");
// Pages and parts they include; #links in texts point to sections there.
const astroFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith(".astro") && !e.parentPath.includes("_site") && !e.parentPath.includes("node_modules"))
        .map((e) => join(e.parentPath, e.name))
    : [];
const templatePaths = args.templates
  ? args.templates.split(",").filter(Boolean).map((path) => resolve(path))
  : [...astroFiles(resolve(".")), ...astroFiles(new URL("../components", import.meta.url).pathname)];
const TEMPLATES = templatePaths.map((path) => pathToFileURL(path));
const DEFAULT = args.default;

// Only code and fallback are needed from the languages file.
let LANGUAGES;
let GAME = null;
try {
  if (args.languages) ({ default: LANGUAGES } = await import(pathToFileURL(resolve(args.languages))));
  else ({ languages: LANGUAGES, site: { game: GAME } } = await import("../lib/game.js"));
} catch (error) {
  console.error(`✗ ${args.languages ?? "game.json"}: languages could not be loaded: ${error.message}`);
  process.exit(1);
}

const problems = [];
const line = (code, key, message) => `${code}${key ? ` › ${key}` : ""}: ${message}`;
const report = (code, key, message) => problems.push(line(code, key, message));
// Incomplete translations: an error in every language (see top).
const incomplete = report;

// One folder per language, one file per page (lib/texts.js): de/common.json, de/rules.json …
const files = textLanguages(DIR);
const texts = {};
for (const code of files) {
  try {
    texts[code] = readTexts(DIR, code);
  } catch (error) {
    report(code, null, error.message);
  }
}
// Page texts get their own file, so a text change only opens that page's file.
const PAGE_KEYS = ["rules", "strategy", "quick", "more", "variants", "adults", "sheet", "quiz"];
for (const code of files) {
  const common = textFiles(DIR, code).find((f) => f.name === COMMON);
  if (!common || !common.url.pathname.endsWith(`/${COMMON}.json`)) continue;
  const keys = Object.keys(JSON.parse(readFileSync(common.url, "utf8")));
  for (const key of [...PAGE_KEYS, ...(GAME?.pages ?? []).filter(isOwnPage)].filter((k) => keys.includes(k))) report(code, key, `move to ${args.dir}/${code}/${key}.json (one file per page)`);
}

/** Flattens {a: "x", quiz: {b: "y"}} to {"a": "x", "quiz.b": "y"}. */
function flatten(object, prefix = "") {
  return Object.entries(object).reduce((flat, [key, value]) => {
    if (value && typeof value === "object") return { ...flat, ...flatten(value, `${prefix}${key}.`) };
    return { ...flat, [prefix + key]: value };
  }, {});
}

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const tagNames = (text) => [...text.matchAll(/<([a-z]+)\b/g)].map((m) => m[1]).sort().join(",");
const anchors = (text) => [...text.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);

/** Returns a message if opening and closing tags don't match up. */
function unbalanced(text) {
  const open = [];
  for (const [, closing, name] of text.matchAll(/<(\/?)([a-z]+)\b[^>]*>/g)) {
    if (!closing) open.push(name);
    else if (open.pop() !== name) return `closing </${name}> does not match`;
  }
  return open.length ? `<${open.join(">, <")}> not closed` : null;
}

// Sections: <section id="…"> and the section components of the core with a fixed id:
// <ContentSection id="id" …>, <Faq texts={…} /> (#faq, or id="…"), <Variants …>, <Mistakes …>, <NextSteps …> (#next-steps).
// The quiz block (components/Quiz.astro) is the section #practice. Read with Astro's parser (lib/astro-source.js).
const sectionIds = new Set(TEMPLATES.flatMap((file) => idsOf(readAstro(file))));
// Pages built from data (lib/content.js): their sections are those in game.json.
for (const page of GAME ? sectionPagesOf(GAME) : []) for (const id of GAME[fieldOf(page)] ?? []) sectionIds.add(id);

// ---------- languages file and JSON files match ----------

const codes = LANGUAGES.map((lang) => lang.code);
for (const code of codes) if (!files.includes(code)) report(code, null, `listed in ${args.languages ?? "game.json"} but ${code}/ is missing in ${args.dir}`);
for (const code of files) if (!codes.includes(code)) report(code, null, `${args.dir}/${code}/ is not listed in ${args.languages ?? "game.json"}`);
for (const lang of LANGUAGES) {
  for (const fallback of lang.fallback ?? []) {
    if (!codes.includes(fallback)) report(lang.code, null, `fallback "${fallback}" is not a language`);
  }
}

// ---------- texts ----------

// Texts of the 404 page (nf…): the page is English only, so other languages don't need them.
const englishOnly = (key) => /^nf[A-Z]/.test(key);
// Texts of a page the language does not offer yet (pageLanguages in game.json): the page doesn't exist there.
const notOffered = (code, key) =>
  Object.keys(GAME?.pageLanguages ?? {}).some(
    (page) => !hasPage(GAME, page, code) && (key.startsWith(`${namespaceOf(page)}.`) || key === `seo.${seoKeyOf(page)}T` || key === `seo.${seoKeyOf(page)}D`),
  );

const english = { ...flatten(standardTexts(DEFAULT)), ...flatten(texts[DEFAULT] ?? {}) };

// Lists (arrays) as [path, length], e.g. ["rules.faq", 8]. A language that has a list shows all of it
// (lib/languages.js takes lists whole), never single entries of another language.
const lists = (object, prefix = "") =>
  Object.entries(object ?? {}).flatMap(([key, value]) =>
    Array.isArray(value) ? [[prefix + key, value.length]] : value && typeof value === "object" ? lists(value, `${prefix}${key}.`) : [],
  );
const at = (object, path) => path.split(".").reduce((o, key) => o?.[key], object);
const englishLists = new Map([...lists(standardTexts(DEFAULT)), ...lists(texts[DEFAULT])]);
// [list path, index] of a key inside a list (rules.faq.2.q → ["rules.faq", 2]), else null.
const inList = (key) => {
  for (const path of englishLists.keys()) if (key.startsWith(`${path}.`)) return [path, Number(key.slice(path.length + 1).split(".")[0])];
  return null;
};
const standard = Object.fromEntries(codes.map((code) => [code, flatten(standardTexts(code))]));
// Numbered texts from before the lists: faq1q, var2, playS3h …
const NUMBERED = /(^|\.)(faq\d+[qa]|var\d+|[a-z][a-zA-Z]*S\d+[hp])$/;

for (const lang of LANGUAGES) {
  if (!texts[lang.code]) continue;
  const own = flatten(texts[lang.code]);
  const chain = [lang.code, ...(lang.fallback ?? [])].filter((code) => code !== DEFAULT);

  // Lists of this language: same length as in the default language.
  const listFrom = new Map();
  if (lang.code !== DEFAULT) {
    for (const [path, length] of englishLists) {
      const from = chain.find((code) => Array.isArray(at(texts[code], path)) || Array.isArray(at(standardTexts(code), path)));
      if (!from) continue;
      const count = (at(texts[from], path) ?? at(standardTexts(from), path)).length;
      listFrom.set(path, count);
      if (from === lang.code && count !== length) incomplete(lang.code, path, `list has ${count} entries, ${DEFAULT} has ${length}`);
    }
  }

  for (const key of Object.keys(own)) {
    if (NUMBERED.test(key)) {
      report(lang.code, key, "numbered text: use the list (rules.faq [{ q, a }], rules.variants […], rules.<section>S [{ h, p }])");
      continue;
    }
    const list = inList(key);
    if (list && listFrom.has(list[0]) && list[1] >= englishLists.get(list[0])) continue; // reported as list length
    // Hub: name/tagline of a game in a language the game doesn't have (games.<slug>.tagline, see hub/lib/data.js).
    if (/^games\.[a-z0-9-]+\.(name|tagline)$/.test(key)) continue;
    if (!(key in english)) incomplete(lang.code, key, `not in ${DEFAULT} (typo or leftover?)`);
  }

  if (lang.code === DEFAULT) continue;
  for (const [key, en] of Object.entries(english)) {
    const list = inList(key);
    if (list && listFrom.has(list[0]) && list[1] >= listFrom.get(list[0])) continue; // reported as list length
    const from = chain.find((code) => key in flatten(texts[code] ?? {}) || key in (standard[code] ?? {}));
    if (!from) {
      if (englishOnly(key) || notOffered(lang.code, key)) continue;
      incomplete(lang.code, key, list && listFrom.has(list[0]) ? "missing" : `missing, shows the ${DEFAULT} text`);
      continue;
    }
    if (from !== lang.code || !(key in own)) continue; // checked with the fallback language or in the core
    const text = own[key];
    if (typeof en !== "string") {
      // Answer and picture of a quiz question: the same in every language.
      if (text !== en) report(lang.code, key, `${JSON.stringify(text)}, but ${DEFAULT} has ${JSON.stringify(en)} – the same in every language`);
      continue;
    }
    if (typeof text !== "string" || (!text.trim() && en.trim())) {
      report(lang.code, key, "empty");
      continue;
    }
    if (placeholders(text) !== placeholders(en)) {
      report(lang.code, key, `placeholders {${placeholders(text)}} differ from ${DEFAULT} {${placeholders(en)}}`);
    }
    if (tagNames(text) !== tagNames(en)) {
      report(lang.code, key, `HTML tags [${tagNames(text)}] differ from ${DEFAULT} [${tagNames(en)}]`);
    }
  }
}

for (const [code, own] of Object.entries(texts)) {
  for (const [key, text] of Object.entries(flatten(own))) {
    if (typeof text !== "string") continue;
    const tags = unbalanced(text);
    if (tags) report(code, key, tags);
    // Texts are written as they are: an address from "/" would miss the path prefix of the preview.
    if (/\s(href|src)=["']?\/(?!\/)/.test(text)) report(code, key, `link from "/" in a text: link relative ("strategy/") or to a section ("#faq")`);
    for (const id of anchors(text)) {
      if (!sectionIds.has(id)) report(code, key, `link to #${id}, but there is no such section`);
    }
  }
}

// ---------- addresses in components: through withPrefix() (lib/urls.js), nothing rewrites the finished HTML ----------

for (const file of [...templatePaths, ...astroFiles(new URL("../layouts", import.meta.url).pathname)]) {
  for (const { element, attribute, literal, prefixed } of addresses(readAstro(file))) {
    const where = `${relative(process.cwd(), file)}: <${element} ${attribute}>`;
    if (literal !== null && literal.startsWith("/") && !literal.startsWith("//")) report(where, null, `write ${attribute}={withPrefix("${literal}")} – the path prefix of the preview is added nowhere else`);
    else if (literal === null && !prefixed) report(where, null, `write ${attribute}={withPrefix(…)} (Astro.locals.hg) – the path prefix of the preview is added nowhere else`);
  }
}

// ---------- sections of the pages made of sections (game.json, lib/content.js) ----------

if (GAME) {
  for (const page of sectionPagesOf(GAME)) {
    for (const id of GAME[fieldOf(page)] ?? []) if (!english[`${page}.nav.${id}`] && !(id === "faq" && english["rules.nav.faq"])) report(DEFAULT, `${page}.nav.${id}`, `missing: label of section "${id}" in the section bar of the page "${page}"`);
  }
  for (const key of Object.keys(flatten(texts[DEFAULT] ?? {}))) {
    const [, page, id] = key.match(/^([a-z]+)\.nav\.(.+)$/) ?? [];
    if (id && !(GAME[fieldOf(page)] ?? []).includes(id)) report(DEFAULT, key, `"${id}" is not in "${fieldOf(page)}" of game.json`);
  }
  // A page of the game's own brings what the core has for its own pages: its name in the menu, title and description.
  for (const page of GAME.pages.filter(isOwnPage)) {
    for (const key of [`${page}.tab`, `${page}.h1`, `seo.${page}T`, `seo.${page}D`]) if (!english[key]) report(DEFAULT, key, `missing: needed by the page "${page}"`);
  }
  // Step lists: named after the anchor of the section + "S" (playS for how-to-play, swapS …).
  for (const entry of GAME.content.rules ?? []) {
    for (const block of entry.content ?? []) {
      if (!block.steps || block.steps.includes(".")) continue;
      const section = block.steps === "playS" ? "how-to-play" : block.steps.replace(/S$/, "");
      if (!/^[a-z][a-zA-Z]*S$/.test(block.steps)) report("game.json", "sections", `{ "steps": "${block.steps}" }: name step lists <section>S, e.g. setupS, playS (how-to-play), swapS`);
      else if (!GAME.sections.includes(section)) report("game.json", "sections", `{ "steps": "${block.steps}" }: there is no section #${section}`);
    }
  }
}

// ---------- pages built from data: texts and special parts (lib/content.js) ----------

if (GAME) {
  for (const page of GAME.pages.filter(isContentPage)) {
    const file = fileOf(page);
    const special = existsSync(resolve(file));
    // Each part of the page file: {name === "<name>" && …} (or a test like ["a", "b"].includes(name)).
    const defined = special ? [...new Set(specialParts(readAstro(resolve(file))).flatMap((part) => part.names))] : [];
    const called = figuresOf(GAME, page).map((figure) => figure.name);
    for (const name of called) if (!defined.includes(name)) report(file, null, `{ "figure": "${name}" } in game.json, but there is no part {name === "${name}" && …} here`);
    for (const name of defined) if (!called.includes(name)) report(file, null, `the part "${name}" is not used – call it from game.json ({ "figure": "${name}" }) or remove it`);
    if (special && !defined.length) report(file, null, "page file without special parts – remove it");
    // Every text key of the content exists in the default language.
    for (const key of contentKeys(GAME, page)) {
      const path = key.startsWith("/") ? key.slice(1) : `${namespaceOf(page)}.${key}`;
      if (!(path in english) && !Object.keys(english).some((k) => k.startsWith(`${path}.`))) report(DEFAULT, path, `missing: used in "${page}" of game.json`);
    }
  }
}

// ---------- "Weiter"-Kästen: only from the core (lib/next.js), never built by a game ----------

if (GAME) {
  for (const file of astroFiles(resolve("."))) {
    if (elements(readAstro(file)).some((e) => e.name === "NextSteps" || ["next-steps", "play-bots"].includes(e.attributes.id))) {
      report(relative(process.cwd(), file), null, `remove the own "Weiter"-Kästen (NextSteps): the layout adds them on every page (packages/core/lib/next.js)`);
    }
  }
}

// ---------- quiz questions in the texts (components/Quiz.astro) ----------

const CARD = /^(10|\S)[♠♥♦♣]$/;
for (const [code, own] of Object.entries(texts)) {
  const questions = own.quiz?.questions;
  if (questions === undefined) continue;
  if (!Array.isArray(questions) || !questions.length) {
    report(code, "quiz.questions", "must be a list of questions");
    continue;
  }
  questions.forEach((question, i) => {
    const at = `quiz.questions.${i}`;
    if (typeof question.q !== "string" || !question.q.trim()) report(code, `${at}.q`, "the question is missing");
    if (typeof question.a !== "boolean") report(code, `${at}.a`, "the answer must be true (yes) or false (no)");
    if (question.why !== undefined && typeof question.why !== "string") report(code, `${at}.why`, "the explanation must be text");
    if (question.cards !== undefined && !(Array.isArray(question.cards) && question.cards.every((card) => CARD.test(card)))) report(code, `${at}.cards`, `cards like ["10♥", "K♠"] (rank, then ♠ ♥ ♦ ♣)`);
    if (question.dice !== undefined && !(Array.isArray(question.dice) && question.dice.every((n) => Number.isInteger(n) && n >= 1 && n <= 6))) report(code, `${at}.dice`, "dice like [3, 5, 5] (1–6)");
    if (question.claim !== undefined && typeof question.claim !== "string") report(code, `${at}.claim`, "the claim must be text");
    const known = ["q", "a", "why", "cards", "dice", "claim"];
    for (const key of Object.keys(question)) if (!known.includes(key)) report(code, `${at}.${key}`, `unknown field – known: ${known.join(", ")}`);
  });
}

// ---------- own parts only in the fixed slots (lib/slots.js) ----------

if (!args.languages) for (const problem of slotProblems(resolve("."))) problems.push(problem);

// ---------- colours only from the core tokens ----------

const STYLES = resolve("assets/styles.css");
if (!args.languages && existsSync(STYLES)) {
  const css = readFileSync(STYLES, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const colours = css.split("\n").flatMap((line, i) => (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i.test(line) ? [`${i + 1}: ${line.trim()}`] : []));
  if (colours.length) console.warn(`⚠ assets/styles.css: fixed colours – use the core tokens (01-tokens.css, e.g. --shade-18, --light-35):\n  ${colours.join("\n  ")}`);
}

// Open texts of a new game (scripts/new-game/index.js): listed, so they are easy to find.
const todo = Object.entries(texts).flatMap(([code, own]) =>
  Object.entries(flatten(own)).filter(([, text]) => typeof text === "string" && text.startsWith("TODO")).map(([key]) => `${code} › ${key}`),
);
if (todo.length) console.warn(`⚠ ${todo.length} text(s) still TODO:\n  ${todo.join("\n  ")}`);

for (const code of [DEFAULT, "en", "de"]) if (!codes.includes(code)) report(code, null, `required language is not listed in ${args.languages ?? "game.json"}`);

if (problems.length) {
  console.error(`✗ ${problems.length} translation problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`✓ Translations OK: ${codes.length} languages, ${Object.keys(english).length} texts each; all complete.`);
