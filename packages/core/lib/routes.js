// Every page of a site with its address, independent of the static site generator: which page
// exists in which language, under which address, with which title and description. Astro builds its
// pages from it (getStaticPaths in astro/page.astro, through astro/target.js; hub: hub/lib/data.js).
//
// A route: { page | key, lang, subpath, path, title, description, … }
//   lang     the language object (lib/languages.js) with its texts lang.t
//   subpath  folder of the page below the language folder ("", "strategy/", "wer-faengt-an/")
//   path     root-relative address without the site's path prefix (lang.path + subpath)

/** Folder of each page of a game below a language folder; the same in every language. A name that is not listed here
 *  is a page of the game's own (isOwnPage), e.g. "ideas" → ideas/. */
export const SUBPATHS = { rules: "", strategy: "strategy/", quickstart: "quickstart/", more: "more/", variants: "variants/", adults: "adults/", play: "play/", scoresheet: "scoresheet/" };

/** Whether a page is the game's own: a content page the core has no name for, e.g. "ideas" and "extras" of White
 *  Elephant. Everything about it follows from its name: folder <page>/, content "<page>Sections" in game.json, texts
 *  i18n/<code>/<page>.json (tab = name in the menu, h1, h1sub, sub, nav.<id> …), title seo.<page>T, special parts
 *  figures/<page>.astro. */
export const isOwnPage = (page) => !(page in SUBPATHS);

/** Folder of a page below a language folder ("" for the rules). */
export const subpathOf = (page) => SUBPATHS[page] ?? `${page}/`;

/** Pages with the big header (hero), sections and share box; the tools (scoresheet, play) have their own frame. */
export const CONTENT_PAGES = ["rules", "strategy", "quickstart", "more", "variants", "adults"];

/** Whether a page is made of content from game.json (all but the tools), the game's own pages included. */
export const isContentPage = (page) => isOwnPage(page) || CONTENT_PAGES.includes(page);

/** What the header of each page shows below the header row (components/Head<Kind>.astro):
 *  hero = title, intro, picture, goal (and the fact sheet on the rules page); sheet / play = small header of the tool. */
export const HEADS = { rules: "hero", strategy: "hero", quickstart: "hero", more: "hero", variants: "hero", adults: "hero", scoresheet: "sheet", play: "play" };

/** Title and description of each page of a game: seo.<key>T and seo.<key>D in its texts. */
export const PAGE_SEO = { rules: "rules", strategy: "strategy", quickstart: "quick", more: "more", variants: "variants", adults: "adults", scoresheet: "sheet", play: "play" };

/** Key of a page in the texts seo.<key>T / seo.<key>D. */
export const seoKeyOf = (page) => PAGE_SEO[page] ?? page;

/** Whether a game offers a page in a language: every page in "pages", unless "pageLanguages" in game.json
 *  names the languages of that page, e.g. { "more": ["en", "de"] } while the other languages have no texts yet. */
export const hasPage = (game, page, code) => game.pages.includes(page) && (game.pageLanguages?.[page]?.includes(code) ?? true);

/** The pages of a game in one language, in the order of "pages" (all of them without a code). */
export const pagesIn = (game, code) => (code ? game.pages.filter((page) => hasPage(game, page, code)) : game.pages);

/** Pages of a game (game.pages) in every language that offers them, in the order of game.pages, then languages.
 *  offered    the languages that offer the page (hreflang, language redirect)
 *  subpaths   only if a language lacks the page: { code: folder }, there the language menu leads to the rules ("") */
export function gameRoutes(game, languages) {
  return game.pages.flatMap((page) => {
    const offered = languages.filter((lang) => hasPage(game, page, lang.code));
    const subpaths = offered.length < languages.length ? Object.fromEntries(languages.map((lang) => [lang.code, offered.includes(lang) ? subpathOf(page) : ""])) : undefined;
    return offered.map((lang) => ({
      page,
      lang,
      offered,
      ...(subpaths ? { subpaths } : {}),
      subpath: subpathOf(page),
      path: lang.path + subpathOf(page),
      title: lang.t.seo?.[`${seoKeyOf(page)}T`],
      description: lang.t.seo?.[`${seoKeyOf(page)}D`],
      hero: isContentPage(page),
      head: HEADS[page] ?? "hero",
    }));
  });
}

/** Folder of a page with a translated address in every language: <key>.slug in the texts,
 *  e.g. { en: "who-goes-first/", de: "wer-faengt-an/" }. */
export function translatedSubpaths(languages, key) {
  return Object.fromEntries(
    languages.map((lang) => {
      const slug = lang.t[key]?.slug;
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new Error(`${key}.slug (${lang.code}) must be lower case letters, digits and "-"`);
      return [lang.code, `${slug}/`];
    }),
  );
}

/** Pages of the hub: the start page (seo.title / seo.description) and each page in keys with its
 *  translated folder (texts <key>.slug, seoT, seoD). { start: [route …], page: { <key>: [route …] } } */
export function hubRoutes(languages, keys) {
  const start = languages.map((lang) => ({ key: undefined, lang, subpath: "", path: lang.path, title: lang.t.seo?.title, description: lang.t.seo?.description }));
  const page = Object.fromEntries(
    keys.map((key) => {
      const subpaths = translatedSubpaths(languages, key);
      return [key, languages.map((lang) => ({ key, lang, subpath: subpaths[lang.code], path: lang.path + subpaths[lang.code], title: lang.t[key].seoT, description: lang.t[key].seoD }))];
    }),
  );
  return { start, page };
}
