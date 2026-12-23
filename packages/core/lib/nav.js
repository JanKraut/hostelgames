// Header of every site (components/SiteHead.astro): texts and links of the menu "All games".
//
//   import { createNav } from "@hostelgames/core/nav";   (the core plugin does this)
//   nav.t("de")      texts of the header in that language (core i18n/<code>.json; what a language
//                    doesn't have comes from its fallback, e.g. es for es-419, then English)
//   nav.links("de")  where each menu entry points, for a page in that language
//
// Entries point to the overview pages of hostelgames.com (HUB_PAGES in hub/lib/data.js), in the page's
// language if the hub has it, otherwise in English; their folders are translated per language
// (<key>.slug in hub/i18n/<code>/<key>.json). "Find a game" (game finder) has no page
// yet and points to the hub start page. Links to other games only name games the site may show: in the preview (GitHub Pages)
// all of them, live only those with status "live" (see visibleGames).
import { readFileSync } from "node:fs";
import { CATEGORIES, ROOT, gameTitle, localGame, visibleGames } from "./games.js";
import { readTexts } from "./texts.js";
import { DEFAULT_LANGUAGE, LANGUAGES } from "./languages.js";
import { HUB, PAGES_ORIGIN, PAGES_PREFIX } from "./site.js";
import { PAGES as HUB_REGISTER } from "../../../hub/lib/pages.js";

/** The search in the header (components/SearchBox.astro). false takes it off every page; its index is still built. */
export const SEARCH = true;

/** Games under "Popular", in this order (slugs from games/); in German Arschloch instead of President (localGame). */
export const POPULAR = ["shithead", "cabo", "cambio", "kingscup", "president", "liarsdice"];

const I18N = new URL("../i18n/", import.meta.url);
const load = (code) => {
  try {
    return JSON.parse(readFileSync(new URL(`${code}.json`, I18N), "utf8"));
  } catch {
    return {};
  }
};
const english = load(DEFAULT_LANGUAGE);

// Overview pages of the hub used by the menu: menu entry → key of the hub page.
export const HUB_PAGES = { allGames: "allGames", players: "players", noGear: "nogear", play: "online", sheets: "sheets", dice: "diceOnline", print: "print" };

/** Anchor of a game on the page "Printables" (downloads of the hub register): its own sheet (#kniffel), otherwise
 *  the score sheet for any game (#sheet). */
export function printAnchor(slug) {
  const downloads = HUB_REGISTER.find((page) => page.key === "print")?.downloads ?? [];
  return `#${downloads.find((d) => d.game && d.game === slug)?.key ?? "sheet"}`;
}
const HUB_I18N = new URL("hub/i18n/", ROOT);
const hubSlugs = new Map();

/** Folder of a hub page in a hub language, e.g. hubSlug("allGames", "de") → "alle-spiele/". */
export function hubSlug(key, code) {
  const id = `${code}/${key}`;
  if (!hubSlugs.has(id)) {
    const slug = JSON.parse(readFileSync(new URL(`${code}/${key}.json`, HUB_I18N), "utf8")).slug;
    if (!slug) throw new Error(`nav: hub page ${key} has no slug (${code})`);
    hubSlugs.set(id, `${slug}/`);
  }
  return hubSlugs.get(id);
}

/** Header texts of a language: English <- its fallbacks <- its own (like lib/languages.js). */
export function navTexts(code) {
  const fallback = LANGUAGES.find((lang) => lang.code === code)?.fallback ?? [];
  return [...fallback, code].filter((c) => c !== DEFAULT_LANGUAGE).reduce((texts, c) => ({ ...texts, ...load(c) }), { ...english });
}

/**
 * @param {object} site  from createSite()
 * @param {object[]} [all]  the games (default: visibleGames(site)); for tests
 */
export function createNav(site, all = visibleGames(site)) {
  const hubBase = site.hubUrl();

  /** Start page of a game (absolute URL), in the given language if the game has it. */
  function gameUrl(game, code) {
    let base;
    if (game.slug === site.game?.slug) base = site.origin + site.pathPrefix;
    else if (!site.indexable) base = `${PAGES_ORIGIN}${PAGES_PREFIX}${game.path}/`;
    else base = game.domain ? `${game.domain.replace(/\/$/, "")}/` : `${hubBase}${game.path}/`;
    return code && code !== DEFAULT_LANGUAGE && game.languages.includes(code) ? `${base}${code}/` : base;
  }

  const normalize = (s) => s.trim().toLowerCase();

  /** Name of a game in a language (Asshole / Arschloch); games without a folder (tests) keep their name. */
  const nameOf = (game, code) => (game.dir ? gameTitle(game, code).name : game.name);

  /** Localized titles of a game (slug, name, alternateName, and h1 / name from its i18n files). */
  function aliasesOf(game, code) {
    const names = [game.slug, game.name, ...(game.alternateName ?? [])];
    if (game.dir) {
      for (const langCode of new Set([code, DEFAULT_LANGUAGE, "de"].filter(Boolean))) {
        try {
          const json = readTexts(new URL("i18n/", game.dir), langCode);
          if (json.h1) names.push(json.h1);
          if (json.name) names.push(json.name);
        } catch {}
      }
    }
    return names.map(normalize);
  }

  /**
   * Turns the fact sheet's "Similar games" text (e.g. "President, Shithead, Big Two") into
   * [{ name, href }] entries: visible hostelgames games become links in the current language,
   * external game names stay plain text (href: null). Any visible game listed in game.json's
   * `related` that wasn't already matched is appended.
   */
  function similar(code, listText = "") {
    const others = all.filter((game) => game.slug !== site.game?.slug);
    const byAlias = new Map();
    for (const game of others) {
      for (const alias of aliasesOf(game, code)) if (!byAlias.has(alias)) byAlias.set(alias, game);
    }
    const matchedSlugs = new Set();
    const items = listText
      .split(", ")
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => {
        const game = byAlias.get(normalize(name));
        if (game) matchedSlugs.add(game.slug);
        return { name, href: game ? gameUrl(game, code) : null };
      });
    for (const slug of site.game?.related ?? []) {
      if (matchedSlugs.has(slug)) continue;
      const game = others.find((g) => g.slug === slug);
      if (game) items.push({ name: nameOf(game, code), href: gameUrl(game, code) });
    }
    return items;
  }

  /**
   * What the search of a page needs (assets/search.js), null while it is off:
   *   index      folder of the index of this domain: a game without a domain of its own is in the hub's (astro/search.js)
   *   others     [{ index, site }] the indexes of the other domains, site = domain shown with their results
   *   box        their results in a box of their own (on a game's own domain) instead of in the same list (hub)
   *   order      languages by preference: the page's, those it falls back to, English; all others come after
   *   languages  { code: name } to name the language of a result in another one
   */
  function search(code) {
    if (!SEARCH) return null;
    const hosts = all.filter((game) => game.domain);
    const own = !site.game || hosts.some((game) => game.slug === site.game.slug);
    const box = own && Boolean(site.game);
    const others = hosts
      .filter((game) => game.slug !== site.game?.slug)
      .map((game) => ({ index: `${gameUrl(game)}pagefind/`, site: new URL(game.domain).host }));
    if (box) others.unshift({ index: `${hubBase}pagefind/`, site: new URL(HUB.domain).host });
    return {
      index: own ? site.withPrefix("/pagefind/") : `${hubBase}pagefind/`,
      others,
      box,
      order: [...new Set([code, ...(LANGUAGES.find((lang) => lang.code === code)?.fallback ?? []), DEFAULT_LANGUAGE])],
      languages: Object.fromEntries(LANGUAGES.map((lang) => [lang.code, lang.name])),
    };
  }

  return {
    search,
    t: navTexts,
    gameUrl,
    similar,
    links(code) {
      const hub = site.hubUrl(code);
      const hubLang = code && HUB.languages.includes(code) ? code : DEFAULT_LANGUAGE;
      const page = (key) => hub + hubSlug(key, hubLang);
      const others = all.filter((game) => game.slug !== site.game?.slug);
      return {
        hub,
        find: hub,
        ...Object.fromEntries(Object.entries(HUB_PAGES).map(([entry, key]) => [entry, page(key)])),
        // Printables: straight to the sheet of this game (or the one for any game)
        print: page("print") + printAnchor(site.game?.slug),
        random: others.map((game) => gameUrl(game, code)),
        categories: CATEGORIES.map((key) => ({ key, href: page(key) })),
        popular: POPULAR.map((slug) => all.find((game) => game.slug === localGame(slug, code)) ?? all.find((game) => game.slug === slug))
          .filter(Boolean)
          .map((game) => ({ name: nameOf(game, code), href: gameUrl(game, code), current: game.slug === site.game?.slug })),
      };
    },
  };
}
