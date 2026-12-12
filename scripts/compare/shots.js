// Screenshots for the comparison (scripts/compare/index.js): the same pages of both builds,
// desktop and phone, full page. Differing pairs are saved to .compare/shots/ (…-base.png, …-head.png).
// The visible text of each page (title and what the browser shows, innerText) is compared too:
// differing texts go to .compare/shots/…-base.txt, …-head.txt.
//
// Key pages: start page of the hub and of each game (English at the root, German under de/).
// With --shots=all: every HTML page except 404.html.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium, devices } from "@playwright/test";

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain" };
// Path prefix of the build (scripts/build-all.js): /hostelgames/ like GitHub Pages, unless set.
let PREFIX = process.env.SITE_PATH_PREFIX ?? "/hostelgames/";
if (!PREFIX.startsWith("/")) PREFIX = `/${PREFIX}`;
if (!PREFIX.endsWith("/")) PREFIX += "/";
const VIEWS = { desktop: devices["Desktop Chrome"], mobile: devices["Pixel 7"] };

/** Static server for one build folder, like scripts/serve.js. Resolves with its origin. */
function serve(root) {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    let file = join(root, normalize(decodeURIComponent(pathname.slice(PREFIX.length))));
    if (!pathname.startsWith(PREFIX) || !file.startsWith(root)) return res.writeHead(404).end();
    try {
      if ((await stat(file)).isDirectory()) file = join(file, "index.html");
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, () => resolve({ server, origin: `http://localhost:${server.address().port}${PREFIX}` })));
}

/** Pages to compare: folder addresses ("", "de/", "jule/de/" …). */
function pagesOf(files, all) {
  const pages = files.filter((file) => file.endsWith("index.html")).map((file) => file.slice(0, -"index.html".length));
  if (all) return pages;
  // Hub and each game (folder with its own sw.js): the start page and its German version.
  const roots = new Set(["", ...files.filter((file) => file.endsWith("/sw.js")).map((file) => file.slice(0, -"sw.js".length))]);
  return pages.filter((page) => {
    if (roots.has(page)) return true;
    return page.endsWith("de/") && roots.has(page.slice(0, -3));
  });
}

/** Same random numbers on every load (random game, dice), so both builds show the same. */
const STEADY = () => {
  let seed = 42;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

async function shoot(context, url) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" });
  const text = await page.evaluate(() => `${document.title}\n${document.body.innerText}`);
  await page.close();
  return { png, text };
}

export async function screenshots({ baseSite, headSite, out, all, files }) {
  rmSync(out, { recursive: true, force: true });
  const pages = pagesOf(files, all);
  const [base, head] = await Promise.all([serve(baseSite), serve(headSite)]);
  const browser = await chromium.launch();
  const differing = [];
  const texts = [];
  try {
    for (const [view, device] of Object.entries(VIEWS)) {
      const context = await browser.newContext({ ...device, serviceWorkers: "block", reducedMotion: "reduce" });
      await context.addInitScript(STEADY);
      for (const page of pages) {
        const [a, b] = [await shoot(context, base.origin + page), await shoot(context, head.origin + page)];
        const name = `${(page || "hub/").replace(/\/$/, "").split("/").join("-") || "hub"}-${view}`;
        if (a.text !== b.text) {
          mkdirSync(out, { recursive: true });
          writeFileSync(join(out, `${name}-base.txt`), a.text);
          writeFileSync(join(out, `${name}-head.txt`), b.text);
          texts.push(`${page || "/"} (${view})`);
        }
        if (a.png.equals(b.png)) continue;
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, `${name}-base.png`), a.png);
        writeFileSync(join(out, `${name}-head.png`), b.png);
        differing.push(`${page || "/"} (${view})`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    base.server.close();
    head.server.close();
  }
  return { pages: pages.length * Object.keys(VIEWS).length, differing, texts };
}
