// Search index of the finished pages (Pagefind), written after the build into <site>/pagefind/. The search window of every
// page reads it: packages/core/components/SearchBox.astro, assets/search.js, addresses from lib/nav.js (search).
//
// One index per domain, in the folder of the site that has it:
//   hostelgames.com    pagefind/                the hub and every game of the build without a domain of its own
//   shitheadgame.de    pagefind/                the game (in the preview: shitheadgame/pagefind/)
// The search can load the index of the other domain as well (mergeIndex); .htaccess of both allows it (CORS).
//
// One index for all languages, not one per language, so a search also finds pages in other languages. Pagefind then knows the
// word stems of one language only (English); in the others a word finds longer forms ("Karte" → "Karten"), not shorter ones.
//
// Each result has: filter "lang" (code of its language), meta "title" (title of the page without the site's name) and
// meta "id" – the same for a page in every language ("shithead/strategy", "hub/offline", "hub/guideArticle/cabo-vs-cambio"),
// to show it once. The rules of a game also have every name of the game as filter "game", so the search can put the
// game itself first when someone types its name ("Arschloch" → Asshole).
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as pagefind from "pagefind";

/** Parts of <header> and <main> that say nothing about the page itself: without them a search for "Shithead" would
 *  find every list of games, and results would quote buttons. */
export const NOT_SEARCHED = [
  // menus and boxes to other pages
  ".sitehead", ".backlink", ".qrpop", ".searchpop", ".sharebox", "#next-steps", ".flinks",
  // tiles and filters of the games
  ".hub-hero", ".gfilter", ".games", ".glinks", ".refine-h",
  // pictures with text in them
  ".fan", ".goal-icon", ".card", ".fs-scales",
  // controls of the tools, the quiz
  ".js-only", "#sheet-game", "#sheet-result",
];

/** Sites of the build by the index they belong to: [{ folder, sites }] – the hub with the games below it, and each game with
 *  its own domain. A game without one, built alone, has no index (its pages are in the hub's). */
export function indexesOf(sites) {
  const own = (s) => s.kind === "hub" || Boolean(s.site.game?.domain);
  return sites
    .filter(own)
    .map((s) => ({ folder: s.folder, sites: s.kind === "hub" ? [s, ...sites.filter((x) => !own(x))] : [s] }));
}

/** The same page in every language has the same id. */
function idOf(s, route) {
  if (s.kind === "game") return `${s.name}/${route.page}`;
  return ["hub", route.key ?? "start", route.article?.id ?? route.commercial?.id].filter(Boolean).join("/");
}

const attribute = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** Every name of a game in a language, for its rules page; none for all other pages. */
function namesOf(s, route) {
  if (s.kind !== "game" || route.page !== "rules") return [];
  const { game } = s.site;
  const { h1, name } = route.lang.t;
  return [...new Set([game.name, name ?? h1, ...(game.alternateName ?? [])])];
}

/** The page as Pagefind reads it: only <header> and <main>, with language, id, title and names. The published page stays as it is. */
export function markPage(html, { id, lang, title, names = [] }) {
  const filters = names.map((name) => `<meta data-pagefind-filter="game[content]" content="${attribute(name)}">`).join("");
  const marks = {
    "</head>": `${filters}</head>`,
    "<header": `<header data-pagefind-body data-pagefind-meta="title:${attribute(title.replace(/ \| Hostelgames$/, ""))}"`,
    "<main": `<main data-pagefind-body data-pagefind-filter="lang:${lang}" data-pagefind-meta="id:${id}"`,
  };
  return Object.entries(marks).reduce((page, [tag, marked]) => {
    if (!page.includes(tag)) throw new Error(`search index: ${id} (${lang}) has no ${tag}`);
    return page.replace(tag, () => marked);
  }, html.replaceAll("><", "> <")); // <b>10</b><small>min</small> are two words
}

/** Pagefind reports errors as a list instead of throwing. */
function checked(result) {
  if (result.errors.length) throw new Error(`search index: ${result.errors.join("; ")}`);
  return result;
}

/** Writes pagefind/ for every index of the build, from its finished pages (last step of finishOutput, astro/assets.js). */
export async function writeSearchIndexes(outDir, sites) {
  try {
    for (const { folder, sites: parts } of indexesOf(sites)) {
      const { index } = checked(await pagefind.createIndex({ forceLanguage: "en", excludeSelectors: NOT_SEARCHED }));
      for (const s of parts) {
        for (const { route } of s.paths) {
          // Not the 404 pages, nor an article without a translation of its own (English text at a German address).
          if (route.notFound || (route.article ?? route.commercial)?.langs[route.lang.code].own === false) continue;
          const below = s.folder.slice(folder.length) + route.path.slice(1);
          const html = readFileSync(join(outDir, folder, below, "index.html"), "utf8");
          const content = markPage(html, { id: idOf(s, route), lang: route.lang.code, title: route.title, names: namesOf(s, route) });
          checked(await index.addHTMLFile({ url: `/${below}`, content }));
        }
      }
      const out = join(outDir, folder, "pagefind");
      checked(await index.writeFiles({ outputPath: out }));
      // Pagefind's own search windows: the site has its own.
      for (const file of readdirSync(out)) if (/^pagefind-(.*ui|highlight)\./.test(file)) rmSync(join(out, file));
    }
  } finally {
    await pagefind.close();
  }
}
