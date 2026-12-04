// The hub's own pages besides the start page (text pages and tools). Each page has a folder below
// every language folder, translated per language: <key>.slug in the hub's i18n, e.g.
// hostelgames.com/who-goes-first/ and hostelgames.com/de/wer-faengt-an/.
// Texts of a page: <key> in the hub's i18n (slug, seoT, seoD, h1, sub, …).
//
// Games without a domain of their own sit in the same place (hostelgames.com/kniffel/). A clash is
// unlikely, but the build stops if a folder is a game's path or a language code.
//
// New page: add its key here, create hub/src/<name>.njk (layout: layouts/hubpage.njk) and its texts
// in their own file per language: i18n/en/<key>.json, i18n/de/<key>.json (file name = key).
import games from "@hostelgames/core/games";
import { LANGUAGE_CODES } from "@hostelgames/core/languages";
import languages from "./languages.js";
import guide from "./guide.js";

// Filter pages ("Find" menu): az, quick, two, groups, language, players, online, nogear; online score sheets: sheets; category pages: cards, dice,
// drinking – see _data/filters.js. Guide: overview "guide" and its articles – see _data/guide.js.
const list = [
  { key: "offline" },
  { key: "whoStarts" },
  { key: "az" },
  { key: "quick" },
  { key: "two" },
  { key: "groups" },
  { key: "language" },
  { key: "players" },
  { key: "online" },
  { key: "nogear" },
  { key: "sheets" },
  { key: "cards" },
  { key: "dice" },
  { key: "drinking" },
  // Guide: overview and every article shown on this site (_data/guide.js); no articles, no overview
  ...(guide.list.length ? [{ key: "guide" }] : []),
  ...guide.list.map((article) => ({ key: article.key })),
];

/** Folder of a page in every language: { en: "who-goes-first/", de: "wer-faengt-an/" }. */
function subpaths(key) {
  return Object.fromEntries(
    languages.map((lang) => {
      const slug = lang.t[key]?.slug;
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new Error(`hub: ${key}.slug (${lang.code}) must be lower case letters, digits and "-"`);
      return [lang.code, `${slug}/`];
    }),
  );
}

const taken = new Map(games().map((game) => [game.path, game.slug]));
for (const { key } of list) {
  for (const [code, folder] of Object.entries(subpaths(key))) {
    const slug = folder.slice(0, -1);
    if (taken.has(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is the path of game ${taken.get(slug)}`);
    if (LANGUAGE_CODES.includes(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is a language code`);
  }
}

/** Address of a page in a language (e.g. "/de/schnelle-spiele/"), "" if there is no such page (menu entries without a page). */
function url(key, lang) {
  return list.some((page) => page.key === key) ? lang.path + subpaths(key)[lang.code] : "";
}

export default { list, subpaths, url };
