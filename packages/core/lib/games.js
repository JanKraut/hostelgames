// The games of this monorepo: every folder in games/ with a game.json.
//
// game.json
//   slug     short name of the game (folder name, package @hostelgames/<slug>, offline cache)
//   path     not set by hand: the folder of the game everywhere (hostelgames.com/<path>/,
//            jankraut.github.io/hostelgames/<path>/, FTP subfolder). It is always the
//            domain without its ending (https://shitheadgame.de → shitheadgame);
//            without a domain the slug.
//   name       its name in English (sorting, fallback). The localized name and the one line for the
//              hub page live in the game's texts, i18n/<code>/common.json: "name" (only if
//              it differs from "h1", e.g. Shithead) or "h1", and "tagline" – see gameTitle().
//   domain     the game's own domain, e.g. https://shitheadgame.de (optional, may not exist yet)
//   category   its section on the hub page: "cards", "dice" or "drinking" (see CATEGORIES)
//   status     "draft" while the game is being built: only in the preview (GitHub Pages),
//              not listed on hostelgames.com, not deployed to its own domain. "live" otherwise.
//   languages  codes of the languages it offers, e.g. ["en", "de"]; en and de always.
//              Flag, name and fallback of each language: lib/languages.js
//   pages      the pages it has, e.g. ["rules", "strategy", "quickstart", "play"];
//              "play" = a game against bots, "scoresheet" = an online score sheet (e.g. Kniffel).
//              Must match the files of the game (see PAGES).
//   sections   anchors of the rules page in the order of its section bar, e.g.
//              ["setup", "how-to-play", "swap", "scoring", "variants", "faq"]. The only place they are
//              listed: the layout makes the section bar from it (label rules.nav.<id>), check-i18n and
//              the tests check the page against it. setup, how-to-play, variants and faq always;
//              scoring if there is one, after how-to-play; "practice" = the quiz.
//   strategySections  anchors of the strategy page in the order of its section bar, e.g.
//              ["principle", "swap", "endgame", "mistakes"] (label strategy.nav.<id>; standard texts for
//              principle and mistakes). Only with "strategy" in pages; no minimum number of sections.
//   moreSections, variantsSections  the same for the pages "more" (about the game, hostel rules, advanced rules,
//              other numbers of players, names, questions; label more.nav.<id>) and "variants" (label variants.nav.<id>;
//              only if the variants fill a page of their own – it has no tab, the page "more" leads to it).
//   adultsSections  the same for the page "adults" (tab "18+", label adults.nav.<id>): content only for adults, e.g. of a
//              party game (Never Have I Ever).
//   <page>Sections  the content of a page of the game's own: a name in "pages" that the core does not know, e.g. "ideas" →
//              "ideasSections" (lowercase letters; texts <page>.json with "tab" for the menu; lib/routes.js isOwnPage).
//   pageLanguages  languages of a page that not every language of the game has yet, e.g. { "more": ["en", "de"] }
//              (optional; en and de always). The other languages show no tab, menu entry or hreflang for it.
//   related    slugs of similar games, e.g. ["president"] for Arschloch (optional)
//   players    { "min": 3, "max": 6 } (optional)
//   tags       filter tags that can't be derived, e.g. ["nogear"] (optional, see MANUAL_TAGS)
//   duration   e.g. "20–30 min" (optional)
//   dice       preset for the hub's online dice tool: { "count": 1..6, "hold"?: true, "rolls"?: 1..10, "hidden"?: true,
//              "sum"?: false } (optional; sum false hides the sum, e.g. Mäxchen reads the dice as a number)
//   testShards, deploy.environment  only for CI, see scripts/ci/plan.js
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_CODES } from "./languages.js";
import { COMMON, textFiles } from "./texts.js";
import { CONTENT_FIELDS, SECTION_PAGES, contentProblems, fieldOf, fromData, splitContent } from "./content.js";
import { CONTENT_PAGES, isOwnPage } from "./routes.js";

export const ROOT = new URL("../../../", import.meta.url);
export const GAMES_DIR = new URL("games/", ROOT);

/**
 * Folder name of a site: its domain without the ending, e.g.
 * https://shitheadgame.de → "shitheadgame", https://www.hostelgames.com → "hostelgames".
 * Returns null without a domain.
 */
export function folderOf(domain, file = "") {
  if (!domain) return null;
  let host;
  try {
    host = new URL(domain).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    throw new Error(`${file}: "domain" must be a full address like https://shitheadgame.de`);
  }
  const folder = host.split(".").slice(0, -1).join("-");
  if (!/^[a-z0-9-]+$/.test(folder)) throw new Error(`${file}: no folder name can be made from domain ${domain}`);
  return folder;
}

/** President and Arschloch are the same idea with a different deck. In German people look for Arschloch, everywhere else
 *  for President – so wherever only one of them has a place (menus, footer), each language shows its own. */
const LOCAL_GAMES = { de: { president: "asshole" } };

/** The game a language shows in the place of `slug` in a hand-picked list ("Popular"): find(localGame("president", "de")). */
export const localGame = (slug, code) => LOCAL_GAMES[code]?.[slug] ?? slug;

/** Each page a game can have and its file in the game's folder: the content pages (rules, strategy, quick start,
 *  more, variants, adults) are built from game.json, their file only holds the special parts (optional); the tools are pages of their own. */
export const PAGES = {
  rules: "figures/rules.astro",
  strategy: "figures/strategy.astro",
  quickstart: "figures/quickstart.astro",
  more: "figures/more.astro",
  variants: "figures/variants.astro",
  adults: "figures/adults.astro",
  play: "pages/play.astro",
  scoresheet: "pages/scoresheet.astro",
};

/** File with the special parts of a content page (optional), or of a tool page (needed). */
export const fileOf = (page) => PAGES[page] ?? `figures/${page}.astro`;
export const STATUSES = ["draft", "live"];
// Sections of the hub page, in this order. Names and intros: categories.<key> in the hub's i18n.
export const CATEGORIES = ["cards", "dice", "drinking"];
// Standard anchors of the rules page (CLAUDE.md "Einheitliches Spiel"): always there, and the old names.
export const REQUIRED_SECTIONS = ["setup", "how-to-play", "variants", "faq"];
export const OLD_SECTIONS = { turn: "how-to-play", winning: "scoring", "round-end": "scoring", endgame: "scoring" };
// Every game has these; like all its languages they are always complete (CLAUDE.md, check-i18n).
const REQUIRED_LANGUAGES = ["en", "de"];

const list = (value) => Array.isArray(value) && value.every((item) => typeof item === "string");

/** Reads and checks one game.json. Throws with a message naming the file and the field. */
export function readGame(file) {
  const game = JSON.parse(readFileSync(file, "utf8"));
  const fail = (message) => {
    throw new Error(`${file}: ${message}`);
  };
  if (!/^[a-z0-9-]+$/.test(game.slug ?? "")) fail(`"slug" must be lowercase letters, digits and dashes`);
  if ("path" in game) fail(`remove "path" – the folder is always the domain without its ending`);
  if ("tagline" in game) fail(`remove "tagline" – it lives in i18n/<code>/common.json ("tagline")`);
  game.path = folderOf(game.domain, file) ?? game.slug;

  if (!CATEGORIES.includes(game.category)) fail(`"category" must be one of ${CATEGORIES.join(", ")}`);
  if (!STATUSES.includes(game.status)) fail(`"status" must be one of ${STATUSES.join(", ")}`);

  if (!list(game.languages)) fail(`"languages" must be a list of language codes, e.g. ["en", "de"]`);
  for (const code of game.languages) {
    if (!LANGUAGE_CODES.includes(code)) fail(`unknown language "${code}" – add it to packages/core/lib/languages.js first`);
  }
  for (const code of REQUIRED_LANGUAGES) if (!game.languages.includes(code)) fail(`"languages" must contain "${code}"`);
  if (new Set(game.languages).size !== game.languages.length) fail(`"languages" lists a code twice`);

  if (!list(game.pages)) fail(`"pages" must be a list, e.g. ["rules", "strategy", "quickstart"]`);
  for (const page of game.pages) {
    if (page in PAGES) continue;
    // A page of the game's own (lib/routes.js isOwnPage): its name and its content.
    if (!/^[a-z]{3,20}$/.test(page)) fail(`page "${page}": known pages are ${Object.keys(PAGES).join(", ")}; the name of an own page has only lowercase letters`);
    if (game[fieldOf(page)] === undefined) fail(`unknown page "${page}" – known: ${Object.keys(PAGES).join(", ")}; a page of the game's own needs "${fieldOf(page)}"`);
  }
  for (const field of Object.keys(game).filter((key) => key.endsWith("Sections") && !Object.values(CONTENT_FIELDS).includes(key))) {
    if (!game.pages.includes(field.slice(0, -"Sections".length))) fail(`"${field}" without the page "${field.slice(0, -"Sections".length)}" in "pages"`);
  }
  if (!game.pages.includes("rules")) fail(`"pages" must contain "rules"`);
  // pages and the files of the game must agree, so "pages" can be relied on (hub, monitoring).
  const folder = new URL("./", file instanceof URL ? file : pathToFileURL(file));
  // The content pages come from game.json (lib/content.js); their file (figures/<page>.astro)
  // only holds special parts and may be missing. The tools (scoresheet, play) are pages (pages/<page>.astro).
  splitContent(game);
  const own = game.pages.filter(isOwnPage);
  for (const page of [...CONTENT_PAGES, ...own]) {
    if (game.pages.includes(page) && !fromData(game, page)) fail(`"${fieldOf(page)}": the content of the page "${page}" (sections with "id", "h", "content" – docs/core-components.md)`);
    for (const problem of contentProblems(game, page)) fail(problem);
  }
  for (const [page, template] of Object.entries(PAGES)) {
    const exists = existsSync(new URL(template, folder));
    if (game.pages.includes(page) && !exists && !fromData(game, page)) fail(`"pages" contains "${page}" but ${template} is missing`);
    if (!game.pages.includes(page) && exists) fail(`${template} exists, so "pages" must contain "${page}"`);
  }

  if (!list(game.sections)) fail(`"sections" must list the anchors of the rules page, e.g. ["setup", "how-to-play", "scoring", "variants", "faq"]`);
  for (const id of game.sections) {
    if (!/^[a-z][a-z0-9-]*$/.test(id)) fail(`section "${id}": lowercase letters, digits and dashes`);
    if (id in OLD_SECTIONS) fail(`section "${id}": use "${OLD_SECTIONS[id]}" (standard anchors of the rules page)`);
  }
  if (new Set(game.sections).size !== game.sections.length) fail(`"sections" lists an anchor twice`);
  for (const id of REQUIRED_SECTIONS) if (!game.sections.includes(id)) fail(`"sections" must contain "${id}"`);
  const flow = ["setup", "how-to-play", "scoring"].map((id) => game.sections.indexOf(id)).filter((i) => i >= 0);
  if (flow.some((i, n) => n && i < flow[n - 1])) fail(`"sections": setup, how-to-play and scoring in this order`);

  for (const page of [...SECTION_PAGES.filter((p) => p !== "rules"), ...own]) {
    const field = fieldOf(page);
    if (game.pages.includes(page)) {
      if (!list(game[field])) fail(`"${field}" must list the anchors of the ${page} page, e.g. ["principle", "tips", "mistakes"]`);
      for (const id of game[field]) {
        if (!/^[a-z][a-z0-9-]*$/.test(id)) fail(`${page} section "${id}": lowercase letters, digits and dashes`);
      }
      if (new Set(game[field]).size !== game[field].length) fail(`"${field}" lists an anchor twice`);
    } else if (game[field] !== undefined) fail(`"${field}" without the page "${page}" in "pages"`);
  }
  if (game.pages.includes("variants") && !game.pages.includes("more")) fail(`the page "variants" needs the page "more", which leads to it`);

  if (game.pageLanguages !== undefined) {
    const value = game.pageLanguages;
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(`"pageLanguages" must be an object like { "more": ["en", "de"] }`);
    for (const [page, codes] of Object.entries(value)) {
      if (!game.pages.includes(page) || page === "rules") fail(`"pageLanguages.${page}": must be a page in "pages" other than "rules"`);
      if (!list(codes) || !REQUIRED_LANGUAGES.every((code) => codes.includes(code))) fail(`"pageLanguages.${page}" must be a list of codes with ${REQUIRED_LANGUAGES.join(" and ")}`);
      for (const code of codes) if (!game.languages.includes(code)) fail(`"pageLanguages.${page}": the game has no language "${code}"`);
    }
  }

  game.related ??= [];
  if (!list(game.related)) fail(`"related" must be a list of game slugs`);
  if (game.players !== undefined) {
    const { min, max } = game.players;
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min) fail(`"players" must be { "min": 2, "max": 6 }`);
  }
  if (game.duration !== undefined && typeof game.duration !== "string") fail(`"duration" must be text, e.g. "20–30 min"`);
  if (game.factsheet !== undefined) {
    const { scales, people, id } = game.factsheet;
    const scale = (s) => Array.isArray(s) && s.length === 3 && typeof s[0] === "string" && typeof s[1] === "string" && Number.isFinite(s[2]) && s[2] >= 0 && s[2] <= 100;
    if (!Array.isArray(scales) || !scales.length || !scales.every(scale)) fail(`"factsheet.scales" must be a list like [["luck", "skill", 35], …] (two info texts, 0–100)`);
    if (!Array.isArray(people) || people.length !== 2 || !people.every((n) => [1, 2, 3].includes(n))) fail(`"factsheet.people" must be two numbers 1–3, e.g. [2, 3]`);
    if (id !== undefined && !/^[a-z][a-z0-9-]*$/.test(id)) fail(`"factsheet.id" must be lowercase letters, digits and dashes`);
  }
  if (game.tags !== undefined) {
    if (!list(game.tags)) fail(`"tags" must be a list, e.g. ["nogear"]`);
    for (const tag of game.tags) if (!MANUAL_TAGS.includes(tag)) fail(`unknown tag "${tag}" – tags set by hand: ${MANUAL_TAGS.join(", ")} (the others come from the other fields)`);
  }
  if (game.dice !== undefined) {
    const d = game.dice;
    const known = ["count", "hold", "rolls", "hidden", "sum"];
    if (!d || typeof d !== "object" || Array.isArray(d)) fail(`"dice" must be an object like { "count": 5, "hold": true, "rolls": 3 }`);
    for (const key of Object.keys(d)) if (!known.includes(key)) fail(`"dice.${key}": unknown field – known: ${known.join(", ")}`);
    if (!Number.isInteger(d.count) || d.count < 1 || d.count > 6) fail(`"dice.count" must be a whole number 1–6`);
    if (d.hold !== undefined && typeof d.hold !== "boolean") fail(`"dice.hold" must be true or false`);
    if (d.rolls !== undefined && (!Number.isInteger(d.rolls) || d.rolls < 1 || d.rolls > 10)) fail(`"dice.rolls" must be a whole number 1–10`);
    if (d.hidden !== undefined && typeof d.hidden !== "boolean") fail(`"dice.hidden" must be true or false`);
    if (d.sum !== undefined && typeof d.sum !== "boolean") fail(`"dice.sum" must be true or false`);
  }
  if (game.alternateName !== undefined && !list(game.alternateName)) fail(`"alternateName" must be a list of names`);
  return game;
}

/** All games, sorted by name. Also checks what only makes sense across games (related, unique folders). */
export default function games() {
  const all = readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/game.json`, GAMES_DIR)))
    .map((entry) => ({ ...readGame(new URL(`${entry.name}/game.json`, GAMES_DIR)), dir: new URL(`${entry.name}/`, GAMES_DIR) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const slugs = new Set(all.map((game) => game.slug));
  const folders = new Map();
  for (const game of all) {
    for (const slug of game.related) {
      if (!slugs.has(slug)) throw new Error(`games/${game.slug}/game.json: "related" names "${slug}", but there is no games/${slug}/`);
      if (slug === game.slug) throw new Error(`games/${game.slug}/game.json: a game can't be related to itself`);
    }
    if (folders.has(game.path)) throw new Error(`games/${folders.get(game.path)} and games/${game.slug} would both use the folder "${game.path}"`);
    folders.set(game.path, game.slug);
  }
  return all;
}

// Filter tags (hub pages "Quick games", "For 2 players" …). Most come from game.json on their
// own, so a new game shows up on every page it fits without extra work:
//   cards, dice, drinking  its "category"
//   two        playable with 2 people (players.min ≤ 2 ≤ players.max)
//   groups     large groups: players.max ≥ GROUP_MIN
//   quick      a round takes at most QUICK_MAX minutes (upper end of "duration")
//   scoresheet has an online score sheet ("scoresheet" in pages)
//   online     can be played online ("play" in pages)
// Tags that can't be derived are set by hand in game.json ("tags": ["nogear"]), see MANUAL_TAGS:
//   nogear     needs neither cards nor dice (e.g. Never Have I Ever)
export const QUICK_MAX = 20;
export const GROUP_MIN = 7;
export const MANUAL_TAGS = ["nogear"];
export const TAGS = [...CATEGORIES, "two", "groups", "quick", "scoresheet", "online", ...MANUAL_TAGS];

/** Minutes of "duration" as [from, to], e.g. "10–20 min" → [10, 20], "30 min" → [30, 30]; null without. */
export function minutesOf(duration) {
  const numbers = (duration ?? "").match(/\d+/g)?.map(Number) ?? [];
  if (!numbers.length) return null;
  return [numbers[0], numbers[numbers.length - 1]];
}

/** The filter tags of one game (see TAGS), in the order of TAGS. */
export function gameTags(game) {
  const minutes = minutesOf(game.duration);
  const has = {
    [game.category]: true,
    two: game.players ? game.players.min <= 2 && game.players.max >= 2 : false,
    groups: game.players ? game.players.max >= GROUP_MIN : false,
    quick: minutes ? minutes[1] <= QUICK_MAX : false,
    scoresheet: game.pages.includes("scoresheet"),
    online: game.pages.includes("play"),
  };
  for (const tag of game.tags ?? []) has[tag] = true;
  return TAGS.filter((tag) => has[tag]);
}

/** Games shown on a site: in the preview all of them, live only those with status "live". */
export const visibleGames = (site) => games().filter((game) => !site.indexable || game.status === "live");

/**
 * Name and tagline of a game in one language, from its common.json (i18n/<code>/):
 * name = "name" or else "h1", tagline = "tagline". Each is looked up in the language, its
 * fallbacks (lib/languages.js) and English; the name last of all from game.json.
 * Used by the hub (lang.t.games) and the web app manifest.
 * @param {object} game  from games() (needs `dir`)
 * @param {string} code  language code, e.g. "de"
 * @returns {{ name: string, tagline?: string }}
 */
export function gameTitle(game, code = DEFAULT_LANGUAGE) {
  const fallback = LANGUAGES.find((lang) => lang.code === code)?.fallback ?? [];
  const i18n = new URL("i18n/", game.dir);
  const texts = [code, ...fallback, DEFAULT_LANGUAGE]
    .filter((c, i, all) => all.indexOf(c) === i)
    .map((c) => textFiles(i18n, c).find((f) => f.name === COMMON))
    .filter(Boolean)
    .map((f) => JSON.parse(readFileSync(f.url, "utf8")));
  const first = (key) => texts.find((t) => typeof t[key] === "string" && t[key].trim())?.[key];
  const title = { name: first("name") ?? first("h1") ?? game.name };
  const tagline = first("tagline");
  if (tagline) title.tagline = tagline;
  return title;
}
