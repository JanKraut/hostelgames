// Pages about commercial games (UNO, Skyjo …): no rules of our own, only the link to the publisher's original rules
// and text that helps people find and choose the game. One folder per game with one Markdown file per language:
//
//   hub/commercial/<id>/en.md     English (required, the reference)
//   hub/commercial/<id>/de.md     German; a language without a file shows the English text at its own address
//
// Front matter of every file:
//   slug         address below the overview: /brand-name-games/uno/
//   title        heading of the page
//   tagline      one line: below the heading and on the card of the overview
//   description  meta description (at most DESCRIPTION_MAX characters)
//   seoT         page title (at most TITLE_MAX characters)
//   answer       short answer at the top of the page (ANSWER_WORDS words)
//   rules        address of the publisher's rules (https)
//   rulesLang    language of those rules, only if it is not the language of the file (note on the page)
//   publisherUrl optional: the publisher's page of the game
// Only in en.md, for every language: name, category (cards, dice, drinking), publisher, players: { min, max } (no max if the publisher names none), age, minutes (only if the publisher
// states a duration), date, checked (day the facts and links were last checked), games (our games shown as tiles),
// draft. Body: Markdown with ## headings. Template and rules for the texts: docs/vorlage-markenspiel.md.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { CATEGORIES } from "@hostelgames/core/games";
import { markdownFor, readArticleFile } from "./guide.js";

export const COMMERCIAL_DIR = new URL("../commercial/", import.meta.url);
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;
export const ANSWER_WORDS = { min: 40, max: 60 };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isHttps = (address) => /^https:\/\/\S+$/.test(address ?? "");

/** Problems of one language version (en: also the data that counts for every language). */
function gameProblems(id, code, meta, body, gameSlugs) {
  const problems = [];
  const at = `commercial/${id}/${code}.md`;
  if (!/^[a-z0-9-]+$/.test(meta.slug ?? "")) problems.push(`${at}: slug must be lower case letters, digits and "-"`);
  for (const field of ["title", "tagline", "description", "seoT", "answer"]) if (!meta[field]) problems.push(`${at}: ${field} is missing`);
  if ((meta.seoT ?? "").length > TITLE_MAX) problems.push(`${at}: seoT is longer than ${TITLE_MAX} characters`);
  if ((meta.description ?? "").length > DESCRIPTION_MAX) problems.push(`${at}: description is longer than ${DESCRIPTION_MAX} characters`);
  const words = String(meta.answer ?? "").split(/\s+/).filter(Boolean).length;
  if (meta.answer && (words < ANSWER_WORDS.min || words > ANSWER_WORDS.max))
    problems.push(`${at}: answer has ${words} words, not ${ANSWER_WORDS.min}–${ANSWER_WORDS.max}`);
  for (const field of ["rules", "publisherUrl"]) {
    if ((field === "rules" || meta[field] !== undefined) && !isHttps(meta[field])) problems.push(`${at}: ${field} must be a https address`);
  }
  if (/^#\s/m.test(body)) problems.push(`${at}: use ## for headings – the title is the only main heading`);
  if (/\s(href|src)\s*=\s*["']?\//i.test(body)) problems.push(`${at}: link to pages of the site with Markdown ([text](/path/)), not with HTML`);
  if (code === "en") {
    for (const field of ["name", "publisher", "age"]) if (!meta[field]) problems.push(`${at}: ${field} is missing`);
    if (!(meta.players?.min >= 1 && (meta.players.max === undefined || meta.players.max >= meta.players.min))) problems.push(`${at}: players needs min (and max, if the publisher names one)`);
    if (!CATEGORIES.includes(meta.category)) problems.push(`${at}: category must be one of ${CATEGORIES.join(", ")}`);
    for (const field of ["date", "checked"]) if (!DATE.test(meta[field] ?? "")) problems.push(`${at}: ${field} must be YYYY-MM-DD`);
    for (const slug of meta.games ?? []) if (!gameSlugs.includes(slug)) problems.push(`${at}: there is no game "${slug}"`);
  }
  return problems;
}

/**
 * All commercial games for the hub's languages, sorted by name:
 *   [{ id, name, category, publisher, players, age, minutes, date, checked, games, draft,
 *      langs: { <code>: { slug, title, tagline, description, seoT, answer, rules, rulesLang, publisherUrl, html, own } } }]
 * rulesLang = code of the language of the rules if it differs from the page's language, else "".
 * Drafts only where the site is not indexable. Throws on problems.
 */
export function commercialGames(languages, { dir = COMMERCIAL_DIR, indexable = false, gameSlugs = [], withPrefix = (address) => address } = {}) {
  if (!existsSync(dir)) return [];
  const markdown = markdownFor(withPrefix);
  const problems = [];
  const games = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const id = entry.name;
    const fileOf = (code) => new URL(`${id}/${code}.md`, dir);
    if (!existsSync(fileOf("en"))) {
      problems.push(`commercial/${id}: en.md is missing (English is the reference)`);
      continue;
    }
    const read = (code) => readArticleFile(readFileSync(fileOf(code), "utf8"), `commercial/${id}/${code}.md`);
    const en = read("en");
    const langs = {};
    for (const lang of languages) {
      const own = existsSync(fileOf(lang.code));
      const { meta, body } = own ? read(lang.code) : en;
      problems.push(...gameProblems(id, own ? lang.code : "en", meta, body, gameSlugs));
      const rulesLang = meta.rulesLang || (own ? lang.code : "en");
      langs[lang.code] = {
        slug: meta.slug,
        title: meta.title,
        tagline: meta.tagline,
        description: meta.description,
        seoT: meta.seoT,
        answer: meta.answer,
        rules: meta.rules,
        rulesLang: rulesLang === lang.code ? "" : rulesLang,
        publisherUrl: meta.publisherUrl ?? "",
        html: markdown.render(body),
        own,
      };
    }
    const { name, category, publisher, players, age, minutes, date, checked } = en.meta;
    const game = { id, name, category, publisher, players, age, minutes: minutes ?? 0, date, checked, games: en.meta.games ?? [], draft: en.meta.draft === true, langs };
    if (!(game.draft && indexable)) games.push(game);
  }
  if (problems.length) throw new Error(`Commercial games:\n  ${problems.join("\n  ")}`);
  return games.sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

/**
 * Pages of the games: one route per game and language below the folder of the overview
 * (subpathsOfOverview: { en: "brand-name-games/", de: "markenspiele/" } from commercial.slug).
 */
export function commercialRoutes(languages, games, subpathsOfOverview) {
  return games.flatMap((game) => {
    const subpaths = Object.fromEntries(languages.map((l) => [l.code, `${subpathsOfOverview[l.code]}${game.langs[l.code].slug}/`]));
    return languages.map((lang) => ({
      key: "commercialGame",
      lang,
      subpath: subpaths[lang.code],
      subpaths,
      path: lang.path + subpaths[lang.code],
      title: game.langs[lang.code].seoT,
      description: game.langs[lang.code].description,
      commercial: game,
    }));
  });
}
