// Eleventy plugin of @hostelgames/core. Every site in this repo (each game, the hub)
// adds it first in its eleventy.config.js:
//
//   import hostelgames from "@hostelgames/core/eleventy";
//   eleventyConfig.addPlugin(hostelgames, { site, languages });
//
// Games don't call it themselves: their eleventy.config.js re-exports config/eleventy.js.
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
//   - the shared includes in includes/ (header with menu, language menu, flags, footer,
//     tracking, playing cards, share box, language redirect, layouts/game.njk);
//     a site's own _includes win if a file has the same name
//   - for games: sitemap.xml and robots.txt (lib/sitemap.js: only live games on their own domain)
//   - for games: the 404 page (pages/404.njk, texts nf… from the game's i18n), with the layout
//     given as notFoundLayout (default "game")
//   - the service worker (assets/sw.js) with the list and a hash of all built files,
//     unless serviceWorker: false
//   - the dev server port from PORT (default 8080)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { HtmlBasePlugin } from "@11ty/eleventy";
import fonts from "./data/fonts.js";
import legal from "./data/legal.js";
import tracking from "./data/tracking.js";
import { createNav } from "./lib/nav.js";
import { fontFiles, fontsCss } from "./lib/fonts-css.js";
import { buildManifest } from "./lib/manifest.js";
import { PAGES } from "./lib/games.js";
import { DEFAULT_LANGUAGE } from "./lib/languages.js";
import { SUBPATHS, sitemapFiles } from "./lib/sitemap.js";
import { nextStepItems } from "./lib/next.js";

const CORE = dirname(fileURLToPath(import.meta.url));
// Pages with header, share box and sections; the tools (scoresheet, play) have their own frame.
const CONTENT_PAGES = ["rules", "strategy", "quickstart"];
// Title and description of each page: seo.<key>T and seo.<key>D in the game's i18n.
export const PAGE_SEO = { rules: "rules", strategy: "strategy", quickstart: "quick", scoresheet: "sheet", play: "play" };
// Data of the core's own templates (sitemap, manifest, 404): one page (size larger than the
// number of languages), no layout of a page.
const NOT_A_PAGE = { pagination: { size: 1000 }, layout: false, eleventyExcludeFromCollections: true };
const CORE_ASSETS = join(CORE, "assets");
const INCLUDES = join(CORE, "includes");
const require = createRequire(import.meta.url);
// Files of assets/ that are published as they are (to assets/core/<name>); sw.js is a template.
const PUBLISHED = ["core.js", "share.js", "quiz.js", "quiz-list.js", "quiz-types.js", "scoresheet.js", "scoresheet-rounds.js", "css/sheet.css", "play.js", "css/play.css"];
// core.css is put together from assets/css/NN-*.css (in name order) after each build.
const CSS_DIR = join(CORE_ASSETS, "css");

/** core.css: all assets/css/NN-*.css files in name order, one blank line between them. */
export function coreCss() {
  return readdirSync(CSS_DIR)
    .filter((file) => /^\d\d-.+\.css$/.test(file))
    .sort()
    .map((file) => readFileSync(join(CSS_DIR, file), "utf8"))
    .join("\n");
}

/** Hash over the contents of every file in the given folders. */
function hashFiles(dirs) {
  const hash = createHash("sha256");
  for (const dir of dirs.filter((d) => existsSync(d))) {
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).sort((a, b) => join(a.parentPath, a.name).localeCompare(join(b.parentPath, b.name)))) {
      const file = join(entry.parentPath, entry.name);
      hash.update(relative(dir, file)).update(readFileSync(file));
    }
  }
  return hash.digest("hex");
}

export default function hostelgamesCore(eleventyConfig, options = {}) {
  const { site, languages, assets = "src/assets", includes = "src/_includes", serviceWorker = true, notFoundLayout = "game" } = options;
  if (!site) throw new Error("@hostelgames/core: pass { site } (from @hostelgames/core/site)");
  const cacheName = options.cacheName ?? site.game?.slug ?? "hostelgames";

  // npm start: PORT=8081 npm start – one dev server per worktree.
  eleventyConfig.setServerOptions({ port: Number(process.env.PORT ?? 8080) });
  eleventyConfig.addPlugin(HtmlBasePlugin);

  const srcDir = dirname(assets);
  const customManifest = existsSync(join(srcDir, "manifest.webmanifest"));
  const siteFiles = {
    faviconIco: existsSync(join(srcDir, "favicon.ico")),
    appleTouchIcon: existsSync(join(assets, "apple-touch-icon.png")),
    manifest: Boolean(site.game) || customManifest,
    ogImage: existsSync(join(assets, "og-image.png")) ? "assets/og-image.png" : null,
    siteScript: existsSync(join(assets, "site.js")),
    // The practice quiz shows (includes/quiz.njk) as soon as the game has its rules in assets/quiz.js.
    quiz: existsSync(join(assets, "quiz.js")),
  };

  // ---------- Assets ----------
  for (const file of PUBLISHED) {
    if (file === "css/sheet.css" && !site.game?.pages?.includes("scoresheet")) continue;
    if ((file === "css/play.css" || file === "play.js") && !site.game?.pages?.includes("play")) continue;
    eleventyConfig.addPassthroughCopy({ [relative(process.cwd(), join(CORE_ASSETS, file))]: `assets/core/${basename(file)}` });
  }
  // QR code library (MIT) for the share box → /assets/core/qrcode.js
  eleventyConfig.addPassthroughCopy({ [relative(process.cwd(), require.resolve("qrcode-generator/qrcode.js"))]: "assets/core/qrcode.js" });
  for (const [file, source] of fontFiles(fonts)) {
    eleventyConfig.addPassthroughCopy({ [relative(process.cwd(), source)]: `assets/core/fonts/${file}` });
  }
  if (site.game) {
    // Optional files a game may provide at its site root: classic favicon, web manifest override, and
    // Apache config (.htaccess, only for the game's own domain, never below hostelgames.com/<slug>/).
    if (siteFiles.faviconIco) eleventyConfig.addPassthroughCopy({ [join(srcDir, "favicon.ico")]: "favicon.ico" });
    if (customManifest) eleventyConfig.addPassthroughCopy({ [join(srcDir, "manifest.webmanifest")]: "manifest.webmanifest" });
    if (site.ownDomain && existsSync(join(srcDir, ".htaccess"))) eleventyConfig.addPassthroughCopy({ [join(srcDir, ".htaccess")]: ".htaccess" });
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
  eleventyConfig.addGlobalData("assetVersion", hashFiles([CORE_ASSETS, assets]).slice(0, 10));
  eleventyConfig.addGlobalData("siteFiles", siteFiles);
  // "Weiter"-Kästen at the end of every game page (lib/next.js, used by the layout)
  eleventyConfig.addNunjucksGlobal("nextStepItems", nextStepItems);

  // ---------- Shared includes ----------
  // Nunjucks looks in the site's own _includes first, then in core/includes.
  eleventyConfig.on("eleventy.engine.njk", ({ environment }) => {
    for (const loader of environment.loaders) {
      if (Array.isArray(loader.searchPaths) && !loader.searchPaths.includes(INCLUDES)) loader.searchPaths.push(INCLUDES);
    }
  });

  // Page frame for games: `layout: game` (includes/layouts/game.njk). Eleventy looks for layouts
  // in the site's own _includes, so the alias points from there to the core file.
  eleventyConfig.addLayoutAlias("game", relative(join(process.cwd(), includes), join(INCLUDES, "layouts/game.njk")));

  // ---------- Pages of a game: no front matter needed ----------
  // Every page that game.json can list (src/index.njk, strategy.njk, quickstart.njk, scoresheet.njk,
  // play.njk) is made once per language, with layout "game", its address (lib/sitemap.js SUBPATHS)
  // and title / description from seo.<key>T / <key>D (PAGE_SEO). Content pages (rules, strategy,
  // quick start) also get the header (hero.njk), the share box at the end of <main> and the footer
  // from the layout. A page's front matter only sets what is special (scripts, styles, its own
  // eleventyComputed …) and wins over these defaults.
  if (site.game && languages) {
    const pageOf = (data) => {
      const input = data.page?.inputPath;
      if (!input || basename(dirname(input)) !== basename(srcDir)) return undefined;
      return Object.keys(PAGES).find((page) => PAGES[page] === basename(input));
    };
    const content = (data) => CONTENT_PAGES.includes(pageOf(data));
    const seo = (data, end) => {
      const page = pageOf(data);
      return page ? data.lang?.t.seo?.[`${PAGE_SEO[page]}${end}`] : undefined;
    };
    eleventyConfig.addGlobalData("pagination", { data: "languages", size: 1, alias: "lang" });
    eleventyConfig.addGlobalData("layout", "game");
    eleventyConfig.addGlobalData("permalink", () => (data) => {
      const page = pageOf(data);
      if (!page) throw new Error(`${data.page.inputPath}: not a page of game.json (${Object.values(PAGES).join(", ")}) – set a permalink`);
      return `${data.lang.path}${SUBPATHS[page]}`;
    });
    eleventyConfig.addGlobalData("eleventyComputed", {
      subpath: (data) => (pageOf(data) ? SUBPATHS[pageOf(data)] : undefined),
      hero: content,
      // Share box and "Weiter"-Kästen: on every page of the game (rules, strategy, quick start, score sheet, play)
      share: (data) => Boolean(pageOf(data)),
      pageTitle: (data) => seo(data, "T"),
      pageDescription: (data) => seo(data, "D"),
    });
  }

  // ---------- sitemap.xml and robots.txt of a game ----------
  if (site.game && languages) {
    for (const [file, text] of Object.entries(sitemapFiles(site, languages))) {
      eleventyConfig.addTemplate(`hostelgames-${file}.11ty.js`, () => text, { permalink: `/${file}`, ...NOT_A_PAGE });
    }
  }

  // ---------- manifest.webmanifest of a game (unless the game provides its own) ----------
  if (site.game && !customManifest) {
    const manifestJson = JSON.stringify(buildManifest(site.game, assets, languages?.find((lang) => lang.code === DEFAULT_LANGUAGE)?.t), null, 2) + "\n";
    eleventyConfig.addTemplate("hostelgames-manifest.11ty.js", () => manifestJson, {
      permalink: "/manifest.webmanifest",
      ...NOT_A_PAGE,
    });
  }

  // ---------- 404 page of a game ----------
  if (site.game) {
    eleventyConfig.addTemplate("404.njk", readFileSync(join(CORE, "pages/404.njk"), "utf8"), {
      permalink: "/404.html",
      ...NOT_A_PAGE,
      layout: notFoundLayout,
      notFound: true,
      eleventyComputed: {
        lang: (data) => data.languages[0],
        pageTitle: (data) => `${data.languages[0].t.nfT} · ${data.site.game.name}`,
        pageDescription: (data) => data.languages[0].t.nfH,
      },
    });
  }

  // ---------- After the build ----------
  eleventyConfig.on("eleventy.after", ({ directories }) => {
    // directories.output also follows --output on the command line (the old `dir` does not).
    const output = directories.output;
    // fonts.css, from the @font-face rules of @fontsource
    mkdirSync(join(output, "assets/core"), { recursive: true });
    writeFileSync(join(output, "assets/core/fonts.css"), fontsCss(fonts));
    writeFileSync(join(output, "assets/core/core.css"), coreCss());

    if (!serviceWorker) return;
    // Service worker with the list of all files and a hash over their contents,
    // so every deploy with changes gets a fresh cache.
    const files = readdirSync(output, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== "sw.js" && entry.name !== ".htaccess")
      .map((entry) => relative(output, join(entry.parentPath, entry.name)).split("\\").join("/"))
      .sort();
    const hash = createHash("sha256");
    for (const file of files) hash.update(file).update(readFileSync(join(output, file)));
    // Pages are cached under their folder URL ("de/"), not ".../index.html".
    const urls = files.map((file) => file.replace(/(^|\/)index\.html$/, "$1") || "./");
    const sw = readFileSync(join(CORE_ASSETS, "sw.js"), "utf8")
      .replace("__NAME__", cacheName)
      .replace("__VERSION__", hash.digest("hex").slice(0, 12))
      .replace("__FILES__", JSON.stringify(urls, null, 2));
    writeFileSync(join(output, "sw.js"), sw);
  });
}

export { CORE, INCLUDES };
