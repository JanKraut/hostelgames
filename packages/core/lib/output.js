// What a built site contains besides its pages, independent of the static site generator:
// the generator (Astro, astro/assets.js) only has to copy copiedFiles() and, once all pages are
// written, call finishBuild() on the output folder of the site.
//
//   siteFiles     which optional files a site has (favicon.ico, icons, og:image, quiz.js)
//   copiedFiles   files published as they are: core assets (core.js, share.js, quiz …), fonts,
//                 the QR library, the site's own assets/ and optional root files
//                 (favicon.ico, .htaccess on the own domain; for games manifest.webmanifest)
//   writtenFiles  text files made from data: core.css (with @font-face rules), sitemap.xml and robots.txt
//                 (lib/sitemap.js), manifest.webmanifest of a game (lib/manifest.js)
//   finishBuild   writes writtenFiles into the output folder, then the service worker (template assets/service-worker-template.js)
//                 with the list and a hash of all files – so it has to run last
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import fonts from "../data/fonts.js";
import { fontFiles, fontsCss } from "./fonts-css.js";
import { buildManifest } from "./manifest.js";
import { DEFAULT_LANGUAGE } from "./languages.js";
import { sitemapFiles } from "./sitemap.js";

const require = createRequire(import.meta.url);
export const CORE = fileURLToPath(new URL("..", import.meta.url));
export const CORE_ASSETS = join(CORE, "assets");
const CSS_DIR = join(CORE_ASSETS, "css");

// Files of assets/ that are published as they are (to assets/core/<name>); service-worker-template.js is a template (→ sw.js).
// sheet.css only for games with a score sheet (and the hub, whose Yahtzee score sheet uses it), play.js / play.css only for games with a game against bots.
const PUBLISHED = ["core.js", "browser.js", "dice.js", "share.js", "quiz.js", "quiz-list.js", "quiz-types.js", "scoresheet.js", "scoresheet-rounds.js", "scoresheet-dice.js", "css/sheet.css", "play.js", "css/play.css"];
const ONLY_WITH = { "css/sheet.css": "scoresheet", "css/play.css": "play", "play.js": "play" };

/** Folders of a site: its own folder (srcDir: root files like favicon.ico) and its assets/
 *  (default: the current folder is the site's folder). */
export function siteDirs({ srcDir = ".", assets = join(srcDir, "assets") } = {}) {
  return { srcDir, assets };
}

/** Optional files of a site, for the head of its pages: favicon.ico in its folder, assets/apple-touch-icon.png,
 *  a web manifest (every game, or the site's own manifest.webmanifest), assets/og-image.png and the game's
 *  own assets/quiz.js (generated quiz questions, components/Quiz.astro). */
export function siteFilesOf(site, dirs = siteDirs()) {
  const { srcDir, assets } = dirs;
  return {
    faviconIco: existsSync(join(srcDir, "favicon.ico")),
    appleTouchIcon: existsSync(join(assets, "apple-touch-icon.png")),
    manifest: Boolean(site.game) || hasOwnManifest(dirs),
    ogImage: existsSync(join(assets, "og-image.png")) ? "assets/og-image.png" : null,
    quiz: existsSync(join(assets, "quiz.js")),
  };
}

/** core.css: @font-face rules (lib/fonts-css.js) followed by all assets/css/NN-*.css files in name order. */
export function coreCss() {
  const parts = readdirSync(CSS_DIR)
    .filter((file) => /^\d\d-.+\.css$/.test(file))
    .sort()
    .map((file) => readFileSync(join(CSS_DIR, file), "utf8"));
  return [fontsCss(fonts), ...parts].join("\n");
}

/** Whether a game brings its own manifest.webmanifest (otherwise the core writes one). */
export const hasOwnManifest = ({ srcDir }) => existsSync(join(srcDir, "manifest.webmanifest"));

/** Files published as they are: [absolute or relative source, target in the output]. A source may be a folder. */
export function copiedFiles(site, dirs = siteDirs()) {
  const { srcDir, assets } = dirs;
  const pages = site.game?.pages ?? [];
  const files = PUBLISHED.filter((file) => !ONLY_WITH[file] || pages.includes(ONLY_WITH[file]) || (!site.game && file === "css/sheet.css")).map((file) => [join(CORE_ASSETS, file), `assets/core/${file.split("/").pop()}`]);
  // QR code library (MIT) for the share box
  files.push([require.resolve("qrcode-generator"), "assets/core/qrcode.js"]);
  for (const [file, source] of fontFiles(fonts)) files.push([source, `assets/core/fonts/${file}`]);
  if (existsSync(assets)) files.push([assets, "assets"]);
  // Classic favicon at the site root (16, 32, 48 px), which search engines look for.
  if (existsSync(join(srcDir, "favicon.ico"))) files.push([join(srcDir, "favicon.ico"), "favicon.ico"]);
  // A game's own web manifest.
  if (site.game && hasOwnManifest(dirs)) files.push([join(srcDir, "manifest.webmanifest"), "manifest.webmanifest"]);
  // Apache config only on the site's own domain: a game's domain or hostelgames.com
  // (never for a game below hostelgames.com/<slug>/, never on GitHub Pages).
  if (site.ownDomain && existsSync(join(srcDir, ".htaccess"))) files.push([join(srcDir, ".htaccess"), ".htaccess"]);
  return files;
}

/** Text files made from data: { target: text }. `sitemap`: options of sitemapFiles (the hub's games and pages). */
export function writtenFiles(site, languages, { dirs = siteDirs(), sitemap } = {}) {
  const files = {
    "assets/core/core.css": coreCss(),
  };
  if (languages) Object.assign(files, sitemapFiles(site, languages, sitemap));
  if (site.game && !hasOwnManifest(dirs)) {
    const texts = languages?.find((lang) => lang.code === DEFAULT_LANGUAGE)?.t;
    files["manifest.webmanifest"] = JSON.stringify(buildManifest(site.game, dirs.assets, texts), null, 2) + "\n";
  }
  return files;
}

/** Hash over the contents of every file in the given folders (asset version ?v=…). */
export function hashFiles(dirs) {
  const hash = createHash("sha256");
  for (const dir of dirs.filter((d) => existsSync(d))) {
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).sort((a, b) => join(a.parentPath, a.name).localeCompare(join(b.parentPath, b.name)))) {
      const file = join(entry.parentPath, entry.name);
      hash.update(relative(dir, file)).update(readFileSync(file));
    }
  }
  return hash.digest("hex");
}

/** Asset version of a site: changes with every change of a core or site asset. */
export const assetVersion = (dirs = siteDirs()) => hashFiles([CORE_ASSETS, dirs.assets]).slice(0, 10);

/** Service worker with the list of all files and a hash over their contents,
 *  so every deploy with changes gets a fresh cache. */
export function serviceWorker(output, cacheName) {
  const files = readdirSync(output, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "sw.js" && entry.name !== ".htaccess")
    .map((entry) => relative(output, join(entry.parentPath, entry.name)).split("\\").join("/"))
    .sort();
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update(readFileSync(join(output, file)));
  // Pages are cached under their folder URL ("de/"), not ".../index.html".
  const urls = files.map((file) => file.replace(/(^|\/)index\.html$/, "$1") || "./");
  return readFileSync(join(CORE_ASSETS, "service-worker-template.js"), "utf8")
    .replace("__NAME__", cacheName)
    .replace("__VERSION__", hash.digest("hex").slice(0, 12))
    .replace("__FILES__", JSON.stringify(urls, null, 2));
}

/** After all pages are written: the written files, then the service worker (unless sw is false). */
export function finishBuild(output, site, languages, { dirs, sitemap, sw = true, cacheName = site.game?.slug ?? "hostelgames" } = {}) {
  for (const [file, text] of Object.entries(writtenFiles(site, languages, { dirs, sitemap }))) {
    mkdirSync(dirname(join(output, file)), { recursive: true });
    writeFileSync(join(output, file), text);
  }
  if (sw) writeFileSync(join(output, "sw.js"), serviceWorker(output, cacheName));
}
