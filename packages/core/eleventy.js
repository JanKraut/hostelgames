// Eleventy plugin of @hostelgames/core. Every site in this repo (each game, the hub) adds it first:
//
//   import hostelgames from "@hostelgames/core/eleventy";
//   eleventyConfig.addPlugin(hostelgames, { site, languages });
//
// Games don't call it themselves: they are built with config/eleventy.js (scripts/run.js),
// the hub adds it in hub/eleventy.config.js.
//
// It provides
//   - root-relative links (/de/, /assets/…) prefixed with site.pathPrefix (HtmlBasePlugin)
//   - assets/core/: core.css (shared design, from assets/css/NN-*.css), sheet.css (online score sheet only), core.js (light / dark, language menu, offline),
//     fonts.css and the self-hosted font files listed in data/fonts.js
//   - global data site and languages (if passed), nav (lib/nav.js: texts and links of the header, sitehead.njk),
//     tracking (data/tracking.js), legal (data/legal.js: privacy policy,
//     legal notice, consent banner texts), fonts, coreFonts (files to preload),
//     assetVersion (appended as ?v=… to CSS and JS, changes with every change of a file)
//   - assets/core/share.js (QR button at the top of every page, share box) and qrcode.js
//   - assets/core/quiz.js: engine of the practice quiz (includes/quiz.njk), started by the
//     game's own assets/quiz.js with the rules of the game, or by assets/core/quiz-list.js with
//     the questions in the game's texts (quiz.questions); ready-made kinds of questions: quiz-types.js
//   - assets/core/play.js and play.css: frame of the game against bots (includes/play.njk): settings,
//     names, statistics, game over; only for games with "play" in game.json
//   - assets/core/scoresheet.js and scoresheet-rounds.js: engine of the online score sheet
//     (includes/sheet.njk), started by the game's own assets/scoresheet.js with the rules of the game
//   - figures (option, from lib/game.js): data of the game's special parts (games/<slug>/figures.js) as global figures
//   - the functions of lib/view.js as globals of the templates (what a page shows, worked out in JS)
//   - the shared includes in includes/ (header with menu, language menu, flags, footer,
//     tracking, playing cards, share box, language redirect, layouts/game.njk);
//     a site's own _includes win if a file has the same name
//   - after the build (lib/output.js, finishBuild): core.css, fonts.css, sitemap.xml and robots.txt
//     (lib/sitemap.js: hub on hostelgames.com with option sitemap, live games on their own domain),
//     manifest.webmanifest of a game
//   - for games: the 404 page (pages/404.njk, texts nf… from the game's i18n), with the layout
//     given as notFoundLayout (default "game")
//   - the service worker (assets/sw.js) with the list and a hash of all built files,
//     unless serviceWorker: false
//   - the dev server port from PORT (default 8080)
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { HtmlBasePlugin } from "@11ty/eleventy";
import fonts from "./data/fonts.js";
import legal from "./data/legal.js";
import tracking from "./data/tracking.js";
import { createNav } from "./lib/nav.js";
import { PAGES } from "./lib/games.js";
import { gameRoutes } from "./lib/routes.js";
import { fromData, quickOf, sectionsOf } from "./lib/content.js";
import { nextStepItems } from "./lib/next.js";
import * as view from "./lib/view.js";
import { CORE, CORE_ASSETS, assetVersion, copiedFiles, finishBuild, hasOwnManifest } from "./lib/output.js";

// Data of the core's own 404 template: one page (size larger than the number of languages), no layout of a page.
const NOT_A_PAGE = { pagination: { size: 1000 }, layout: false, eleventyExcludeFromCollections: true };
const INCLUDES = join(CORE, "includes");

export default function hostelgamesCore(eleventyConfig, options = {}) {
  const { site, languages, figures = {}, assets = "src/assets", includes = "src/_includes", serviceWorker = true, notFoundLayout = "game", sitemap } = options;
  if (!site) throw new Error("@hostelgames/core: pass { site } (from @hostelgames/core/site)");
  const cacheName = options.cacheName ?? site.game?.slug ?? "hostelgames";

  // npm start: PORT=8081 npm start – one dev server per worktree.
  eleventyConfig.setServerOptions({ port: Number(process.env.PORT ?? 8080) });
  eleventyConfig.addPlugin(HtmlBasePlugin);

  const srcDir = dirname(assets);
  const dirs = { srcDir, assets };
  const siteFiles = {
    faviconIco: existsSync(join(srcDir, "favicon.ico")),
    appleTouchIcon: existsSync(join(assets, "apple-touch-icon.png")),
    manifest: Boolean(site.game) || hasOwnManifest(dirs),
    ogImage: existsSync(join(assets, "og-image.png")) ? "assets/og-image.png" : null,
    // The practice quiz shows (includes/quiz.njk) as soon as the game has its rules in assets/quiz.js.
    quiz: existsSync(join(assets, "quiz.js")),
  };

  // ---------- Assets ----------
  // What is published as it is (lib/output.js): core assets, fonts, the site's src/assets/, root files.
  for (const [source, target] of copiedFiles(site, dirs)) {
    eleventyConfig.addPassthroughCopy({ [relative(process.cwd(), source)]: target });
  }
  eleventyConfig.addWatchTarget(CORE_ASSETS);
  eleventyConfig.addWatchTarget(INCLUDES);

  // ---------- Global data ----------
  eleventyConfig.addGlobalData("site", site);
  if (languages) eleventyConfig.addGlobalData("languages", languages);
  eleventyConfig.addGlobalData("nav", createNav(site));
  eleventyConfig.addGlobalData("tracking", tracking);
  eleventyConfig.addGlobalData("legal", legal);
  eleventyConfig.addGlobalData("fonts", fonts);
  // The two files every page needs first (body text and headings), fetched right away.
  eleventyConfig.addGlobalData("coreFonts", ["manrope-latin-400-normal.woff2", "manrope-latin-800-normal.woff2"]);
  eleventyConfig.addGlobalData("assetVersion", assetVersion(dirs));
  eleventyConfig.addGlobalData("siteFiles", siteFiles);
  // "Weiter"-Kästen at the end of every game page (lib/next.js, used by the layout)
  eleventyConfig.addNunjucksGlobal("nextStepItems", nextStepItems);
  // Data of a game's special parts (games/<slug>/figures.js, lib/game.js): figures.<name>(t) in its page files.
  eleventyConfig.addNunjucksGlobal("figures", figures);
  eleventyConfig.addWatchTarget("figures.js");
  // What the templates show (lists, links, texts by page, head of a page): lib/view.js, by name.
  for (const [name, value] of Object.entries(view)) if (typeof value === "function") eleventyConfig.addNunjucksGlobal(name, value);

  // ---------- Shared includes ----------
  // Nunjucks looks in the site's own _includes first, then in core/includes.
  // After them src/ itself, so the core content page can import a game's page file (src/rules.njk …).
  eleventyConfig.on("eleventy.engine.njk", ({ environment }) => {
    for (const loader of environment.loaders) {
      if (Array.isArray(loader.searchPaths) && !loader.searchPaths.includes(INCLUDES)) loader.searchPaths.push(INCLUDES);
      if (site.game && Array.isArray(loader.searchPaths) && !loader.searchPaths.includes(srcDir)) loader.searchPaths.push(srcDir);
    }
  });

  // Page frame for games: `layout: game` (includes/layouts/game.njk). Eleventy looks for layouts
  // in the site's own _includes, so the alias points from there to the core file.
  eleventyConfig.addLayoutAlias("game", relative(join(process.cwd(), includes), join(INCLUDES, "layouts/game.njk")));

  // ---------- Pages of a game: no front matter needed ----------
  // Every page that game.json can list (src/rules.njk, strategy.njk, quickstart.njk, scoresheet.njk,
  // play.njk) is made once per language, with layout "game". Address, title and description come
  // from its route (lib/routes.js: gameRoutes). Content pages (rules, strategy, quick start) also get
  // the header (head-hero.njk); every page gets the share box at the end of <main> and the footer from
  // the layout. A page's front matter only sets what is special (scripts, styles, its own
  // eleventyComputed …) and wins over these defaults.
  if (site.game && languages) {
    const routes = gameRoutes(site.game, languages);
    const pageOf = (data) => {
      const input = data.page?.inputPath;
      if (!input || basename(dirname(input)) !== basename(srcDir)) return undefined;
      const file = basename(input).replace(/^hostelgames-content-/, "");
      return Object.keys(PAGES).find((page) => PAGES[page] === file);
    };
    const routeOf = (data) => {
      const page = pageOf(data);
      return page && routes.find((route) => route.page === page && route.lang.code === data.lang?.code);
    };
    eleventyConfig.addGlobalData("pagination", { data: "languages", size: 1, alias: "lang" });
    eleventyConfig.addGlobalData("layout", "game");
    eleventyConfig.addGlobalData("permalink", () => (data) => {
      const route = routeOf(data);
      if (!route) throw new Error(`${data.page.inputPath}: not a page of game.json (${Object.values(PAGES).join(", ")}) – set a permalink`);
      return route.path;
    });
    eleventyConfig.addGlobalData("eleventyComputed", {
      subpath: (data) => routeOf(data)?.subpath,
      hero: (data) => Boolean(routeOf(data)?.hero),
      // Which header the layout shows (lib/routes.js HEADS, includes/head-<kind>.njk)
      head: (data) => routeOf(data)?.head,
      // Share box and "Weiter"-Kästen: on every page of the game (rules, strategy, quick start, score sheet, play)
      share: (data) => Boolean(routeOf(data)),
      pageTitle: (data) => routeOf(data)?.title,
      pageDescription: (data) => routeOf(data)?.description,
    });
  }

  // ---------- Pages built from data (lib/content.js) ----------
  // Rules, strategy and quick start with their content in game.json: the core page pages/content.njk,
  // once per language like every page. The game's page file (if any) only holds its special parts
  // (macros, { "figure": "<name>" }), so it is not a page itself.
  if (site.game && languages) {
    eleventyConfig.addNunjucksGlobal("sectionsOf", sectionsOf);
    eleventyConfig.addNunjucksGlobal("quickOf", quickOf);
    const contentPage = readFileSync(join(CORE, "pages/content.njk"), "utf8");
    for (const page of ["rules", "strategy", "quickstart"].filter((p) => site.game.pages.includes(p) && fromData(site.game, p))) {
      const file = PAGES[page];
      const special = existsSync(join(srcDir, file));
      if (special) eleventyConfig.ignores.add(`./${join(srcDir, file)}`);
      eleventyConfig.addTemplate(`hostelgames-content-${file}`, contentPage, { contentPage: page, specialFile: special ? file : "content-none.njk" });
    }
  }

  // ---------- 404 page of a game ----------
  if (site.game) {
    eleventyConfig.addTemplate("404.njk", readFileSync(join(CORE, "pages/404.njk"), "utf8"), {
      permalink: "/404.html",
      ...NOT_A_PAGE,
      layout: notFoundLayout,
      notFound: true,
      eleventyComputed: {
        head: () => "notfound",
        lang: (data) => data.languages[0],
        pageTitle: (data) => `${data.languages[0].t.nfT} · ${data.site.game.name}`,
        pageDescription: (data) => data.languages[0].t.nfH,
      },
    });
  }

  // ---------- After the build ----------
  // core.css, fonts.css, sitemap.xml / robots.txt, manifest.webmanifest and the service worker
  // (lib/output.js). directories.output also follows --output on the command line.
  eleventyConfig.on("eleventy.after", ({ directories }) => {
    finishBuild(directories.output, site, languages ?? sitemap?.languages, { dirs, sitemap, sw: serviceWorker, cacheName: options.cacheName });
  });
}

export { CORE, INCLUDES };
