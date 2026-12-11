// Data of hostelgames.com as plain functions, independent of the static site generator: the
// languages with the names of the games, the hub's own pages, the sections of the start page, the
// filter pages and the menu. Each function only works with what it is given (no module state), so
// tests and any other generator can call it with their own site or list of games.
//
//   hubData(site)   everything at once, for the templates (hub/src/_data/*.js take one part each)
//
// Where each part is shown: hub/src/_data/*.js (one global per part) and the templates in hub/src/.
import { readFileSync } from "node:fs";
import allGames, { CATEGORIES, GROUP_MIN, QUICK_MAX, gameTags, gameTitle, minutesOf, visibleGames } from "@hostelgames/core/games";
import { LANGUAGES, LANGUAGE_CODES, createLanguages } from "@hostelgames/core/languages";
import { hubRoutes, translatedSubpaths } from "@hostelgames/core/routes";
import { hubView } from "./view.js";

const HUB_JSON = new URL("../hub.json", import.meta.url);
const HUB_I18N = new URL("../i18n/", import.meta.url);

// ---------- Languages ----------

/**
 * The languages of the hub: codes from hub/hub.json ("languages"), flag, name and order from
 * @hostelgames/core. English at /, every other language at /<code>/.
 *
 * Names and taglines of the games (t.games.<slug>.name / .tagline) come from the games themselves
 * (gameTitle: "name" or "h1" and "tagline" in games/<slug>/i18n/<code>/common.json, else English, else
 * game.json), so they are written only once. games.<slug> in the hub's own common.json still wins, for
 * the rare text the hub needs to say differently or a language the game doesn't have (e.g. es).
 */
export function hubLanguages(site, games = allGames()) {
  const hub = JSON.parse(readFileSync(HUB_JSON, "utf8"));
  return createLanguages({ ...site, game: { languages: hub.languages } }, HUB_I18N).map((lang) => {
    const own = lang.t.games ?? {};
    const fromGames = Object.fromEntries(games.map((game) => [game.slug, { ...gameTitle(game, lang.code), ...own[game.slug] }]));
    return { ...lang, t: { ...lang.t, games: { ...own, ...fromGames } } };
  });
}

// ---------- The hub's own pages ----------

/**
 * The hub's own pages besides the start page (text pages and tools). Each page has a folder below
 * every language folder, translated per language: <key>.slug in the hub's i18n, e.g.
 * hostelgames.com/who-goes-first/ and hostelgames.com/de/wer-faengt-an/.
 * Texts of a page: <key> in the hub's i18n (slug, seoT, seoD, h1, sub, …).
 *
 * New page: add its key here, create hub/src/<name>.njk (front matter: pagination over routes.page.<key>
 * with alias route, layout: layouts/hub.njk – address and title come from the routes) and its texts in
 * their own file per language: i18n/en/<key>.json, i18n/de/<key>.json (file name = key).
 *
 * Filter pages ("Find" menu): az, quick, two, groups, language, players, online, nogear; online score
 * sheets: sheets; category pages: cards, dice, drinking – see hubFilters.
 */
export const HUB_PAGES = ["offline", "whoStarts", "az", "quick", "two", "groups", "language", "players", "online", "nogear", "sheets", "cards", "dice", "drinking"];

/**
 * { list: [{ key }], subpaths(key), url(key, lang) } for the templates.
 *   subpaths(key)   folder of a page in every language: { en: "who-goes-first/", de: "wer-faengt-an/" }
 *   url(key, lang)  address of a page in a language (e.g. "/de/schnelle-spiele/"), "" if there is no
 *                   such page (menu entries without a page)
 *
 * Games without a domain of their own sit in the same place (hostelgames.com/kniffel/). A clash is
 * unlikely, but this throws if a folder is a game's path or a language code.
 */
export function hubPages(languages, games = allGames()) {
  const list = HUB_PAGES.map((key) => ({ key }));
  const subpaths = (key) => translatedSubpaths(languages, key);
  const taken = new Map(games.map((game) => [game.path, game.slug]));
  for (const key of HUB_PAGES) {
    for (const [code, folder] of Object.entries(subpaths(key))) {
      const slug = folder.slice(0, -1);
      if (taken.has(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is the path of game ${taken.get(slug)}`);
      if (LANGUAGE_CODES.includes(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is a language code`);
    }
  }
  const url = (key, lang) => (HUB_PAGES.includes(key) ? lang.path + subpaths(key)[lang.code] : "");
  return { list, subpaths, url };
}

// ---------- Start page ----------

/** Sections of the start page in their order (CATEGORIES), each with its games (those whose
 *  game.json names it as "category"). A category may have no games yet. */
export const hubCategories = (games) => CATEGORIES.map((key) => ({ key, games: games.filter((game) => game.category === key) }));

// ---------- Filter pages ----------

// Page key (texts: <key> in the hub's i18n, slug in HUB_PAGES) → tag it lists
const TAG_PAGES = { quick: "quick", two: "two", groups: "groups", online: "online", nogear: "nogear" };

// Games without a folder yet, shown as "coming soon" on a tag page (names: menu.soon.<key>).
// Category pages take theirs from the menu (MENU).
const TAG_SOON = { nogear: ["neverhaveiever", "mostlikely", "paranoia"] };

// "By number of players": one section per number from 1 to PLAYERS_MAX, then one for more.
const PLAYERS_MAX = 10;

/** Live games first, then those coming soon. */
const liveFirst = (list) => [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)];

/**
 * Filter pages of the hub ("Find" menu): every game with its filter tags (gameTags, derived from
 * game.json), so pages fill themselves – a new game appears on every page it fits.
 *
 *   tagPages, entries   pages that list the games with one tag (filter.njk, one per page and language)
 *   categoryEntries     main category pages (category.njk): card, dice and drinking games
 *   chips               the filter buttons on "All games A–Z" (allgames.njk), in this order
 *   byLang              per language code: all games sorted by their name in that language
 *   tagSoon             per tag page: games that don't exist yet, shown with "soon" (a page may be empty)
 *   players(code)       the games for each number of players (page "By number of players")
 *
 * Games that are not live yet: in the preview linked as usual (marked as draft); on hostelgames.com
 * shown with "soon" and without a link, so the pages don't look empty.
 * games: all games (also drafts), routes: hubRoutes(languages, HUB_PAGES).
 */
export function hubFilters({ site, languages, routes, games = allGames() }) {
  const tagged = games.map(({ dir, ...game }) => ({
    ...game,
    tags: gameTags(game),
    minutes: minutesOf(game.duration),
    soon: site.indexable && game.status !== "live",
  }));

  const byLang = Object.fromEntries(
    languages.map((lang) => {
      const named = tagged.map((game) => {
        const label = lang.t.games?.[game.slug]?.name ?? game.name;
        // First letter for the A–Z list, without accents (Ä → A); digits and signs under "#"
        const first = label.normalize("NFD")[0].toUpperCase();
        return { ...game, label, letter: /[A-Z]/.test(first) ? first : "#" };
      });
      return [lang.code, named.sort((a, b) => a.label.localeCompare(b.label, lang.code))];
    }),
  );
  const withTags = (code, tags) => liveFirst(byLang[code].filter((game) => tags.every((tag) => game.tags.includes(tag))));

  return {
    tagPages: Object.keys(TAG_PAGES),
    // One route per tag page and language (with its tag), for the pagination in filter.njk
    entries: Object.entries(TAG_PAGES).flatMap(([key, tag]) => routes.page[key].map((route) => ({ ...route, tag }))),
    tagSoon: TAG_SOON,
    /** Sections of "By number of players": { n: 1 … PLAYERS_MAX, or "more" for larger groups, games }. */
    players(code) {
      const known = byLang[code].filter((game) => game.players);
      const sections = Array.from({ length: PLAYERS_MAX }, (_, i) => i + 1).map((n) => ({
        n,
        games: liveFirst(known.filter((game) => game.players.min <= n && game.players.max >= n)),
      }));
      sections.push({ n: "more", games: liveFirst(known.filter((game) => game.players.max > PLAYERS_MAX)) });
      return sections;
    },
    playersMax: PLAYERS_MAX,
    // One route per category page and language, for the pagination in category.njk.
    // Page key = category key (texts: cards, dice, drinking in the hub's i18n).
    categoryEntries: CATEGORIES.flatMap((key) => routes.page[key].map((route) => ({ ...route, tag: key }))),
    // Tags offered on a category page as "narrow it down" links (to the A–Z list with ?c=…&f=…)
    refine: ["two", "groups", "quick", "scoresheet"],
    /** Games of a language with all the given tags (e.g. ["dice", "scoresheet"]); live ones first. */
    withTags,
    /** How many games of a language have all the given tags (e.g. ["cards", "two"]). */
    countTags: (code, tags) => byLang[code].filter((game) => tags.every((tag) => game.tags.includes(tag))).length,
    chips: ["cards", "dice", "drinking", "two", "groups", "quick", "scoresheet"],
    byLang,
    /** Games of a language with a tag; live ones first, then those coming soon. */
    withTag: (code, tag) => withTags(code, [tag]),
    /** Every site language that at least one game offers, with its games (live first). */
    languages: (code) =>
      LANGUAGES.map((l) => ({ ...l, games: liveFirst(byLang[code].filter((game) => game.languages.includes(l.code))) })).filter((l) => l.games.length),
  };
}

/** Thresholds of the filter tags (core: QUICK_MAX, GROUP_MIN), for texts like "at most {max} minutes". */
export const FILTER_LIMITS = { quickMax: QUICK_MAX, groupMin: GROUP_MIN };

// ---------- Menu ----------

/**
 * Menu of hostelgames.com (hubnav.njk, hubmenu.njk): what each game category shows.
 *   featured  big dark tile on the right (desktop) / on top (phone): a game slug; null = none
 *   popular   a few games as rows with a small picture
 *   popularSoon / soon  games that don't exist yet, shown with "soon" (names: menu.soon.<key>)
 * "More games" = every other game of the category plus `soon`, sorted by name.
 */
export const MENU = {
  cards: {
    featured: "shithead",
    popular: ["cabo", "cambio", "president"],
    soon: ["bullshit", "poker", "romme", "skat"],
  },
  dice: {
    // The big tile is the online dice (built separately, not linked yet).
    featured: null,
    popular: ["kniffel", "jule"],
    soon: ["maexchen", "perudo", "schocken", "zehntausend"],
  },
  drinking: {
    featured: "kingscup",
    popular: [],
    popularSoon: ["busfahrer", "beerpong", "neverhaveiever"],
    soon: ["flipcup", "higherlower", "mostlikely", "paranoia", "maexchendrink", "assholedrink"],
  },
};

/** Picture of a game in the menu: cards [rank, suit] or dice faces (numbers). */
export const MENU_ART = {
  shithead: [["10", "♥"], ["2", "♠"], ["A", "♦"]],
  kingscup: [["K", "♥"], ["K", "♠"], ["K", "♦"]],
  cabo: [["K", "♥"], ["7", "♣"]],
  cambio: [["J", "♦"], ["Q", "♠"]],
  president: [["2", "♥"], ["2", "♠"], ["2", "♣"]],
  kniffel: [5, 5],
  jule: [6, 2],
};

// Footer column "Popular games": game slugs in this order; { soon } = a game that doesn't exist
// yet (name: menu.soon.<key>, shown with "soon"). A game the site doesn't show is skipped.
const FOOTER_POPULAR = ["shithead", "cambio", "president", "cabo", { soon: "bullshit" }, "kingscup"];

// Start page: the game in the big header box (hostelgames.com/, index.njk); null = no box.
const HERO = "shithead";

/**
 * The menu from the games the site may show (live only on hostelgames.com, all in the preview);
 * a game listed in MENU that is not shown is skipped.
 */
export function hubMenu(games) {
  const shown = new Map(games.map((game) => [game.slug, game]));
  const category = (key) => {
    const c = MENU[key];
    const taken = new Set([c.featured, ...c.popular]);
    return {
      key,
      featured: c.featured ? shown.get(c.featured) ?? null : null,
      popular: c.popular.map((slug) => shown.get(slug)).filter(Boolean),
      popularSoon: c.popularSoon ?? [],
      more: [
        ...games.filter((game) => game.category === key && !taken.has(game.slug)).map((game) => ({ game, sort: game.name })),
        ...c.soon.map((soon) => ({ soon, sort: soon })),
      ].sort((a, b) => a.sort.localeCompare(b.sort)),
      // Games of this category with an online score sheet (entry "Online score sheet(s)" if any)
      sheets: games.filter((game) => game.category === key && game.pages.includes("scoresheet")),
    };
  };
  return {
    hero: shown.get(HERO) ?? null,
    categories: Object.keys(MENU).map(category),
    footerPopular: FOOTER_POPULAR.map((e) => (typeof e === "string" ? (shown.has(e) ? { game: shown.get(e) } : null) : e)).filter(Boolean),
    art: MENU_ART,
  };
}

// ---------- Everything ----------

const cache = new WeakMap();

/**
 * All data of the hub for one site (createSite(null)): site, languages, games (shown on the hub:
 * all in the preview, live only on hostelgames.com), categories, filters, filterLimits, hubpages,
 * menu, routes and views (what each template shows, hub/lib/view.js – a global of the templates,
 * set in hub/eleventy.config.js). Worked out once per site.
 */
export function hubData(site) {
  if (!cache.has(site)) {
    const all = allGames();
    const languages = hubLanguages(site, all);
    const games = visibleGames(site).map(({ dir, ...game }) => game);
    const hubpages = hubPages(languages, all);
    const routes = hubRoutes(languages, HUB_PAGES);
    const data = {
      site,
      languages,
      games,
      categories: hubCategories(games),
      filters: hubFilters({ site, languages, routes, games: all }),
      filterLimits: FILTER_LIMITS,
      hubpages,
      menu: hubMenu(games),
      routes,
    };
    cache.set(site, { ...data, views: hubView(data) });
  }
  return cache.get(site);
}
