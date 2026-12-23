// Data of hostelgames.com as plain functions, independent of the static site generator: the
// languages with the names of the games, the hub's own pages, the sections of the start page, the
// filter pages and the menu. Each function only works with what it is given (no module state), so
// tests and any other generator can call it with their own site or list of games.
//
//   hubData(site)   everything at once (astro/target.js builds the hub's routes from it)
//
// Where each part is shown: the page components in hub/pages/ and hub/components/, through the
// functions of hub/lib/view.js (Astro.locals.hg.views).
import { readFileSync } from "node:fs";
import allGames, { CATEGORIES, GROUP_MIN, QUICK_MAX, gameTags, gameTitle, localGame, minutesOf, visibleGames } from "@hostelgames/core/games";
import { LANGUAGES, LANGUAGE_CODES, createLanguages } from "@hostelgames/core/languages";
import { hubRoutes, translatedSubpaths } from "@hostelgames/core/routes";
import { comboRoutes, shownCombos } from "./combos.js";
import { COMMERCIAL_DIR, commercialGames, commercialRoutes } from "./commercial.js";
import { GUIDE_DIR, guideArticles, guideRoutes } from "./guide.js";
import { PAGES, PAGE_KEYS, TYPES, pageProblems, shownPages } from "./pages.js";
import { hubView, siteAddress } from "./view.js";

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

/** Keys of the hub's own pages besides the start page, in the order of the register (hub/lib/pages.js);
 *  a site builds those of shownPages (no drafts on hostelgames.com). */
export const HUB_PAGES = PAGE_KEYS;

/**
 * { list: [page …], byType, subpaths(key), url(key, lang) } for the routes and pages.
 *   list            the pages of the register (hub/lib/pages.js) with key, type and what the type needs
 *   byType.<type>   one route per page of that type and language, with its page (page file hub/pages/<type>.astro)
 *   subpaths(key)   folder of a page in every language: { en: "who-goes-first/", de: "wer-faengt-an/" }
 *   url(key, lang)  address of a page in a language (e.g. "/de/schnelle-spiele/"), "" if there is no
 *                   such page (menu entries without a page)
 *
 * Games without a domain of their own sit in the same place (hostelgames.com/kniffel/). A clash is
 * unlikely, but this throws if a folder is a game's path or a language code.
 */
export function hubPages(languages, games = allGames(), { pages = PAGES } = {}) {
  const problems = pageProblems(PAGES);
  if (problems.length) throw new Error(`hub/lib/pages.js:\n  ${problems.join("\n  ")}`);
  const list = pages;
  const keys = pages.map((page) => page.key);
  const routes = hubRoutes(languages, keys);
  const subpaths = (key) => translatedSubpaths(languages, key);
  const taken = new Map(games.map((game) => [game.path, game.slug]));
  for (const key of keys) {
    for (const [code, folder] of Object.entries(subpaths(key))) {
      const slug = folder.slice(0, -1);
      if (taken.has(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is the path of game ${taken.get(slug)}`);
      if (LANGUAGE_CODES.includes(slug)) throw new Error(`hub: ${key}.slug (${code}) "${slug}" is a language code`);
    }
  }
  const url = (key, lang) => (keys.includes(key) ? lang.path + subpaths(key)[lang.code] : "");
  const byType = Object.fromEntries(
    // Every type, also without a page on this site (a draft on hostelgames.com): its page component builds nothing then.
    TYPES.map((type) => [
      type,
      pages.filter((page) => page.type === type).flatMap((page) => routes.page[page.key].map((route) => ({ ...route, page, tag: page.tag }))),
    ]),
  );
  return { list, byType, routes, subpaths, url };
}

// ---------- Start page ----------

/** Sections of the start page in their order (CATEGORIES), each with its games (those whose
 *  game.json names it as "category"). A category may have no games yet. */
export const hubCategories = (games) => CATEGORIES.map((key) => ({ key, games: games.filter((game) => game.category === key) }));

// ---------- Filter pages ----------

// "By number of players": one section per number from 1 to PLAYERS_MAX, then one for more.
const PLAYERS_MAX = 10;

/** Live games first, then those coming soon. */
const liveFirst = (list) => [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)];

/**
 * Games for the list pages of the hub (filter, category, A–Z …; which pages: hub/lib/pages.js): every game with its filter tags (gameTags, derived from
 * game.json), so pages fill themselves – a new game appears on every page it fits.
 *
 *   chips               the tags of the filter toolbar (components/GameFilter.astro), in this order
 *   byLang              per language code: all games sorted by their name in that language
 *   players(code)       the games for each number of players (page "By number of players")
 *
 * Games that are not live yet: in the preview linked as usual (marked as draft); on hostelgames.com
 * shown with "soon" and without a link, so the pages don't look empty.
 * games: all games (also drafts).
 */
export function hubFilters({ site, languages, games = allGames() }) {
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
    /** Games of a language with all the given tags (e.g. ["dice", "scoresheet"]); live ones first. */
    withTags,
    /** How many games of a language have all the given tags (e.g. ["cards", "two"]). */
    countTags: (code, tags) => byLang[code].filter((game) => tags.every((tag) => game.tags.includes(tag))).length,
    chips: ["cards", "dice", "drinking", "two", "groups", "quick", "scoresheet", "online", "nogear"],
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
 * Menu of hostelgames.com (HubNav.astro, HubMenu.astro): what each game category shows.
 *   featured  big dark tile on the right (desktop) / on top (phone): a game slug; null = none
 *   popular   a few games as rows with a small picture
 *   popularSoon / soon  games the site doesn't show yet, with "soon" (names: menu.soon.<key>). An entry named like a game
 *                       (its slug) disappears by itself as soon as the site shows that game.
 * "More games" = every other game of the category plus `soon`, sorted by name.
 */
export const MENU = {
  cards: {
    featured: "shithead",
    popular: ["cabo", "cambio", "president"], // in German Arschloch instead of President (localGame)
    soon: ["bullshit", "poker", "romme", "skat"],
  },
  dice: {
    // The big tile is the online dice (linked in HubNav.astro / HubMenu.astro).
    featured: null,
    popular: ["kniffel", "liarsdice", "jule"],
    popularSoon: ["liarsdice"],
    soon: ["maexchen", "schocken", "zehntausend"],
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
  asshole: [["A", "♥"], ["A", "♠"], ["A", "♣"]],
  kniffel: [5, 5],
  jule: [6, 2],
  liarsdice: [4, 1],
};

// Footer column "Popular games": game slugs in this order; { soon } = a game that doesn't exist
// yet (name: menu.soon.<key>, shown with "soon"). A game the site doesn't show is skipped.
const FOOTER_POPULAR = ["shithead", "cambio", "president", "cabo", { soon: "bullshit" }, "kingscup", "liarsdice"];

// Start page: the game in the big header box (hostelgames.com/, pages/hub-home.astro); null = no box.
const HERO = "shithead";

/**
 * The menu from the games the site may show (live only on hostelgames.com, all in the preview);
 * a game listed in MENU that is not shown is skipped. `code`: language – some games change places (localGame).
 */
export function hubMenu(games, code) {
  const bySlug = new Map(games.map((game) => [game.slug, game]));
  const shown = {
    get: (slug) => bySlug.get(localGame(slug, code)) ?? bySlug.get(slug),
    has: (slug) => shown.get(slug) !== undefined,
  };
  const coming = (list = []) => list.filter((soon) => !bySlug.has(soon));
  const category = (key) => {
    const c = MENU[key];
    const popular = c.popular.map((slug) => shown.get(slug)).filter(Boolean);
    const taken = new Set([c.featured, ...popular.map((game) => game.slug)]);
    return {
      key,
      featured: c.featured ? shown.get(c.featured) ?? null : null,
      popular,
      popularSoon: coming(c.popularSoon),
      more: [
        ...games.filter((game) => game.category === key && !taken.has(game.slug)).map((game) => ({ game, sort: game.name })),
        ...coming(c.soon).map((soon) => ({ soon, sort: soon })),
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
 * menu, routes and views (what each page shows, hub/lib/view.js – handed to the pages
 * in Astro.locals.hg.views by astro/page.astro). Worked out once per site.
 */
export function hubData(site) {
  if (!cache.has(site)) {
    const all = allGames();
    const languages = hubLanguages(site, all);
    const games = visibleGames(site).map(({ dir, ...game }) => game);
    const hubpages = hubPages(languages, all, { pages: shownPages(site) });
    const routes = hubpages.routes;
    // Guide: articles from hub/guide/ below the folder of the page "guide" (only if the site builds it)
    const articles = hubpages.list.some((page) => page.key === "guide")
      ? guideArticles(languages, { dir: GUIDE_DIR, indexable: site.indexable, gameSlugs: all.map((game) => game.slug), withPrefix: siteAddress(site, all) })
      : [];
    const guide = { articles, routes: articles.length ? guideRoutes(languages, articles, hubpages.subpaths("guide")) : [] };
    // Commercial games: one folder per game in hub/commercial/ below the folder of the page "commercial"
    const commercialList = hubpages.list.some((page) => page.key === "commercial")
      ? commercialGames(languages, { dir: COMMERCIAL_DIR, indexable: site.indexable, gameSlugs: all.map((game) => game.slug), withPrefix: siteAddress(site, all) })
      : [];
    const commercial = { games: commercialList, routes: commercialList.length ? commercialRoutes(languages, commercialList, hubpages.subpaths("commercial")) : [] };
    // Landing pages for combinations of filters (hub/lib/combos.js)
    const comboList = shownCombos(site);
    const combos = { list: comboList, routes: comboRoutes(languages, comboList, hubpages.subpaths, [...all.map((game) => game.path), ...LANGUAGE_CODES]) };
    const data = {
      site,
      combos,
      languages,
      games,
      categories: hubCategories(games),
      filters: hubFilters({ site, languages, games: all }),
      filterLimits: FILTER_LIMITS,
      hubpages,
      menus: Object.fromEntries(languages.map((lang) => [lang.code, hubMenu(games, lang.code)])),
      routes,
      guide,
      commercial,
    };
    cache.set(site, { ...data, views: hubView(data) });
  }
  return cache.get(site);
}
