// Which sites one Astro build (or dev server) makes, from the environment that scripts/run.js and
// scripts/build-all.js set:
//
//   HG_SITES          "all": the hub with the games below it, laid out like the main domain (default)
//                     "hub" or a game's slug: only that site (npm run build -- <name>, npm start -- <name>)
//   SITE_ORIGIN       default https://jankraut.github.io (GitHub Pages preview, noindex)
//   SITE_PATH_PREFIX  default /hostelgames/ (all, hub) or /hostelgames/<path>/ (one game)
//
// "all" in the preview: the hub and every game below /hostelgames/<path>/, drafts included. On
// hostelgames.com (SITE_ORIGIN=https://hostelgames.com SITE_PATH_PREFIX=/): the hub and only the live
// games without a domain of their own (hostelgames.com/kniffel/) – a game on its own domain is built on
// its own (SITE_ORIGIN=https://shitheadgame.de SITE_PATH_PREFIX=/ npm run build -- shithead).
//
// Each site: { name, kind ("game" | "hub"), folder (below the build's base, "" or "<path>/"), dir, site,
// languages, nav, dirs, siteFiles, assetVersion, paths (its pages for astro/page.astro), and for the
// output (astro/assets.js) serviceWorker, cacheName, sitemap }.
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import allGames from "../packages/core/lib/games.js";
import { createLanguages } from "../packages/core/lib/languages.js";
import { createNav } from "../packages/core/lib/nav.js";
import { assetVersion, siteFilesOf } from "../packages/core/lib/output.js";
import { gameRoutes } from "../packages/core/lib/routes.js";
import { PAGES_ORIGIN, PAGES_PREFIX, createSite, gamesInBuild } from "../packages/core/lib/site.js";
import { hubData } from "../hub/lib/data.js";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

const folderPrefix = (prefix) => {
  let p = prefix.startsWith("/") ? prefix : `/${prefix}`;
  if (!p.endsWith("/")) p += "/";
  return p;
};

/** Pages of a game: every page of game.json in every language, and its 404 page (404.html). */
function gamePaths(languages, game) {
  const pages = gameRoutes(game, languages).map((route) => ({ path: route.path, route }));
  const lang = languages[0];
  const notFound = { lang, subpath: "", head: "notfound", notFound: true, title: `${lang.t.nfT} · ${game.name}`, description: lang.t.nfH };
  return [...pages, { path: "/404", route: notFound }];
}

/** Pages of the hub: start page, the pages of the register by type (hub/lib/pages.js), the Guide's articles, the commercial games, the combinations of filters and the 404 page. */
function hubPaths(data) {
  const start = data.routes.start.map((route) => ({ path: route.path, route, type: "hub-home" }));
  const pages = Object.entries(data.hubpages.byType).flatMap(([type, routes]) => routes.map((route) => ({ path: route.path, route, type })));
  const articles = data.guide.routes.map((route) => ({ path: route.path, route, type: "guide-article" }));
  const commercial = data.commercial.routes.map((route) => ({ path: route.path, route, type: "commercial-game" }));
  // 404 page (404.html): in the first language, not listed anywhere (no menu, no sitemap, always noindex).
  const lang = data.languages[0];
  const notFound = { lang, subpath: "", notFound: true, title: lang.t.notFound.seoT, description: lang.t.notFound.seoD };
  const combos = data.combos.routes.map((route) => ({ path: route.path, route, type: "games-combo" }));
  return [...start, ...pages, ...articles, ...commercial, ...combos, { path: "/404", route: notFound, type: "hub-notfound" }];
}

function gameSite(game, where, folder) {
  const dir = fileURLToPath(game.dir);
  const site = createSite(pathToFileURL(join(dir, "game.json")), where);
  const languages = createLanguages(site, pathToFileURL(join(dir, "i18n/")));
  const dirs = { srcDir: dir, assets: join(dir, "assets") };
  return {
    name: game.slug,
    kind: "game",
    folder,
    dir,
    site,
    languages,
    nav: createNav(site),
    dirs,
    siteFiles: siteFilesOf(site, dirs),
    assetVersion: assetVersion(dirs),
    paths: gamePaths(languages, site.game),
    serviceWorker: true,
    cacheName: game.slug,
  };
}

function hubSite(where, folder) {
  const site = createSite(null, where);
  const data = hubData(site);
  const dir = join(ROOT, "hub");
  const dirs = { srcDir: dir, assets: join(dir, "assets") };
  const { languages, hubpages, guide, commercial, combos } = data;
  return {
    name: "hub",
    kind: "hub",
    folder,
    dir,
    site,
    languages,
    data,
    nav: createNav(site),
    dirs,
    siteFiles: siteFilesOf(site, dirs),
    assetVersion: assetVersion(dirs),
    paths: hubPaths(data),
    // No service worker on the hub: each game has its own one below /<game>/.
    serviceWorker: false,
    // sitemap.xml / robots.txt (only on hostelgames.com): start page and the hub's own pages in every hub
    // language, plus all pages of live games below hostelgames.com/<path>/ (no domain of their own).
    sitemap: {
      languages,
      games: data.games.filter((game) => !game.domain),
      // Source files of the texts of each page, for <lastmod> (packages/core/lib/lastmod.js).
      home: (code) => [`hub/i18n/${code}/common.json`],
      paths: [
        ...hubpages.list.map((page) => ({ at: hubpages.subpaths(page.key), sources: (code) => [`hub/i18n/${code}/${page.key}.json`] })),
        ...guide.routes
          .filter((r) => r.lang.code === "en")
          .map((r) => ({ at: r.subpaths, sources: (code) => [`hub/guide/${r.article.id}/${r.article.langs[code]?.own ? code : "en"}.md`] })),
        ...combos.routes.filter((r) => r.lang.code === "en").map((r) => ({ at: r.subpaths, sources: (code) => [`hub/i18n/${code}/combos.json`] })),
        ...commercial.routes
          .filter((r) => r.lang.code === "en")
          .map((r) => ({ at: r.subpaths, sources: (code) => [`hub/commercial/${r.commercial.id}/${r.commercial.langs[code]?.own ? code : "en"}.md`] })),
      ],
    },
  };
}

/** { name, base, outDir, sites } of the build described by the environment (see top). */
async function makeTarget(env) {
  const name = env.HG_SITES || "all";
  if (name === "all") {
    const origin = env.SITE_ORIGIN ?? PAGES_ORIGIN;
    const prefix = folderPrefix(env.SITE_PATH_PREFIX ?? PAGES_PREFIX);
    const games = gamesInBuild(allGames(), origin);
    const sites = [hubSite({ origin, pathPrefix: prefix }, ""), ...games.map((game) => gameSite(game, { origin, pathPrefix: `${prefix}${game.path}/` }, `${game.path}/`))];
    return { name, base: prefix, outDir: join(ROOT, "_site"), sites };
  }
  // One site: on its own domain (SITE_PATH_PREFIX=/) or in the preview below /hostelgames/<path>/.
  const origin = env.SITE_ORIGIN ?? PAGES_ORIGIN;
  if (name === "hub") {
    const hub = hubSite({ origin, pathPrefix: folderPrefix(env.SITE_PATH_PREFIX ?? PAGES_PREFIX) }, "");
    return { name, base: hub.site.pathPrefix, outDir: join(ROOT, "hub/_site"), sites: [hub] };
  }
  const game = allGames().find((g) => g.slug === name);
  if (!game) throw new Error(`HG_SITES: there is no games/${name}/game.json`);
  const site = gameSite(game, { origin, pathPrefix: folderPrefix(env.SITE_PATH_PREFIX ?? `${PAGES_PREFIX}${game.path}/`) }, "");
  return { name, base: site.site.pathPrefix, outDir: join(site.dir, "_site"), sites: [site] };
}

const cache = new Map();

/** Dev server: texts or game data changed, the next target() reads everything again. */
export function forgetTargets() {
  cache.clear();
}

/** The build described by the environment (worked out once per environment). */
export function target(env = process.env) {
  const key = JSON.stringify([env.HG_SITES, env.SITE_ORIGIN, env.SITE_PATH_PREFIX]);
  if (!cache.has(key)) cache.set(key, makeTarget(env));
  return cache.get(key);
}

/** Routes of every site for getStaticPaths in astro/page.astro: params.path below the build's base. */
export async function staticPaths(env = process.env) {
  const { sites } = await target(env);
  return sites.flatMap((s) =>
    s.paths.map(({ path, ...props }) => {
      const below = (s.folder + path.replace(/^\//, "")).replace(/\/$/, "");
      return { params: { path: below || undefined }, props: { s, ...props } };
    }),
  );
}
