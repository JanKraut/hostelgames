// Browser tests of hostelgames.com, for every page of the hub in every language: the list of pages
// comes from the hub's data (hub/lib/data.js), so a new page is tested without a new test.
// Run: npm run build -- hub && npm test -- hub
import { test, expect, open } from "@hostelgames/core/testing";
import { hubData } from "../lib/data.js";
import site from "../lib/site.js";

const data = hubData(site);
const { languages, routes } = data;
const de = languages.find((l) => l.code === "de") ?? languages[0];

/** Every page of the hub: the start page, each own page, each article of the Guide and each commercial game, in every language. */
const pages = [...routes.start, ...Object.values(routes.page).flat(), ...data.guide.routes, ...data.commercial.routes, ...data.combos.routes].map((route) => ({
  ...route,
  name: route.combo ? `combo/${route.combo.key}` : route.article ? `guide/${route.article.id}` : route.commercial ? `commercial/${route.commercial.id}` : route.key ?? "start",
}));
/** The same page in another language (articles: the same article). */
const sameIn = (route, code) => pages.find((p) => p.name === route.name && p.lang.code === code);
/** Folders of the games next to the hub (links to games are checked against these, games are built on their own). */
const gameFolders = data.games.map((game) => `${site.pathPrefix}${game.path}/`);

// Template leftovers or texts that are missing.
const LEFTOVERS = /undefined|\[object|\{\{|\{%|TODO/;

/** Opens a route of the hub (relative to baseURL) with its language saved. */
const openRoute = (page, route) => open(page, route.lang, route.subpath);

test.describe("every page in every language", () => {
  for (const route of pages) {
    test(`${route.lang.code} ${route.name}: head, menus, texts and #links`, async ({ page }) => {
      await openRoute(page, route);
      await expect(page).toHaveTitle(route.title);
      await expect(page.locator("meta[name=description]")).toHaveAttribute("content", route.description);
      await expect(page.locator("html")).toHaveAttribute("lang", route.lang.htmlLang);
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", route.lang.url + route.subpath);
      // One hreflang link per language plus x-default, each to the same page in that language.
      await expect(page.locator("link[rel=alternate][hreflang]")).toHaveCount(languages.length + 1);
      for (const l of languages) {
        const same = sameIn(route, l.code);
        await expect(page.locator(`link[rel=alternate][hreflang="${l.htmlLang}"]`)).toHaveAttribute("href", l.url + same.subpath);
      }
      await expect(page.locator("meta[name=robots][content=noindex]")).toHaveCount(site.indexable ? 0 : 1);
      // Language menu: the current language marked, every entry the same page in its language.
      await expect(page.locator(".langmenu a[aria-current=page]").first()).toHaveAttribute("data-lang", route.lang.code);
      for (const l of languages) {
        const same = sameIn(route, l.code);
        await expect(page.locator(`.langmenu a[data-lang="${l.code}"]`).first()).toHaveAttribute("href", `${site.pathPrefix}${same.path.slice(1)}`);
      }
      // Exactly one heading of the page, the QR button at the top, the footer.
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator(".qrbtn")).toBeVisible();
      await expect(page.locator("footer.hubfoot")).toHaveCount(1);

      expect(await page.locator("body").innerText()).not.toMatch(LEFTOVERS);

      // Every #link (section bar and texts) leads to an element on the page; the section bar to sections.
      const anchors = await page.locator('a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href").slice(1)));
      for (const id of new Set(anchors)) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
      for (const href of await page.locator('.secnav a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
        await expect(page.locator(`section${href}, div${href}`), href).toHaveCount(1);
      }
    });
  }
});

test("search: finds pages of the hub, with the other domains out of reach", async ({ page }) => {
  await page.route(/^https:/, (route) => route.abort());
  await open(page, de);
  await page.locator(".searchbtn").click();
  const popup = page.locator(".searchpop");
  const results = popup.locator("li a");
  await popup.locator("input").fill("Bonus Kniffel");
  await expect(results.first()).toHaveAttribute("href", `${site.pathPrefix}de/guide/kniffel-wann-gibt-es-den-bonus/`);
  // A word that no page has.
  await popup.locator("input").fill("xyzzy");
  await expect(popup.locator(".searchnone")).toBeVisible();
  // Menus and lists of games are not searched: "Alle Spiele A–Z" names every game.
  await popup.locator("input").fill("Shithead");
  await expect(results.first()).toBeVisible();
  for (const href of await results.evaluateAll((links) => links.map((a) => a.getAttribute("href")))) expect(href).not.toContain("/alle-spiele/");
});

test("small phones: every button of the top row is on the screen", async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, de);
    for (const button of [".searchbtn", ".qrbtn", ".sitehead .langmenu summary", ".hm-btn"]) {
      const box = await page.locator(button).boundingBox();
      expect(box.x, `${button} at ${width}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${button} at ${width}`).toBeLessThanOrEqual(width);
    }
  }
});

test("structured data: valid JSON, the FAQ as on the page, lists of the games they show", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the same data on the phone");
  test.setTimeout(120_000);
  for (const route of pages) {
    await openRoute(page, route);
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
    const types = blocks.map((b) => b["@type"]);
    if (!route.key) expect(types, "start page").toContain("WebSite");
    const faq = blocks.find((b) => b["@type"] === "FAQPage");
    const shown = await page.locator(".faq details").count();
    expect(faq?.mainEntity.length ?? 0, `${route.lang.code} ${route.name}: FAQ`).toBe(shown);
    for (const b of blocks.filter((b) => b["@type"] === "ItemList")) {
      expect(b.numberOfItems, `${route.lang.code} ${route.name}`).toBe(b.itemListElement.length);
      for (const item of b.itemListElement) expect(item.url).toMatch(/^https:\/\//);
    }
  }
});

test("every link inside the site has a target", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop", "the same links on the phone");
  test.setTimeout(120_000);
  const hub = new Set();
  const games = new Set();
  for (const route of pages) {
    await openRoute(page, route);
    const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    for (const href of hrefs) {
      if (!href.startsWith("/")) continue;
      const path = href.split(/[?#]/)[0];
      if (gameFolders.some((folder) => path.startsWith(folder))) games.add(path);
      else hub.add(path);
    }
  }
  for (const path of hub) expect((await request.get(path)).status(), path).toBe(200);
  // Links to games: a page the game has (start page in a language of the game, or one of its pages).
  for (const path of games) {
    const game = data.games.find((g) => path.startsWith(`${site.pathPrefix}${g.path}/`));
    const rest = path.slice(`${site.pathPrefix}${game.path}/`.length).split("/").filter(Boolean);
    const [first, second] = rest;
    const code = game.languages.includes(first) ? first : null;
    const sub = code ? second : first;
    expect(!sub || ["strategy", "quickstart", "scoresheet", "play"].includes(sub), `${path}: page of ${game.slug}`).toBe(true);
    if (sub) expect(game.pages, `${path}: ${game.slug} has the page ${sub}`).toContain(sub);
  }
});

test.describe("narrow phones", () => {
  for (const lang of languages) {
    test(`${lang.code}: nothing is wider than the screen (320 and 390 px)`, async ({ page }, info) => {
      test.skip(info.project.name !== "mobile", "phones only");
      test.setTimeout(120_000);
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 700 });
        for (const route of pages.filter((p) => p.lang.code === lang.code)) {
          await openRoute(page, route);
          await page.locator("main details").evaluateAll((all) => all.forEach((d) => (d.open = true)));
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(overflow, `${lang.code} ${route.name} at ${width}px`).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});

test.describe("self-contained", () => {
  for (const lang of languages) {
    test(`${lang.code}: start page loads nothing from other servers and every file exists`, async ({ page, baseURL }) => {
      const origin = new URL(baseURL).origin;
      const foreign = [];
      const broken = [];
      page.on("request", (r) => {
        if (!r.url().startsWith(origin)) foreign.push(r.url());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) broken.push(`${r.status()} ${r.url()}`);
      });
      await open(page, lang);
      await page.evaluate(() => document.fonts.ready);
      expect(foreign, "requests to other servers").toEqual([]);
      expect(broken, "missing files").toEqual([]);
    });
  }
});

test.describe("menu", () => {
  test("wide screens: the menu entries open one at a time", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "the burger menu on phones");
    await open(page, de);
    const entries = page.locator(".hubnav > details.hn");
    expect(await entries.count()).toBeGreaterThanOrEqual(5);
    await entries.nth(0).locator("summary").click();
    await expect(entries.nth(0).locator(".hn-panel")).toBeVisible();
    await entries.nth(1).locator("summary").click();
    await expect(entries.nth(1).locator(".hn-panel")).toBeVisible();
    await expect(entries.nth(0).locator(".hn-panel")).toBeHidden();
  });

  test("phones: the burger opens the menu with its sections", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "wide screens have the menu bar");
    await open(page, de);
    await expect(page.locator(".hm-panel")).toBeHidden();
    await page.locator(".hm-btn").click();
    await expect(page.locator(".hm-panel")).toBeVisible();
    expect(await page.locator(".hm-sec").count()).toBeGreaterThanOrEqual(5);
  });

  test("random game: every entry is a game of the site", async ({ page }) => {
    await open(page, de);
    for (const list of await page.locator(".js-random").evaluateAll((all) => all.map((a) => JSON.parse(a.dataset.games)))) {
      expect(list.length).toBe(data.games.length);
      for (const url of list) expect(gameFolders.some((folder) => url.startsWith(folder)) || /^https:\/\//.test(url), url).toBe(true);
    }
  });
});

test.describe("all games A–Z", () => {
  test("a category and a tag narrow the list, the choice stays in the address", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "same script on the phone");
    const allGames = routes.page.allGames.find((r) => r.lang.code === de.code);
    await openRoute(page, allGames);
    const all = await page.locator("#games .games > li").count();
    await page.locator('.fbtn[data-cat="dice"]').click();
    await expect(page).toHaveURL(/[?&]c=dice/);
    const tags = await page.locator("#games .games > li:visible").evaluateAll((items) => items.map((li) => li.dataset.tags));
    expect(tags.length).toBeLessThan(all);
    for (const t of tags) expect(t.split(" ")).toContain("dice");
  });

  test("sorting by playing time shows one list without letters, in rank order; A–Z brings the letters back", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "same script on the phone");
    const allGames = routes.page.allGames.find((r) => r.lang.code === de.code);
    await openRoute(page, allGames);
    const all = await page.locator("#games .games > li").count();
    const sortBy = async (key) => {
      await page.locator('[aria-controls="fpanel-sort"]').click();
      await page.locator(`label:has(> [data-sort="${key}"])`).click();
      await expect(page.locator("#fpanel-sort")).toBeHidden();
    };
    await sortBy("short");
    await expect(page).toHaveURL(/[?&]s=short/);
    await expect(page.locator(".az-letter:visible")).toHaveCount(0);
    const ranks = await page.locator(".az-sorted > li").evaluateAll((items) => items.map((li) => Number(li.dataset.short)));
    expect(ranks.length).toBe(all);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    await sortBy("az");
    await expect(page.locator(".az-sorted > li")).toHaveCount(0);
    await expect(page).not.toHaveURL(/[?&]s=/);
  });

  test("a filter page starts with its filter chosen; removing the chip shows every game, search narrows it", async ({ page }) => {
    const quick = routes.page.quick.find((r) => r.lang.code === de.code);
    await openRoute(page, quick);
    const all = await page.locator("#games .games > li").count();
    const before = await page.locator("#games .games > li:visible").count();
    expect(before).toBeLessThan(all);
    await expect(page.locator(".fbadge")).toHaveText("1");
    await page.locator('[data-chip="quick"]').click();
    await expect(page.locator("#games .games > li:visible")).toHaveCount(all);
    await expect(page).toHaveURL(/[?&]f=(&|$)/);
    await page.locator(".fsearch-input").fill("kniffel");
    await expect(page.locator("#games .games > li:visible")).toHaveCount(1);
    await expect(page.locator('button[data-cat="dice"] small')).toHaveText("1");
    await page.locator(".fsearch-input").fill("xyzxyz");
    await expect(page.locator(".fempty")).toBeVisible();
  });
});

test("language redirect: the English start page sends to the saved language, without one it stays English", async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem("lang", "de"));
  await page.goto("./");
  await expect(page).toHaveURL(new RegExp(`${site.pathPrefix}de/$`));
  const fresh = await browser.newPage();
  await fresh.goto(baseURL);
  await expect(fresh.locator("html")).toHaveAttribute("lang", "en");
  await fresh.close();
});
