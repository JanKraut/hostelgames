// What the pages of hostelgames.com show, worked out outside the components: links to games, names,
// player counts, the menu, the footer and the content of each filter page. The components in hub/pages/
// and hub/components/ only print what these functions return (as the core's lib/view.js does for the game pages).
//
//   hubView(data)   the functions bound to the hub's data (hubData in hub/lib/data.js), Astro.locals.hg.views
//
// The plain helpers below (gameHref, gameName …) only work with what they are given.

import { CATEGORIES, gameTags, minutesOf } from "@hostelgames/core/games";
import { AUTHOR, breadcrumbList } from "@hostelgames/core/view";
import { inCombo } from "./combos.js";
import { FIND_MENU, FOOTER, MORE_MENU, PAGES, START_FILTERS } from "./pages.js";

/** Icons of the games coming soon among "Popular" (icon names of components/Icon.astro; default "die"). */
export const SOON_ICONS = { busfahrer: "bus", beerpong: "pong", neverhaveiever: "hand" };

/** "{n} games" style texts: every {name} replaced by values[name] (all occurrences, like Nunjucks replace). */
export function fill(text, values) {
  let out = text ?? "";
  for (const [name, value] of Object.entries(values)) out = out.replaceAll(`{${name}}`, () => String(value));
  return out;
}

/** "1 game" / "{n} games": countOne for exactly one, otherwise count. */
export const countText = (texts, n) => fill(n === 1 ? texts.countOne : texts.count, { n });

/** Folder of a game: its own domain on hostelgames.com, else /<path>/ next to the hub (also in the preview). */
export const gameBase = (game, site) => (site.indexable && game.domain ? `${game.domain}/` : `/${game.path}/`);

/**
 * Address of a link written from the root of the site (Markdown in the Guide, e.g. /shitheadgame/de/): on hostelgames.com a
 * game with its own domain lives there (https://shitheadgame.de/de/), everything else gets the site's path prefix.
 */
export const siteAddress = (site, games) => (address) => {
  const game = typeof address === "string" && games.find((g) => address.startsWith(`/${g.path}/`));
  return site.withPrefix(game ? gameBase(game, site) + address.slice(game.path.length + 2) : address);
};

/** Start page of a game in the page's language (if the game has it); sub = a page of the game, e.g. "play/". */
export const gameHref = (game, lang, site, sub = "") => gameBase(game, site) + (game.languages.includes(lang.code) ? lang.path.replace("/", "") : "") + sub;

/** A game in a given language (language page): its start page in that language. */
export const gameHrefIn = (game, code, site, sub = "") => gameBase(game, site) + (code === "en" ? "" : `${code}/`) + sub;

/** Name of a game in the page's language (t.games.<slug>.name, from the game's texts), otherwise game.json. */
export const gameName = (game, t) => t.games?.[game.slug]?.name || game.name;

/** "2–6 players" / "4 players" (texts mPlayers, mPlayersN); "" without "players" in game.json. */
export function playersText(game, t) {
  if (!game.players) return "";
  if (game.players.min === game.players.max) return fill(t.mPlayersN, { n: game.players.min });
  return fill(t.mPlayers, { min: game.players.min, max: game.players.max });
}

/** Small picture of a game: cards [rank, suit] → { rank, suit }, numbers → { die }. */
export const artItems = (items = []) => items.map((a) => (Array.isArray(a) ? { rank: a[0], suit: a[1] } : { die: a }));

/** Start pages of the games for "random game" (data-games): plain strings, a root-relative address
 *  with the path prefix (HtmlBasePlugin only fixes href, not data-games). */
export const randomGameUrls = (games, lang, site) =>
  games.map((game) => {
    const url = gameHref(game, lang, site);
    return url[0] === "/" ? site.pathPrefix.slice(0, -1) + url : url;
  });

/** Head of a hub page (layouts/Hub.astro): canonical, alternate links and the folder of the page in
 *  every language (subpaths, for the language menu and the redirect; null on the start page). */
export function hubHead(languages, lang, subpath, subpaths, site) {
  const folder = (l) => (subpaths ? subpaths[l.code] ?? "" : "");
  const links = languages.map((l) => ({ hreflang: l.htmlLang, href: l.url + folder(l) }));
  return {
    canonical: lang.url + (subpath || ""),
    // Share image (Open Graph, Twitter Card): the same default image on every hub page (hub/assets/og-image.png).
    ogImage: site.origin + site.pathPrefix + "assets/og-image.png",
    ogLocale: lang.ogLocale,
    ogAlternates: languages.filter((l) => l.code !== lang.code && l.ogLocale && l.ogLocale !== lang.ogLocale).map((l) => l.ogLocale),
    alternates: [...links, { hreflang: "x-default", href: languages[0].url + folder(languages[0]) }],
  };
}

/** Tile of a game (GameTile.astro, GameTiles.astro): name, tagline, meta line, badges and the link.
 *  langCode: link to that language version (language page); sub: a page of the game, e.g. "scoresheet/". */
export function gameTile(game, lang, t, site, langCode = "", sub = "") {
  if (game.brand) return game.tile; // a brand-name game (see brandGames in hubView)
  const gt = t.games?.[game.slug] ?? {};
  const players = playersText(game, t);
  return {
    name: game.label || gt.name || game.name,
    tagline: gt.tagline,
    meta: players + (game.players && game.duration ? " · " : "") + (game.duration ?? ""),
    soon: Boolean(game.soon),
    sheet: !game.soon && game.pages.includes("scoresheet"),
    draft: game.status === "draft" && !game.soon,
    href: langCode && langCode !== lang.code ? gameHrefIn(game, langCode, site, sub) : gameHref(game, lang, site, sub),
    hreflang: langCode,
  };
}

/** Compact link to a game (GameLinks.astro): name and link, or "soon" without a link. */
export function gameLink(game, lang, t, site, langCode = "") {
  return {
    name: game.label || (t.games?.[game.slug] ? t.games[game.slug].name : undefined) || game.name,
    soon: Boolean(game.soon),
    href: langCode ? gameHrefIn(game, langCode, site) : gameHref(game, lang, site),
    hreflang: langCode,
  };
}

/** The functions the components call as views.<name>(…), bound to the hub's data. */
/** Players of a commercial game; without max (the publisher names none) "2+ players". */
const commercialPlayers = (game, t) => (game.players.max ? playersText(game, t) : fill(t.commercial.playersFrom, { n: game.players.min }));

export function hubView({ site, languages, games, categories, filters, filterLimits, hubpages, menu, guide = { articles: [] }, commercial = { games: [] }, combos = { list: [], routes: [] } }) {
  const url = (key, lang) => hubpages.url(key, lang);
  /** Label of an entry of the "Find" menu (menu.findItems.<key>.label). */
  const findLabel = (m, key) => m.findItems[key]?.label ?? "";
  /** An entry of the menus: { icon, label, url, sub, soon }. */
  const entry = (icon, label, href = "", sub = "", soon = false) => ({ icon, label, url: href, sub, soon });
  /** An entry of the "Find" menu: icon and page by key; without a page "soon". */
  const findEntry = (m, key, lang) => entry(key, m.findItems[key]?.label, url(key, lang), m.findItems[key]?.sub, !url(key, lang));
  /** An entry of MORE_MENU / FOOTER.helpers: label (and sub) from menu.moreItems; without a page on this
   *  site (none yet, or a draft on hostelgames.com) "soon". */
  const pageUrl = (item, lang) => (item.page ? url(item.page, lang) : "");
  const moreEntry = (m, item, lang) => entry(item.icon, m.moreItems[item.label], pageUrl(item, lang), item.sub ? m.moreItems[item.sub] : "", !pageUrl(item, lang));
  const comingNames = (t, keys) => keys.map((key) => t.menu.soon[key]);
  /** Ranks by playing time ("duration" in game.json, minutes [from, to]) of a list in name order, written to
   *  data-short / data-long of each tile: shortest first = by the lower end, longest first = by the upper end; ties by
   *  name, games without a duration always last. */
  const ranks = (named) => {
    const timed = named.filter((game) => game.minutes);
    const untimed = named.filter((game) => !game.minutes);
    const rank = (order) => new Map([...[...timed].sort(order), ...untimed].map((game, i) => [game.slug, i]));
    const short = rank((a, b) => a.minutes[0] - b.minutes[0] || a.minutes[1] - b.minutes[1]);
    const long = rank((a, b) => b.minutes[1] - a.minutes[1] || b.minutes[0] - a.minutes[0]);
    return (game) => ({ short: short.get(game.slug), long: long.get(game.slug) });
  };
  /**
   * Filter toolbar of the list pages (components/GameFilter.astro, assets/gamefilter.js): search, sort, filter by
   * tags, one button per category. cat / tag = what the page has chosen from the start; sub = page of the games
   * with that tag the tiles link to; list = the games (default: every game, live ones first). games = the whole
   * list, those outside the choice hidden until the visitor removes the filter; shown = those of the choice.
   */
  const gameFilter = (lang, { cat = "", tag = "", sub = "", list = filters.withTags(lang.code, []) } = {}) => {
    const f = lang.t.filter;
    const rank = ranks([...list].sort((a, b) => a.label.localeCompare(b.label, lang.code)));
    const hasTag = (game) => !tag || game.tags.includes(tag);
    const games = list.map((game) => ({
      ...game,
      rank: rank(game),
      sub: tag && game.tags.includes(tag) ? sub : "",
      hidden: !(hasTag(game) && (!cat || game.tags.includes(cat))),
    }));
    const shown = games.filter((game) => !game.hidden);
    return {
      cat,
      tag,
      games,
      shown,
      count: countText(f, shown.length),
      cats: ["", ...CATEGORIES].map((key) => ({
        key,
        label: key ? lang.t.categories[key].name : f.allCats,
        n: list.filter((game) => hasTag(game) && (!key || game.tags.includes(key))).length,
      })),
      // Only tags that some game of the list has (and the page's own, even if it is still empty)
      tags: [...filters.chips, "brand"]
        .filter((key) => !CATEGORIES.includes(key) && (key === tag || list.some((game) => game.tags.includes(key))))
        .map((key) => ({ tag: key, label: f.tags[key], remove: fill(f.remove, { name: f.tags[key] }) })),
      sorts: ["az", "short", "long"].map((key) => ({ key, label: f.sort[key] })),
    };
  };

  /** The brand-name games (hub/commercial/) as entries of the list pages: tags for the filters of A–Z
   *  ("brand" plus those of gameTags) and the finished tile. */
  const brandGames = (lang) =>
    commercial.games.map((game) => {
      const g = game.langs[lang.code];
      const duration = game.minutes ? `${game.minutes} min` : "";
      const players = { min: game.players.min, max: game.players.max ?? game.players.min };
      const first = game.name.normalize("NFD")[0].toUpperCase();
      return {
        slug: `brand-${game.id}`,
        brand: true,
        label: game.name,
        letter: /[A-Z]/.test(first) ? first : "#",
        tags: [...gameTags({ category: game.category, players, duration, pages: [] }), "brand"],
        minutes: minutesOf(duration),
        tile: {
          name: game.name,
          tagline: g.tagline,
          meta: [commercialPlayers(game, lang.t), duration].filter(Boolean).join(" · "),
          soon: false,
          sheet: false,
          brand: true,
          draft: game.draft,
          href: `${url("commercial", lang)}${g.slug}/`,
          hreflang: "",
        },
      };
    });

  /** Score sheets of the hub for brand-name games (they have no folder in games/): extra tiles of the page
   *  "Online score sheets", only if the site builds the score sheet's page. */
  const brandSheets = (lang) => {
    const href = url("yahtzeeSheet", lang);
    if (!href) return [];
    const brand = commercial.games.find((game) => game.id === "yahtzee");
    return [
      {
        brand: true,
        category: "dice",
        tags: ["dice", "scoresheet"],
        tile: {
          name: "Yahtzee",
          tagline: brand?.langs[lang.code].tagline ?? lang.t.yahtzeeSheet.sub,
          meta: playersText({ players: { min: 1, max: 8 } }, lang.t),
          soon: false,
          sheet: true,
          brand: true,
          draft: Boolean(hubpages.list.find((page) => page.key === "yahtzeeSheet")?.draft),
          href,
          hreflang: "",
        },
      },
    ];
  };

  /** Address of a combination page (hub/lib/combos.js), "" if the site doesn't build it. */
  const comboUrl = (key, lang) => combos.routes.find((r) => r.key === key && r.lang.code === lang.code)?.path ?? "";
  /** A link to a combination or a hub page: { href, label }. */
  const pageLink = (key, lang) =>
    comboUrl(key, lang) ? { href: comboUrl(key, lang), label: lang.t.combos[key].label } : { href: url(key, lang), label: lang.t[key]?.h1 };
  const comboGames = (combo, lang) => filters.byLang[lang.code].filter((game) => inCombo(combo, game)).sort((a, b) => Number(a.soon) - Number(b.soon));

  return {
    gameHref,
    gameName,
    playersText,
    artItems,
    countText,

    /** <head> of a hub page and the folder of the page in every language (an article of the Guide
     *  brings its own, route.subpaths; the start page has none). */
    head(lang, textKey, subpath, route) {
      const subpaths = route?.subpaths ?? (textKey ? hubpages.subpaths(textKey) : null);
      return { ...hubHead(languages, lang, subpath, subpaths, site), subpaths };
    },

    /** 404 page (HubHeadNotFound.astro): its texts and the addresses of the two buttons. [Text in brackets] in the
     *  intro and the last line links to the Shithead page: { text, href? } parts. */
    notFound(lang) {
      const texts = lang.t.notFound;
      const shithead = games.find((game) => game.slug === "shithead");
      const href = shithead ? gameHref(shithead, lang, site) : "";
      const parts = (text) => text.split(/(\[[^\]]+\])/).filter(Boolean).map((part) => (part.startsWith("[") && href ? { text: part.slice(1, -1), href } : { text: part.replace(/^\[|\]$/g, "") }));
      return { texts, sub: parts(texts.sub), punch: parts(texts.punch), games: url("allGames", lang), home: lang.path };
    },

    /** Heading and intro of a hub page below the header row (HeadPage.astro): <key>.h1 / .sub, an article its title. */
    pageHead(route, lang) {
      if (route?.combo) return { h1: lang.t.combos[route.key].h1, sub: lang.t.combos[route.key].sub };
      if (route?.commercial) return { h1: route.commercial.langs[lang.code].title, sub: route.commercial.langs[lang.code].tagline };
      if (route?.article) return { h1: route.article.langs[lang.code].title, sub: route.article.langs[lang.code].description };
      const p = lang.t[route.key] ?? {};
      return { h1: p.h1, sub: p.sub };
    },

    /**
     * Structured data of a hub page (schema.org, JSON-LD in layouts/Hub.astro), from what the page shows:
     *   start page        WebSite (name, address, language, publisher)
     *   every page with a FAQ (texts <key>.faq)   FAQPage with its questions and answers (text without HTML)
     *   list pages        ItemList of the games they link (filter, category, A–Z, score sheets; not those coming
     *                     soon; none for an empty list)
     *   Guide             ItemList of the articles; an article: Article (headline, dates, language, image,
     *                     author, publisher, page)
     *   every page below the start page   BreadcrumbList: Hostelgames › page (an article: › Guide › article)
     * No HowTo and no new FAQPage: Google shows neither as a rich result any more (the FAQPage of pages
     * with a FAQ stays, it costs nothing).
     */
    structuredData(route, lang) {
      const abs = (href) => (/^https?:/.test(href) ? href : site.origin + site.pathPrefix.slice(0, -1) + href);
      const plainText = (html = "") => String(html).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      const pageUrl = lang.url + (route.subpath || "");
      const list = (items) => items.length && ({
        "@context": "https://schema.org",
        "@type": "ItemList",
        url: pageUrl,
        numberOfItems: items.length,
        itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, url: abs(item.url), name: item.name })),
      });
      const gameItems = (gameList, sub = "") => gameList.filter((game) => !game.soon).map((game) => ({ url: gameHref(game, lang, site, sub), name: game.label || gameName(game, lang.t) }));
      if (route.notFound) return [];
      const out = [];
      if (!route.key) {
        out.push({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Hostelgames",
          url: lang.url,
          inLanguage: lang.htmlLang,
          description: route.description,
          publisher: { "@type": "Organization", name: "Mut im Rucksack", url: "https://mut-im-rucksack.de/" },
        });
        return out;
      }
      const home = { name: "Hostelgames", url: lang.url };
      if (route.combo) {
        const parents = [];
        for (let key = route.combo.parent; key; key = combos.list.find((c) => c.key === key)?.parent) {
          const link = pageLink(key, lang);
          parents.unshift({ name: link.label, url: abs(link.href) });
        }
        out.push(list(gameItems(comboGames(route.combo, lang))));
        out.push(breadcrumbList([home, ...parents, { name: lang.t.combos[route.key].h1, url: pageUrl }]));
        return out.filter(Boolean);
      }
      if (route.article) {
        const a = route.article.langs[lang.code];
        out.push({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.description,
          datePublished: route.article.date,
          dateModified: route.article.updated ?? route.article.date,
          inLanguage: a.own ? lang.htmlLang : "en",
          url: pageUrl,
          mainEntityOfPage: pageUrl,
          image: site.origin + site.pathPrefix + "assets/og-image.png",
          author: AUTHOR,
          publisher: { "@type": "Organization", name: "Hostelgames", url: lang.url },
        });
        out.push(breadcrumbList([home, { name: lang.t.guide?.h1, url: abs(url("guide", lang)) }, { name: a.title, url: pageUrl }]));
        return out.filter(Boolean);
      }
      if (route.commercial) {
        const g = route.commercial.langs[lang.code];
        return [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.title,
            description: g.description,
            datePublished: route.commercial.date,
            dateModified: route.commercial.checked,
            inLanguage: g.own ? lang.htmlLang : "en",
            url: pageUrl,
            mainEntityOfPage: pageUrl,
            image: site.origin + site.pathPrefix + "assets/og-image.png",
            author: AUTHOR,
            publisher: { "@type": "Organization", name: "Hostelgames", url: lang.url },
          },
          breadcrumbList([home, { name: lang.t.commercial?.h1, url: abs(url("commercial", lang)) }, { name: g.title, url: pageUrl }]),
        ];
      }
      const type = route.page?.type;
      if (type === "games-with-tag") out.push(list(gameItems(filters.withTag(lang.code, route.tag), route.tag === "online" ? "play/" : "")));
      if (type === "games-in-category") out.push(list(gameItems(filters.withTag(lang.code, route.tag))));
      if (type === "games-a-z") out.push(list(gameItems(filters.byLang[lang.code])));
      if (type === "games-with-scoresheet") {
        const brand = brandSheets(lang).map((game) => ({ url: game.tile.href, name: game.tile.name }));
        out.push(list([...gameItems(filters.withTag(lang.code, "scoresheet"), "scoresheet/"), ...brand]));
      }
      if (type === "guide-overview") out.push(list(guide.articles.map((article) => ({ url: `${url("guide", lang)}${article.langs[lang.code].slug}/`, name: article.langs[lang.code].title }))));
      if (type === "commercial-overview") out.push(list(commercial.games.map((game) => ({ url: `${url("commercial", lang)}${game.langs[lang.code].slug}/`, name: game.name }))));
      out.push(breadcrumbList([home, { name: lang.t[route.key]?.h1, url: pageUrl }]));
      out.splice(0, out.length, ...out.filter(Boolean));
      const faq = lang.t[route.key]?.faq;
      if (Array.isArray(faq) && faq.length) {
        out.push({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          url: pageUrl,
          mainEntity: faq.map((item) => ({ "@type": "Question", name: plainText(item.q), acceptedAnswer: { "@type": "Answer", text: plainText(item.a) } })),
        });
      }
      return out;
    },

    /** Overview of the Guide (pages/guide-overview.astro): one card per article, newest first. */
    guideOverview(lang) {
      const date = new Intl.DateTimeFormat(lang.htmlLang, { dateStyle: "long", timeZone: "UTC" });
      const base = url("guide", lang);
      return {
        articles: guide.articles.map((article) => {
          const a = article.langs[lang.code];
          return { href: `${base}${a.slug}/`, title: a.title, description: a.description, date: date.format(new Date(article.date)), draft: article.draft };
        }),
      };
    },

    /** An article of the Guide (pages/guide-article.astro): text, date, its games as tiles, back to the overview. */
    guideArticle(route, lang) {
      const article = route.article;
      const a = article.langs[lang.code];
      const date = new Intl.DateTimeFormat(lang.htmlLang, { dateStyle: "long", timeZone: "UTC" });
      const byLang = filters.byLang[lang.code];
      return {
        html: a.html,
        date: date.format(new Date(article.date)),
        datetime: article.date,
        own: a.own,
        games: article.games.map((slug) => byLang.find((game) => game.slug === slug)).filter(Boolean),
        back: url("guide", lang),
      };
    },

    /** Overview of the commercial games (pages/commercial-overview.astro): one card per game. */
    commercialOverview(lang) {
      const t = lang.t.commercial;
      const base = url("commercial", lang);
      const card = (game) => ({
        href: `${base}${game.langs[lang.code].slug}/`,
        name: game.name,
        tagline: game.langs[lang.code].tagline,
        meta: `${commercialPlayers(game, lang.t)} · ${fill(t.ageValue, { n: game.age })} · ${game.publisher}`,
        draft: game.draft,
      });
      return {
        cats: CATEGORIES.map((key) => ({ key, label: lang.t.categories[key].name, games: commercial.games.filter((game) => game.category === key).map(card) })),
      };
    },

    /** Page of a commercial game (pages/commercial-game.astro): short answer, facts, the publisher's rules,
     *  text, our games as tiles and the way back to the overview. */
    commercialGame(route, lang) {
      const t = lang.t.commercial;
      const game = route.commercial;
      const g = game.langs[lang.code];
      const date = new Intl.DateTimeFormat(lang.htmlLang, { dateStyle: "long", timeZone: "UTC" });
      const languageName = (code) => new Intl.DisplayNames([lang.htmlLang], { type: "language" }).of(code);
      const byLang = filters.byLang[lang.code];
      const facts = [
        [t.players, commercialPlayers(game, lang.t)],
        [t.age, fill(t.ageValue, { n: game.age })],
        ...(game.minutes ? [[t.duration, fill(t.durationValue, { n: game.minutes })]] : []),
        [t.publisher, game.publisher],
      ];
      return {
        answer: g.answer,
        facts,
        rules: g.rules,
        rulesNote: g.rulesLang ? fill(t.rulesIn, { language: languageName(g.rulesLang) }) : "",
        rulesText: fill(t.rulesP, { publisher: game.publisher }),
        publisherUrl: g.publisherUrl,
        trademark: fill(t.trademark, { name: game.name }),
        html: g.html,
        own: g.own,
        date: date.format(new Date(game.checked)),
        datetime: game.checked,
        games: game.games.map((slug) => byLang.find((own) => own.slug === slug)).filter(Boolean),
        back: url("commercial", lang),
      };
    },

    /** Menu of the hub (HubNav.astro on wide screens, HubMenu.astro on phones). */
    menu(lang) {
      const t = lang.t;
      const m = t.menu;
      const tile = (game) => ({
        href: gameHref(game, lang, site),
        art: artItems(menu.art[game.slug]),
        name: gameName(game, t),
        players: playersText(game, t),
        sheet: game.pages.includes("scoresheet"),
      });
      return {
        random: randomGameUrls(games, lang, site),
        find: [FIND_MENU.slice(0, 3), FIND_MENU.slice(3, 6), FIND_MENU.slice(6, 9)].map((col) => col.map((key) => findEntry(m, key, lang))),
        more: MORE_MENU.map((group) => ({ h: m[group.h], items: group.items.map((item) => moreEntry(m, item, lang)) })),
        categories: menu.categories.map((cat) => {
          const featured = cat.featured
            ? {
                ...m.featured[cat.featured.slug],
                name: gameName(cat.featured, t),
                players: playersText(cat.featured, t),
                play: cat.featured.pages.includes("play"),
                href: gameHref(cat.featured, lang, site, cat.featured.pages.includes("play") ? "play/" : ""),
                art: artItems(menu.art[cat.featured.slug]),
              }
            : null;
          return {
            key: cat.key,
            label: m[cat.key],
            popular: cat.popular.map(tile),
            popularSoon: cat.popularSoon.map((s) => ({ icon: SOON_ICONS[s] || "die", name: m.soon[s], sub: m.soonSub[s] })),
            more: cat.more.map((e) => (e.game ? { href: gameHref(e.game, lang, site), name: gameName(e.game, t) } : { soon: true, name: m.soon[e.soon] })),
            sheets: cat.sheets.length ? { href: `${url("sheets", lang)}#${cat.key}`, label: cat.sheets.length > 1 ? m.sheets : m.sheet } : null,
            // Dice games: a note "no pen needed", printable score sheets and (no featured game yet) the online dice
            dice: cat.key === "dice",
            diceOnline: cat.key === "dice" ? url("diceOnline", lang) : "",
            print: url("print", lang),
            featured,
            all: { href: url(cat.key, lang), label: m.all[cat.key] },
          };
        }),
        online: url("online", lang),
      };
    },

    /** Footer of the hub (HubFooter.astro): the four columns as [{ label, url, soon }]. */
    footer(lang) {
      const t = lang.t;
      const m = t.menu;
      const link = (label, href = "", soon = false) => ({ label, url: href, soon });
      return {
        random: randomGameUrls(games, lang, site),
        popular: menu.footerPopular.map((e) => (e.game ? link(gameName(e.game, t), gameHref(e.game, lang, site)) : link(m.soon[e.soon], "", true))),
        games: [
          ...menu.categories.map((cat) => link(m[cat.key], url(cat.key, lang))),
          link(findLabel(m, "allGames"), url("allGames", lang)),
          link(m.play, url("online", lang)),
        ],
        find: FOOTER.find.map((key) => link(findLabel(m, key), url(key, lang))),
        helpers: FOOTER.helpers.map((item) => link(m.moreItems[item.label], pageUrl(item, lang), !pageUrl(item, lang))),
      };
    },

    /** Box "Find more games" at the end of every list page (ListPage.astro): entries of the "Find" menu that have a page, without this one. */
    filterLinks(lang, textKey) {
      return FIND_MENU.filter((key) => url(key, lang) && key !== textKey).map((key) => findEntry(lang.t.menu, key, lang));
    },

    /** Tiles and compact links of games (GameTile.astro, GameTiles.astro). */
    tile: (game, lang, langCode = "", sub = "") => gameTile(game, lang, lang.t, site, langCode, sub),
    link: (game, lang, langCode = "") => gameLink(game, lang, lang.t, site, langCode),

    /** QR box of the start page (HubShare.astro): always hostelgames.com, shown as the brand. */
    share(lang) {
      const href = `https://hostelgames.com${lang.path}`;
      return { href, label: href.replace("https://h", "H").replace(/\/$/, "") };
    },

    /** Start page (pages/hub-home.astro): the big game, quick filters, popular games, the categories with their games. */
    hubHome(lang) {
      const t = lang.t;
      const hero = menu.hero;
      return {
        hero: hero && {
          name: gameName(hero, t),
          href: gameHref(hero, lang, site),
          play: hero.pages.includes("play") ? gameHref(hero, lang, site, "play/") : null,
        },
        filters: START_FILTERS.filter((key) => url(key, lang) && t.menu.findItems[key]).map((key) => ({ href: url(key, lang), label: findLabel(t.menu, key) })),
        all: url("allGames", lang),
        popular: menu.footerPopular.filter((e) => e.game).map((e) => e.game),
        categories: categories.map((cat) => ({
          key: cat.key,
          texts: t.categories[cat.key],
          all: { href: url(cat.key, lang), label: t.menu.all[cat.key] },
          games: cat.games.map((game) => {
            const gt = t.games?.[game.slug] ?? {};
            const href = gameHref(game, lang, site);
            const meta = [
              fill(t.mLanguages, { n: game.languages.length }),
              ...(game.pages.includes("play") ? [t.mBots] : []),
              ...(game.players ? [fill(t.mPlayers, { min: game.players.min, max: game.players.max })] : []),
              ...(game.duration ? [game.duration] : []),
            ].join(" · ");
            return {
              href,
              name: gt.name || game.name,
              tagline: gt.tagline,
              meta,
              sheet: game.pages.includes("scoresheet") ? `${href}scoresheet/` : null,
              draft: game.status === "draft",
            };
          }),
        })),
      };
    },

    /** Info page (pages/info-page.astro, type "info-page" in the register): its sections with their texts (lang.t.<key>),
     *  the section bar and the box at the end. */
    infoPage(route, lang) {
      const page = route.page;
      const texts = lang.t[page.key] ?? {};
      const sections = page.sections.map((s) => {
        if (s === "faq") return { id: "faq", faq: true, nav: texts.faqNav };
        const nav = s.nav ? texts[s.nav] : null;
        if (s.figure) return { id: s.id, figure: s.figure, nav };
        return {
          id: s.id,
          nav,
          h: texts[s.h],
          lead: s.lead ? texts[s.lead] : "",
          blocks: s.content.map((block) => {
            const [type] = Object.keys(block);
            return type === "figure" ? { type, name: block.figure } : { type, text: texts[block[type]] };
          }),
        };
      });
      return {
        texts,
        nav: sections.filter((s) => s.nav).map((s) => [s.id, s.nav]),
        sections,
        next: page.next ? [[texts[page.next.h], texts[page.next.p], page.next.page ? url(page.next.page, lang) : lang.path, texts[page.next.btn]]] : null,
      };
    },

    /** Yahtzee score sheet (HubFigures.astro yahtzeeSheet): texts of the score sheet, field names, the link to
     *  the page of the brand-name game (only if the site builds it) and the trademark note. */
    yahtzeeSheet(lang) {
      const page = lang.t.yahtzeeSheet;
      const brand = commercial.games.find((game) => game.id === "yahtzee");
      return {
        texts: page.sheet,
        extra: { fields: page.fields },
        rules: brand ? { href: `${url("commercial", lang)}${brand.langs[lang.code].slug}/`, label: page.rulesLink } : null,
        trademark: fill(lang.t.commercial.trademark, { name: "Yahtzee" }),
      };
    },

    /** Online dice tool (HubFigures.astro diceOnlineTool): game presets from game.json ("dice") and
     *  the JSON payload read by assets/dice-online.js (#dice-config). */
    diceOnline(lang) {
      const t = lang.t;
      const d = t.diceOnline;
      const preset = (game) => ({
        count: game.dice.count,
        hold: Boolean(game.dice.hold),
        rolls: game.dice.rolls ?? 0,
        hidden: Boolean(game.dice.hidden),
        sum: game.dice.sum !== false,
      });
      const meta = (p) => {
        const parts = [p.count === 1 ? d.dieOne : fill(d.dieMany, { n: p.count })];
        if (p.hold) parts.push(d.metaHold);
        if (p.rolls) parts.push(p.rolls === 1 ? d.metaRollsOne : fill(d.metaRollsMany, { n: p.rolls }));
        if (p.hidden) parts.push(d.metaCup);
        return parts.join(" · ");
      };
      const withDice = games.filter((game) => game.dice);
      // Preset buttons: dice games (category "dice"), live first then by localized name;
      // ?game=<slug> lookup includes every visible game with a `dice` field (e.g. Mäxchen Drinking Game).
      const presets = withDice
        .filter((game) => game.category === "dice")
        .map((game) => {
          const p = preset(game);
          return { slug: game.slug, name: gameName(game, t), meta: meta(p), live: game.status === "live", ...p };
        })
        .sort((a, b) => Number(b.live) - Number(a.live) || a.name.localeCompare(b.name, lang.code));
      const gameMap = Object.fromEntries(withDice.map((game) => [game.slug, preset(game)]));
      return {
        presets,
        config: {
          games: gameMap,
          t: {
            tapToRoll: d.tapToRoll,
            tapToHold: d.tapToHold,
            heldCount: d.heldCount,
            allHeld: d.allHeld,
            rollsReady: d.rollsReady,
            rollOf: d.rollOf,
            rollsDone: d.rollsDone,
            cupReady: d.cupReady,
            cupCovered: d.cupCovered,
            cupPass: d.cupPass,
            cupPeeking: d.cupPeeking,
            cupRevealed: d.cupRevealed,
            rollBtn: d.rollBtn,
            rollCupBtn: d.rollCupBtn,
            peekBtn: d.peekBtn,
            revealBtn: d.revealBtn,
            coverBtn: d.coverBtn,
            sumLabel: d.sumLabel,
            rollsUnlimited: d.rollsUnlimited,
            historyEmpty: d.historyEmpty,
            historySum: d.historySum,
            dieAria: d.dieAria,
            dieAriaOpen: d.dieAriaOpen,
            dieAriaHold: d.dieAriaHold,
            dieAriaHeld: d.dieAriaHeld,
            heldBadge: d.heldBadge,
            announce: d.announce,
            announceSum: d.announceSum,
            announceCovered: d.announceCovered,
            announceHidden: d.announceHidden,
          },
        },
      };
    },

    /** Printables (HubFigures.astro printables, downloads of the page in the register): one card per download
     *  with its preview (in the page's language, else English) and one PDF button per language – the page's
     *  language first, then English; a game with an online score sheet gets a link to it. */
    printables(route, lang) {
      const p = lang.t[route.key];
      return (route.page.downloads ?? []).map((d) => {
        const own = d.files[lang.code] ? lang.code : "en";
        const codes = [own, ...Object.keys(d.files).filter((code) => code !== own).sort((a, b) => (a === "en" ? -1 : b === "en" ? 1 : a.localeCompare(b)))];
        const game = d.game ? games.find((g) => g.slug === d.game) : null;
        return {
          key: d.key,
          ...p.items[d.key],
          preview: `/assets/print/${d.files[own]}.png`,
          // Preview 400 px wide, height from the paper (A4 210 × 297 mm, A5 148 × 210 mm)
          height: Math.round(d.paper === "A5" ? (400 * 210) / 148 : (400 * 297) / 210),
          files: codes.map((code, i) => ({
            href: `/assets/print/${d.files[code]}.pdf`,
            label: fill(p.pdfIn, { language: p.languages[code] }),
            lang: code,
            main: i === 0,
          })),
          online: game?.pages.includes("scoresheet") ? { href: gameHref(game, lang, site, "scoresheet/"), label: p.online } : null,
        };
      });
    },

    /** Offline page: adding to the home screen on iPhone and Android (HubFigures.astro homeScreen). */
    homeScreen(lang) {
      const o = lang.t.offline;
      return ["ios", "android"].map((sys) => ({ h: o[`${sys}H`], steps: o[sys] }));
    },

    /** Category page (pages/games-in-category.astro): its games, links that narrow it down, games coming soon. */
    gamesInCategory(route, lang) {
      const t = lang.t;
      const f = t.filter;
      const filter = gameFilter(lang, { cat: route.tag });
      const menuCat = menu.categories.find((c) => c.key === route.key);
      const coming = menuCat ? [...menuCat.popularSoon, ...menuCat.more.filter((e) => e.soon).map((e) => e.soon)] : [];
      const p = t[route.key];
      // Subcategory "brand-name games": only where the site builds their pages (not yet on hostelgames.com)
      const brandUrl = url("commercial", lang);
      const brand = brandUrl ? brandGames(lang).filter((game) => game.tags.includes(route.tag)) : [];
      return {
        nav: [["games", f.gamesNav], ...(brandUrl ? [["brand", f.tags.brand]] : []), ["about", p.aboutNav], ["faq", f.faqNav]],
        brand: brandUrl ? { list: brand, url: brandUrl } : null,
        about: p.about ?? [],
        filter,
        soonNote: filter.shown.some((game) => game.soon),
        combos: combos.list.filter((c) => c.parent === route.key).map((c) => pageLink(c.key, lang)),
        coming: comingNames(t, coming),
      };
    },

    /** Landing page of a combination (pages/games-combo.astro): its text, games and related pages. */
    gamesCombo(route, lang) {
      const t = lang.t;
      const combo = route.combo;
      const list = comboGames(combo, lang);
      const related = [
        ...(combo.parent ? [combo.parent] : []),
        ...combos.list.filter((c) => c.key !== combo.key && c.key !== combo.parent && (combo.parent ? c.parent === combo.parent : c.parent === combo.key)).map((c) => c.key),
        ...(combo.also ?? []),
      ];
      return {
        about: t.combos[combo.key].about,
        list,
        heading: countText(t.filter, list.length),
        soonNote: list.some((game) => game.soon),
        related: related.map((key) => pageLink(key, lang)),
      };
    },

    /** Games with one tag (pages/games-with-tag.astro): its games, heading, games coming soon, about text with the thresholds. */
    gamesWithTag(route, lang) {
      const t = lang.t;
      const f = t.filter;
      const p = t[route.key];
      // "Play online": the tiles of games with that tag open the game itself (page play/), not its rules
      const filter = gameFilter(lang, { tag: route.tag, sub: route.tag === "online" ? "play/" : "" });
      return {
        nav: [["games", f.gamesNav], ["about", p.aboutNav], ["faq", f.faqNav]],
        filter,
        combos: combos.list.filter((c) => c.all?.includes(route.tag)).map((c) => pageLink(c.key, lang)),
        soonNote: filter.shown.some((game) => game.soon),
        coming: comingNames(t, route.page?.soon ?? []),
        about: (p.about ?? []).map((para) => fill(para, { max: filterLimits.quickMax, min: filterLimits.groupMin })),
      };
    },

    /** All games A–Z (pages/games-a-z.astro): letters with their games, filter and sort buttons, count. */
    gamesAZ(lang) {
      const t = lang.t;
      const brand = url("commercial", lang) ? brandGames(lang) : [];
      const named = [...filters.byLang[lang.code], ...brand].sort((a, b) => a.label.localeCompare(b.label, lang.code));
      const filter = gameFilter(lang, { list: named });
      const all = filter.games;
      const groups = [];
      for (const game of all) {
        const group = groups.find((g) => g.letter === game.letter);
        if (group) group.games.push(game);
        else groups.push({ letter: game.letter, id: `letter-${game.letter === "#" ? "num" : game.letter.toLowerCase()}`, games: [game] });
      }
      return { filter, groups, nav: [...groups.map((g) => [g.id, g.letter]), ["faq", t.filter.faqNav]] };
    },

    /** Games by number of players (pages/games-by-players.astro): section bar and one section per number. */
    gamesByPlayers(lang) {
      const t = lang.t;
      const p = t.players;
      const max = filters.playersMax;
      const sections = filters.players(lang.code).map((sec) => ({
        id: `players-${sec.n}`,
        jump: sec.n === "more" ? fill(p.moreShort, { n: max }) : sec.n,
        heading: sec.n === "more" ? fill(p.moreH, { n: max }) : fill(sec.n === 1 ? p.oneH : p.nH, { n: sec.n }),
        count: sec.games.length ? countText(t.filter, sec.games.length) : "",
        games: sec.games,
      }));
      return { nav: [["numbers", p.listNav], ["faq", t.filter.faqNav]], sections };
    },

    /** Games by language (pages/games-by-language.astro). */
    gamesByLanguage(lang) {
      const t = lang.t;
      const langs = filters.languages(lang.code).map((l) => ({
        ...l,
        count: countText(t.filter, l.games.length),
        inText: fill(l.games.length === 1 ? t.language.inOne : t.language.inMany, { n: l.games.length }),
      }));
      return { nav: [["languages", t.language.listNav], ["faq", t.filter.faqNav]], langs, heading: fill(t.language.listH, { n: langs.length }) };
    },

    /** Online score sheets (pages/games-with-scoresheet.astro): one section per category that has one. */
    gamesWithScoresheet(lang) {
      const t = lang.t;
      const cats = ["cards", "dice", "drinking"]
        .filter((c) => filters.countTags(lang.code, [c, "scoresheet"]))
        .map((c) => ({ key: c, label: t.categories[c].name, games: [...filters.withTags(lang.code, [c, "scoresheet"]), ...brandSheets(lang).filter((game) => game.category === c)] }));
      return {
        cats,
        nav: [...cats.map((c) => [c.key, c.label]), ["about", t.sheets.aboutNav], ["faq", t.filter.faqNav]],
        about: t.sheets.about ?? [],
        soonNote: filters.withTag(lang.code, "scoresheet").some((game) => game.soon),
        // Printable score sheets (page "Printables")
        print: url("print", lang),
      };
    },
  };
}
