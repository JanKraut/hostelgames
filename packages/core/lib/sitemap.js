// sitemap.xml and robots.txt for search engines. Only built at the root of an indexable domain:
// - the hub (hostelgames.com): its start page in every hub language plus all pages of live games
//   hosted below hostelgames.com/<path>/ (passed via `games`),
// - live games on their own domain (e.g. shitheadgame.de): their pages from game.json in every language.
// Games without a domain of their own and the GitHub Pages preview get neither file.
//
// Written after the build by lib/output.js (finishBuild); the hub passes its hosted games and
// its own pages (astro/target.js, option sitemap).
//
// <lastmod>: the day of the last commit that changed the texts of a page (lib/lastmod.js), so it only
// moves with a real change and stays the same from build to build. Without the history of the
// repository, or for a page whose sources are not known, the entry has no <lastmod>.
import { gameSources, gitDates, latestChange } from "./lastmod.js";
import { languageList } from "./languages.js";
import { SUBPATHS, hasPage, isOwnPage, subpathOf } from "./routes.js";

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** Folder of a game below games/ (its game.json lies there). */
const folderOf = (game) => (game.dir ? String(game.dir.pathname ?? game.dir).replace(/\/$/, "").split("/").pop() : game.slug);

function urlEntries(game, languages, dates) {
  const folder = folderOf(game);
  // Page by page: a page some languages don't have yet (pageLanguages) is only listed in those that do.
  return [...Object.keys(SUBPATHS).filter((page) => game.pages.includes(page)), ...game.pages.filter(isOwnPage)]
    .flatMap((page) => subEntries([subpathOf(page)], languages.filter((l) => hasPage(game, page, l.code)), dates, (code) => gameSources(folder, code)));
}

/** <url> entries of folders below each language folder, e.g. ["", "offline/"]. A folder may also be
 *  { code: folder } when it is translated, e.g. { en: "who-goes-first/", de: "wer-faengt-an/" }, or
 *  { at: <folder>, sources: (code) => [files] } with the source files of its texts (for <lastmod>).
 *  `sourcesOf(code)`: source files of every folder in `subs` (a game: lib/lastmod.js gameSources). */
function subEntries(subs, languages, dates, sourcesOf) {
  return subs.flatMap((item) => {
    const entry = item && typeof item === "object" && "at" in item ? item.at : item;
    const sources = item && typeof item === "object" && "at" in item ? item.sources : sourcesOf;
    const sub = (l) => (typeof entry === "string" ? entry : entry[l.code]);
    const alternates = [
      ...languages.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${escape(l.url + sub(l))}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escape(languages[0].url + sub(languages[0]))}"/>`,
    ].join("\n");
    return languages.map((l) => {
      const lastmod = sources ? latestChange(dates, sources(l.code)) : null;
      return `  <url>\n    <loc>${escape(l.url + sub(l))}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}${alternates}\n  </url>`;
    });
  });
}

/** Whether a site gets sitemap.xml and robots.txt (see top of this file). */
export const hasSitemap = (site) => site.indexable && (site.game ? site.ownDomain && site.game.status === "live" : site.pathPrefix === "/");

/** { "sitemap.xml": …, "robots.txt": … } of a site, or {} if it gets none. */
// `paths`: further folders of the site itself below each language folder (the hub's own
// pages), listed after its start page: "offline/", or { en: "who-goes-first/", de: "wer-faengt-an/" },
// or { at: <one of those>, sources: (code) => [files] }. `home`: source files of the hub's start page
// by language. `dates`: { file: "YYYY-MM-DD" } of the last changes (default: from git, lib/lastmod.js).
export function sitemapFiles(site, languages, { games = [], paths = [], home, dates = gitDates() } = {}) {
  if (!hasSitemap(site)) return {};
  const root = site.origin + site.pathPrefix;
  const urls = [
    ...(site.game ? urlEntries(site.game, languages, dates) : subEntries([""], languages, dates, home)),
    ...subEntries(paths, languages, dates),
    ...games.flatMap((game) => urlEntries(game, languageList(game.languages, `${root}${game.path}/`), dates)),
  ];
  return {
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`,
    "robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${root}sitemap.xml\n`,
  };
}
