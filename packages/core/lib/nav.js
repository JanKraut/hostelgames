// Header of every site (includes/sitehead.njk): texts and links of the menu "All games".
//
//   import { createNav } from "@hostelgames/core/nav";   (the core plugin does this)
//   nav.t("de")      texts of the header in that language (core i18n/<code>.json; what a language
//                    doesn't have comes from its fallback, e.g. es for es-419, then English)
//   nav.links("de")  where each menu entry points, for a page in that language
//
// Every entry gets its own overview page on hostelgames.com later; until then they point to the
// hub start page (categories to its sections). Links to other games only name games the site may show: in the preview (GitHub Pages)
// all of them, live only those with status "live" (see visibleGames).
import { readFileSync } from "node:fs";
import { CATEGORIES, visibleGames } from "./games.js";
import { readTexts } from "./texts.js";
import { DEFAULT_LANGUAGE, LANGUAGES } from "./languages.js";
import { PAGES_ORIGIN, PAGES_PREFIX } from "./site.js";

/** The search in the header: markup and texts are there, switched on once it works. */
export const SEARCH = false;

/** Games under "Popular", in this order (slugs from games/). */
export const POPULAR = ["shithead", "cabo", "cambio", "kingscup", "president"];

const I18N = new URL("../i18n/", import.meta.url);
const load = (code) => {
  try {
    return JSON.parse(readFileSync(new URL(`${code}.json`, I18N), "utf8"));
  } catch {
    return {};
  }
};
const english = load(DEFAULT_LANGUAGE);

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

  /** Localized titles of a game (slug, name, alternateName, and h1 from its i18n files). */
  function aliasesOf(game, code) {
    const names = [game.slug, game.name, ...(game.alternateName ?? [])];
    if (game.dir) {
      for (const langCode of new Set([code, DEFAULT_LANGUAGE, "de"].filter(Boolean))) {
        try {
          const json = readTexts(new URL("src/_data/i18n/", game.dir), langCode);
          if (json.h1) names.push(json.h1);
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
      if (game) items.push({ name: game.name, href: gameUrl(game, code) });
    }
    return items;
  }

  return {
    search: SEARCH,
    t: navTexts,
    gameUrl,
    similar,
    links(code) {
      const hub = site.hubUrl(code);
      const others = all.filter((game) => game.slug !== site.game?.slug);
      return {
        hub,
        az: hub,
        find: hub,
        players: hub,
        random: others.map((game) => gameUrl(game, code)),
        categories: CATEGORIES.map((key) => ({ key, href: `${hub}#${key}` })),
        noGear: hub,
        play: hub,
        sheets: hub,
        popular: POPULAR.map((slug) => all.find((game) => game.slug === slug))
          .filter(Boolean)
          .map((game) => ({ name: game.name, href: gameUrl(game, code), current: game.slug === site.game?.slug })),
      };
    },
  };
}
