// Reads the texts of one language of a game or the hub (src/_data/i18n/).
//
// One folder per language, one file per page, so a text change only opens the file of that page:
//
//   src/_data/i18n/de/common.json     keys on the top level (h1, sub, goal, seo, info, nf…, share texts …)
//   src/_data/i18n/de/rules.json      everything under `rules`  (file name = key)
//   src/_data/i18n/de/strategy.json   everything under `strategy`, likewise quick, sheet, quiz …
//
// Read together they give the same object as one file would: { h1, …, rules: {…}, strategy: {…} }.
// A key may only live in one file (a file <name>.json and a key <name> in common.json is an error).
// A single <code>.json instead of the folder still works (used by small test fixtures).

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";

export const COMMON = "common";

const readJson = (url) => {
  try {
    return JSON.parse(readFileSync(url, "utf8"));
  } catch (error) {
    throw new Error(`${url.pathname}: ${error.message}`);
  }
};

/** The files of one language: [{ name, url }] (name "common" or the key of the file). */
export function textFiles(i18nDir, code) {
  const folder = new URL(`${code}/`, i18nDir);
  if (existsSync(folder) && statSync(folder).isDirectory()) {
    return readdirSync(folder)
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map((name) => ({ name: name.slice(0, -5), url: new URL(name, folder) }));
  }
  const single = new URL(`${code}.json`, i18nDir);
  return existsSync(single) ? [{ name: COMMON, url: single }] : [];
}

/** All texts of one language as one object. Throws if the language has no texts. */
export function readTexts(i18nDir, code) {
  const files = textFiles(i18nDir, code);
  if (!files.length) throw new Error(`no texts for "${code}" in ${i18nDir.pathname} (expected ${code}/common.json)`);
  const common = files.find((f) => f.name === COMMON);
  const texts = common ? readJson(common.url) : {};
  for (const { name, url } of files) {
    if (name === COMMON) continue;
    if (name in texts) throw new Error(`${url.pathname}: key "${name}" is also in ${COMMON}.json – keep it in one file`);
    texts[name] = readJson(url);
  }
  return texts;
}

/** Language codes that have texts in the folder (a <code>/ folder or a <code>.json). */
export function textLanguages(i18nDir) {
  if (!existsSync(i18nDir)) return [];
  return readdirSync(i18nDir, { withFileTypes: true })
    .map((e) => (e.isDirectory() ? e.name : e.name.endsWith(".json") ? e.name.slice(0, -5) : null))
    .filter(Boolean)
    .sort();
}
