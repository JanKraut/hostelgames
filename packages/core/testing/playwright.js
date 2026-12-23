// Shared Playwright helpers for the tests of every game (games/<slug>/tests/*.spec.js):
//
//   import { test, expect, pathOf, open, siteTests } from "@hostelgames/core/testing";
//   siteTests({ languages, site });   // every game (the practice quiz is found by itself)
//
// test       Playwright's test, but every test fails if the page throws a JavaScript error
// pathOf     relative path of a language page, "./" for English, "de/" for German …
// open       opens a page of a language without being sent elsewhere by the saved language
// siteTests  the tests every game needs, driven by game.json (pages, sections, strategySections, status) and the texts –
//            see below: also headings, the section bars of the rules and strategy page (exactly "sections" / "strategySections" of
//            game.json), FAQ, variants, steps and mistakes. The game's own spec only tests what is
//            special about the game (graphics, counts of its own lists).
import { existsSync } from "node:fs";
import { test as base, expect } from "@playwright/test";
import { fieldOf, namespaceOf, sectionPagesOf } from "../lib/content.js";
import { SUBPATHS, hasPage, isOwnPage, pagesIn, subpathOf } from "../lib/routes.js";
import { LANGUAGES } from "../lib/languages.js";
import { nextTargets } from "../lib/next.js";

export { expect };

// Every test fails if the page throws a JavaScript error.
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(page);
    expect(errors, "JavaScript errors on the page").toEqual([]);
  },
});

/** Relative to baseURL, e.g. "./" for English and "de/" for German. */
export const pathOf = (lang) => (lang.path === "/" ? "./" : lang.path.slice(1));

/** Opens a page ("" = rules, "strategy/" …) of a language, with that language saved. */
export async function open(page, lang, sub = "") {
  await page.addInitScript((code) => localStorage.setItem("lang", code), lang.code);
  await page.goto(pathOf(lang) + sub);
}

// Page title of each page: lang.t.seo.<key>.
const TITLES = { rules: "rulesT", strategy: "strategyT", quickstart: "quickT", more: "moreT", variants: "variantsT", adults: "adultsT", scoresheet: "sheetT", play: "playT" };
// Name of each tab: lang.t.<key> (the game against bots has its own, from the menu texts).
const TABS = { rules: "pgRules", strategy: "pgStrategy", quickstart: "pgQuick", more: "navMore", adults: "pgAdults", scoresheet: "pgSheet" };
// Text of an HTML string, as the page shows it.
const plain = (html = "") => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&").trim();

// A stand-in for the search index (Pagefind), the same for every game: seven pages with the word in the page's language, and in
// another language the first of them again and one more. Real indexes: the hub's tests and those of a game with its own domain.
const OTHER = LANGUAGES.find((lang) => lang.code === "fi");
const PAGEFIND = `
  const page = (n, lang) => ({ data: async () => ({ url: "/page-" + n + "/", content: "One word there", locations: [1], excerpt: "One <mark>word</mark>", anchors: [{ id: "there", location: 1 }], filters: { lang: [lang] }, meta: { id: "page-" + n, title: "Page " + n } }) });
  export const options = async () => {}, init = async () => {}, mergeIndex = async () => {}, filters = async () => ({});
  export const search = async (term, { filters }) => {
    const [{ lang, not }, where] = filters.all;
    if (term !== "word" || where?.any) return { results: [] }; // where.any: results of the other domains, in their box
    if (lang && lang === document.documentElement.lang.toLowerCase()) return { results: [0, 1, 2, 3, 4, 5, 6].map((n) => page(n, lang)) };
    return { results: not ? [page(0, "${OTHER.code}"), page(7, "${OTHER.code}")] : [] };
  };`;
const fakeIndex = (page) =>
  page.route("**/pagefind/**", (route) => {
    const headers = { "Access-Control-Allow-Origin": "*" };
    return route.request().url().includes("pagefind.js") ? route.fulfill({ contentType: "text/javascript", headers, body: PAGEFIND }) : route.fulfill({ contentType: "application/json", headers, body: "{}" });
  });

/**
 * Pages that show the practice quiz: with assets/quiz.js or questions in the texts
 * (quiz.questions), every content page with the quiz: the rules page with "practice" in sections and
 * the quick start (lib/content.js).
 */
function quizPages(game, languages) {
  if (!existsSync("assets/quiz.js") && !languages[0]?.t.quiz?.questions) return [];
  return ["rules", "strategy", "quickstart"]
    .filter((name) => {
      if (!game.pages.includes(name)) return false;
      // Pages from game.json (lib/content.js): the quiz is "practice" in sections, and always on the quick start.
      return name === "quickstart" || (name === "rules" && game.sections.includes("practice"));
    });
}

// Template leftovers or texts that are missing.
const LEFTOVERS = /undefined|\[object|\{\{|\{%/;

/**
 * Tests every game needs, for every page in game.json and every language of the game:
 * title, lang, canonical, hreflang, noindex, language menu, share box and QR button, exactly the
 * "Weiter"-Kästen of lib/next.js (one of them clicked), no template leftovers, every #link works,
 * no game against bots and no quiz where there is none,
 * nothing wider than a narrow phone; the tabs, fact sheet, FAQ, language redirect, 404 page and the quiz.
 *
 * @param {object} options
 * @param {object[]} options.languages  from @hostelgames/core/game
 * @param {object} options.site         from @hostelgames/core/game (site.game is the game.json)
 * @param {string[]} [options.quiz]     pages with the practice quiz (core contract: #practice with
 *                                      #btns .yes/.no, #fb, #next, #score), e.g. ["rules", "quickstart"].
 *                                      Default: found by itself (assets/quiz.js and the pages that
 *                                      show the quiz block).
 * @param {boolean} [options.cheatSheetFits]  true: the cheat sheet of the quick start must fit on one phone
 *                                          screen (390 × 844); default: only a warning in the report
 * @param {string[]} [options.redirects]  English pages that send visitors to their saved language
 *                                        (default: every page of the game)
 */
export function siteTests({ languages, site, quiz, redirects, cheatSheetFits = false }) {
  const game = site.game;
  quiz ??= quizPages(game, languages);
  const pages = game.pages.map((name) => ({ name, sub: subpathOf(name) }));
  // The pages a language has (pageLanguages in game.json), and the languages of a page.
  const inLanguage = (lang, list) => list.filter((p) => hasPage(game, p.name, lang.code));
  const offered = (name) => languages.filter((l) => hasPage(game, name, l.code));
  // Tools (game against bots, score sheet): share box and "Weiter"-Kästen like every page, but no
  // section links, the game against bots only shows its table after the start.
  const TOOLS = ["play", "scoresheet"];
  const content = pages.filter((p) => !TOOLS.includes(p.name));
  const hasPlay = game.pages.includes("play");
  const noindex = !site.indexable || game.status !== "live";
  for (const name of quiz) {
    if (!game.pages.includes(name)) throw new Error(`siteTests: quiz on "${name}", but game.json has no such page`);
  }

  test.describe("every page in every language", () => {
    for (const lang of languages) {
      for (const { name, sub } of inLanguage(lang, pages)) {
        test(`${lang.code} ${name}: head, menus, texts and links`, async ({ page }) => {
          await open(page, lang, sub);

          const title = lang.t.seo?.[TITLES[name] ?? `${name}T`];
          if (title) await expect(page).toHaveTitle(title);
          await expect(page.locator("html")).toHaveAttribute("lang", lang.htmlLang);
          await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", lang.url + sub);
          // One hreflang link per language that has the page, plus x-default.
          await expect(page.locator("link[rel=alternate][hreflang]")).toHaveCount(offered(name).length + 1);
          // Languages without the page: the language menu leads to their rules page.
          for (const l of languages.filter((l) => !offered(name).includes(l))) await expect(page.locator(`.sitehead .langmenu a[data-lang="${l.code}"]`)).toHaveAttribute("href", new RegExp(`${l.path}$`));
          // Previews and drafts: never indexed.
          await expect(page.locator("meta[name=robots][content=noindex]")).toHaveCount(noindex ? 1 : 0);
          await expect(page.locator(".sitehead .langmenu a[aria-current=page]")).toHaveAttribute("data-lang", lang.code);
          await expect(page.locator(`.sitehead .langmenu a[data-lang="${lang.code}"]`)).toHaveAttribute("href", new RegExp(`${sub}$`));
          // The page "variants" has no tab of its own ("more" leads to it).
          if (pages.length > 1) await expect(page.locator(".pagetabs a[aria-current=page]")).toHaveCount(name === "variants" ? 0 : 1);

          const text = await page.locator("body").innerText();
          expect(text).not.toMatch(LEFTOVERS);

          // QR button at the top, share box with QR code, pointing to the page itself.
          await expect(page.locator(".qrbtn")).toBeVisible();
          await expect(page.locator("#share .qr svg")).toBeVisible();
          await expect(page.locator("#shurl")).toHaveAttribute("href", lang.url + sub);
          await expect(page.locator("#shCopy")).toBeVisible();
          // "Weiter"-Kästen: exactly the pages of lib/next.js, in this order, only once on the page.
          await expect(page.locator("#next-steps")).toHaveCount(1);
          const next = await page.locator("#next-steps .cta a").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
          expect(next, `${name}: "Weiter"-Kästen`).toEqual(nextTargets(name, pagesIn(game, lang.code)).map((target) => expect.stringMatching(new RegExp(`${lang.path}${subpathOf(target)}$`))));
          if (TOOLS.includes(name)) return;

          // Every #link (section bar and texts) leads to an element on the page.
          const anchors = await page.locator('a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href").slice(1)));
          for (const id of new Set(anchors)) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
          // Section bar: its #links lead to sections, not just any element.
          for (const href of await page.locator('.secnav a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
            await expect(page.locator(`section${href}`), href).toHaveCount(1);
          }
          // No game against bots unless game.json has it, a quiz only where it is announced.
          if (!hasPlay) await expect(page.locator('a[href*="play/"]')).toHaveCount(0);
          await expect(page.locator("#practice")).toHaveCount(quiz.includes(name) ? 1 : 0);
        });
      }
    }
  });

  // One click per page: the first "Weiter"-Kasten leads to its page (in German, or the first language).
  test("\"Weiter\"-Kästen lead to their pages", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    for (const { name, sub } of pages) {
      const [target] = nextTargets(name, game.pages);
      if (!target) continue;
      await open(page, lang, sub);
      await page.locator("#next-steps .cta a").first().click();
      await expect(page, `${name} → ${target}`).toHaveURL(new RegExp(`${site.pathPrefix}${lang.path.slice(1)}${subpathOf(target)}$`));
    }
  });

  // The same building blocks in every game, checked against the texts: the game's own spec only
  // tests what is special (its sections, graphics, counts of its own lists).
  test.describe("content of every page", () => {
    for (const lang of languages) {
      test(`${lang.code}: headings, section bar, FAQ, variants, mistakes`, async ({ page }) => {
        const t = lang.t;
        for (const { name, sub } of inLanguage(lang, content)) {
          await open(page, lang, sub);
          const h1 = page.locator(".hero h1");
          const ids = await page.locator("main section[id]").evaluateAll((all) => all.map((s) => s.id));

          if (name === "rules") {
            const r = t.rules;
            await expect(h1, name).toContainText(plain(r.h1));
            await expect(h1.locator(".h1-sub"), `${name}: second line only if rules.h1sub`).toHaveCount(r.h1sub ? 1 : 0);
            if (r.h1sub) await expect(h1.locator(".h1-sub")).toHaveText(plain(r.h1sub));
            // Section bar = "sections" of game.json, labelled rules.nav.<id>; each one a section with a
            // heading (lib/games.js checks the standard anchors and their order).
            const bar = page.locator('.secnav a[href^="#"]');
            expect(await bar.evaluateAll((links) => links.map((a) => a.getAttribute("href"))), "section bar = sections in game.json").toEqual(game.sections.map((id) => `#${id}`));
            await expect(bar).toHaveText(game.sections.map((id) => plain(r.nav[id])));
            for (const id of game.sections) expect(ids, `rules page: section #${id}`).toContain(id);
            await expect(page.locator('.secnav a[href$="play/"]'), "section bar: no link to the game against bots").toHaveCount(0);
            // FAQ and variants: one entry per list entry.
            await expect(page.locator("#faq details"), "FAQ: one entry per rules.faq").toHaveCount(r.faq?.length ?? 0);
            await expect(page.locator("#variants .variants li"), "variants: one entry per rules.variants").toHaveCount(r.variants?.length ?? 0);
            // Steps: one entry per list entry (r.<section>S, playS = #how-to-play).
            for (const [key, list] of Object.entries(r).filter(([key, value]) => /^[a-z][a-zA-Z]*S$/.test(key) && Array.isArray(value))) {
              const id = key === "playS" ? "how-to-play" : key.slice(0, -1);
              if (await page.locator(`section#${id} .steps`).count()) await expect(page.locator(`section#${id} .steps > li`), `steps r.${key}`).toHaveCount(list.length);
            }
          } else if (name === "quickstart") {
            await expect(h1, name).toHaveText(plain(t.h1));
            if (t.quick?.h && (await page.locator(".cheat h2").count())) await expect(page.locator(".cheat h2").first()).toHaveText(plain(t.quick.h));
          } else {
            const texts = t[namespaceOf(name)] ?? {};
            await expect(h1, name).toContainText(plain(texts.h1));
            if (sectionPagesOf(game).includes(name)) {
              // Section bar = "strategySections" / "moreSections" / "variantsSections" of game.json, labelled <page>.nav.<id>.
              const sections = game[fieldOf(name)];
              const bar = page.locator('.secnav a[href^="#"]');
              expect(await bar.evaluateAll((links) => links.map((a) => a.getAttribute("href"))), `section bar = ${fieldOf(name)} in game.json`).toEqual(sections.map((id) => `#${id}`));
              await expect(bar).toHaveText(sections.map((id) => plain(texts.nav?.[id] ?? t.rules.nav.faq)));
              for (const id of sections) expect(ids, `${name} page: section #${id}`).toContain(id);
              await expect(page.locator('.secnav a[href$="play/"]'), "section bar: no link to the game against bots").toHaveCount(0);
            }
            if (name === "more" || isOwnPage(name)) await expect(page.locator("#faq details"), `FAQ: one entry per ${name}.faq`).toHaveCount(texts.faq?.length ?? 0);
            if (Array.isArray(texts.mistakes) && ids.includes("mistakes")) {
              await expect(page.locator("#mistakes li"), "mistakes: one entry per text").toHaveCount(texts.mistakes.length);
            }
          }

          // Section bar: every #link leads to a section with a visible heading, in the order of the page.
          const nav = await page.locator('.secnav a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute("href").slice(1)));
          for (const id of nav) await expect(page.locator(`section#${id} h2`).first(), `#${id}`).toBeVisible();
          const positions = nav.filter((id) => ids.includes(id)).map((id) => ids.indexOf(id));
          expect(positions, `${name}: section bar in the order of the page`).toEqual([...positions].sort((a, b) => a - b));
        }
      });
    }
  });

  // Section bar: one line, what doesn't fit is in the "More" menu.
  test("section bar: one line, the rest in a menu", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    const bar = page.locator(".secnav-bar");
    const more = page.locator(".secnav-more");
    const inBar = () => bar.evaluate((ul) => ul.scrollWidth <= ul.clientWidth);

    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, lang);
    await page.evaluate(() => document.fonts.ready);
    await expect(more).toBeVisible();
    expect(await inBar(), "bar does not scroll").toBe(true);
    await expect(more.locator("ul")).toBeHidden();
    await more.locator("summary").click();
    const last = more.locator("ul a").last();
    await expect(last).toBeVisible();
    const href = await last.getAttribute("href");
    await last.click();
    await expect(more.locator("ul")).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator(`section${href} h2`).first()).toBeInViewport();

    // Widening the window puts the links back, in the same order.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(inBar).toBe(true);
    expect(await page.locator(".secnav a").evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(game.sections.map((id) => `#${id}`));
    await expect(page.locator('.secnav a[aria-current]')).toHaveCount(1);
  });

  // Cheat sheet of the quick start on one phone screen (390 × 844). For now only a warning in the
  // report (annotation "cheat sheet too long"); siteTests({ cheatSheetFits: true }) makes it a failure.
  if (game.pages.includes("quickstart")) {
    test("quick start: the cheat sheet fits on one phone screen", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const long = [];
      for (const lang of languages) {
        await open(page, lang, SUBPATHS.quickstart);
        const height = await page.locator("#cheat-sheet").evaluate((el) => Math.round(el.getBoundingClientRect().height));
        if (height > 844) long.push(`${lang.code}: ${height} px`);
      }
      if (long.length) {
        const message = `cheat sheet higher than one phone screen (844 px) – ${long.join(", ")}`;
        test.info().annotations.push({ type: "cheat sheet too long", description: message });
        console.warn(`⚠ ${game.slug}: ${message}`);
      }
      if (cheatSheetFits) expect(long, "cheat sheet on one phone screen").toEqual([]);
    });
  }

  test.describe("narrow phones", () => {
    for (const lang of languages) {
      test(`${lang.code}: nothing is wider than the screen (320 and 390 px)`, async ({ page }) => {
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 700 });
          // Tools (score sheet, game against bots) test their own width in every state.
          for (const { name, sub } of inLanguage(lang, content)) {
            await open(page, lang, sub);
            // Open answers must fit too.
            await page.locator("details").evaluateAll((all) => all.forEach((d) => (d.open = true)));
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            expect(overflow, `${lang.code} ${name} at ${width}px`).toBeLessThanOrEqual(0);
          }
        }
      });
    }
  });

  if (pages.length > 1) {
    // Tabs: in the order of game.json, the game against bots last.
    // The page "variants" has no tab ("more" leads to it).
    const tabs = [...pages.filter((p) => !["play", "variants"].includes(p.name)), ...pages.filter((p) => p.name === "play")];

    // Address of a page, e.g. …/hostelgames/cabo/de/strategy/ (and not just any …/strategy/).
    const at = (lang, sub) => new RegExp(`${site.pathPrefix}${lang.path.slice(1)}${sub}$`);

    test("the tabs lead to every page and back to the rules", async ({ page }) => {
      const lang = languages.find((l) => l.code === "de") ?? languages[0];
      await open(page, lang);
      for (const { sub } of [...tabs.slice(1), tabs[0]]) {
        await page.locator(".pagetabs a").nth(tabs.findIndex((p) => p.sub === sub)).click();
        await expect(page).toHaveURL(at(lang, sub));
        await expect(page.locator(".pagetabs a[aria-current=page]")).toHaveAttribute("href", at(lang, sub));
      }
    });

    test("tabs: order from game.json, full names, current tab in view on a narrow phone", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      const all = tabs;
      for (const lang of languages) {
        // A page some languages don't have yet ("pageLanguages") has no tab there.
        const tabs = inLanguage(lang, all);
        const last = tabs.filter((p) => p.name !== "play").at(-1);
        await open(page, lang, last.sub);
        const links = page.locator(".pagetabs a");
        await expect(links).toHaveCount(tabs.length);
        const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")));
        hrefs.forEach((href, i) => expect(href, lang.code).toMatch(at(lang, tabs[i].sub)));
        const names = tabs.filter((p) => p.name !== "play").map((p) => (isOwnPage(p.name) ? lang.t[p.name].tab : lang.t[TABS[p.name]]));
        await expect(page.locator(".pagetabs a:not(.tab-play)")).toHaveText(names);
        // No tab is cut off; the bar scrolls instead.
        const cut = await links.evaluateAll((all) => all.filter((a) => a.scrollWidth > a.clientWidth).map((a) => a.textContent));
        expect(cut, lang.code).toEqual([]);
        // The current tab is scrolled into view – also after the web font has loaded.
        await page.evaluate(() => document.fonts.ready);
        const inView = async () => {
          const box = await page.locator(".pagetabs a[aria-current=page]").boundingBox();
          return box.x >= 0 && box.x + box.width <= 320;
        };
        await expect.poll(inView, { message: lang.code }).toBe(true);
      }
    });
  }

  if (game.factsheet) {
    test.describe("fact sheet", () => {
      for (const lang of languages) {
        test(`${lang.code}: in the header of the rules page only`, async ({ page }) => {
          await open(page, lang);
          const sheet = page.locator(".hero #factsheet");
          await expect(sheet).toBeVisible();
          await expect(sheet.locator(".fs-scale")).toHaveCount(game.factsheet.scales.length);
          await expect(sheet.locator(".fs-group")).toHaveCount(2);
          await expect(sheet.locator(".fs-similar li")).toHaveCount(lang.t.info.similar.split(", ").length);
          if (!site.indexable && game.related?.length) {
            expect(await sheet.locator(".fs-similar a").count()).toBeGreaterThanOrEqual(game.related.length);
          }
          await expect(sheet.locator(".fs-intro p")).toHaveText(lang.t.info.intro);
          for (const { sub } of inLanguage(lang, pages).filter((p) => p.name !== "rules")) {
            await page.goto(pathOf(lang) + sub);
            await expect(page.locator("#factsheet"), sub).toHaveCount(0);
          }
        });
      }
    });
  }

  test("language menu shows a drawn flag for every language", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    await open(page, lang);
    await expect(page.locator(".sitehead .langmenu summary .flag svg.flagsvg")).toHaveCount(1);
    await expect(page.locator(".sitehead .langmenu li .flag svg.flagsvg")).toHaveCount(languages.length);
    for (const svg of await page.locator(".sitehead .langmenu li .flagsvg").all()) {
      expect(await svg.locator("rect, path, circle").count()).toBeGreaterThan(0);
    }
  });

  test("every external link opens in a new tab", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    for (const { sub } of pages) {
      await open(page, lang, sub);
      for (const link of await page.locator('a[href^="http"]').all()) {
        const href = await link.getAttribute("href");
        if (href.includes("jankraut.github.io") || href.startsWith("https://hostelgames.com") || href.startsWith(new URL(page.url()).origin)) continue;
        await expect(link, href).toHaveAttribute("target", "_blank");
      }
    }
  });

  test("CSS and scripts carry a version, so browsers never keep old ones", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    await open(page, lang);
    const urls = await page.evaluate(() => [
      ...[...document.querySelectorAll('link[rel="stylesheet"]')].map((el) => el.getAttribute("href")),
      ...[...document.querySelectorAll("script[src]")].map((el) => el.getAttribute("src")),
    ]);
    const own = urls.filter((url) => url.includes("/assets/"));
    expect(own.length).toBeGreaterThan(3);
    for (const url of own) expect(url, url).toMatch(/\?v=[0-9a-f]{10}$/);
  });

  test("QR button at the top opens the share box as a popup", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    const target = content.find((p) => p.name === "strategy") ?? content[0];
    await open(page, lang, target.sub);
    const popup = page.locator(".qrpop");
    await expect(popup).toBeHidden();

    await page.locator(".qrbtn").click();
    await expect(popup).toBeVisible();
    await expect(popup.locator("h2")).toHaveText(lang.t.shH);
    await expect(popup.locator(".qr svg")).toBeVisible();
    await expect(popup.locator(".shurl a")).toHaveAttribute("href", lang.url + target.sub);
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();

    await page.locator(".qrbtn").click();
    await popup.locator(".qrclose").click();
    await expect(popup).toBeHidden();

    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    const before = await theme();
    if (await page.locator(".toptheme .themeswitch").isHidden()) await page.locator(".navmenu summary").click();
    await page.locator(".themeswitch:visible").click();
    expect(await theme()).not.toBe(before);
    await expect(popup).toBeHidden();
  });

  test.describe("search", () => {
    // The service worker would fetch the index past page.route (fakeIndex).
    test.use({ serviceWorkers: "block" });
    const lang = languages.find((l) => l.code === "de") ?? languages[0];

    test("opens from the top row and the menu, lists the page's language first", async ({ page }) => {
      await fakeIndex(page);
      const asked = [];
      page.on("request", (request) => request.url().includes("/pagefind/") && asked.push(request.url()));
      await open(page, lang);
      const popup = page.locator(".searchpop");
      await expect(popup).toBeHidden();
      expect(asked, "nothing of the index before the search is opened").toEqual([]);

      await page.locator(".searchbtn").click();
      await expect(popup.locator("input")).toBeFocused();
      await popup.locator("input").fill("word");
      const results = popup.locator("li a");
      await expect(results).toHaveCount(6);
      await expect(results.first()).toHaveAttribute("href", /\/page-0\/#there$/);
      await expect(results.first().locator("mark")).toHaveText("word");
      await expect(popup.locator("h3")).toHaveCount(0);
      // The rest: one more in the page's language, then a page only found in another one – and none twice.
      await popup.locator(".searchmore").click();
      await expect(results).toHaveCount(8);
      await expect(popup.locator("h3")).toHaveCount(1);
      await expect(results.last().locator(".searchnote")).toHaveText(OTHER.name);
      await expect(popup.locator(".searchmore")).toBeHidden();

      await popup.locator("input").fill("nothing");
      await expect(popup.locator(".searchnone")).toBeVisible();
      await expect(results).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();

      await page.locator(".navmenu summary").click();
      await page.locator(".navsearch").click();
      await expect(popup).toBeVisible();
      await expect(page.locator(".navpanel")).toBeHidden();
      await popup.locator(".searchclose").click();
      await expect(popup).toBeHidden();
    });

    test("without network it says so and works again later", async ({ page }) => {
      const block = (route) => route.abort();
      await page.route("**/pagefind/**", block);
      await open(page, lang);
      const popup = page.locator(".searchpop");
      await page.locator(".searchbtn").click();
      await popup.locator("input").fill("word");
      await expect(popup.locator(".searcherror")).toBeVisible();
      await page.unroute("**/pagefind/**", block);
      await fakeIndex(page);
      await popup.locator("input").press("Enter");
      await expect(popup.locator("li")).toHaveCount(6);
      await expect(popup.locator(".searcherror")).toBeHidden();
    });

    if (game.domain) {
      test("the index of the build: this game first, with the domain of the hub out of reach", async ({ page }) => {
        await page.route(/^https:/, (route) => route.abort());
        await open(page, lang);
        await page.locator(".searchbtn").click();
        const popup = page.locator(".searchpop");
        await popup.locator("input").fill(game.name.slice(0, 4));
        await expect(popup.locator("li a").first()).toHaveAttribute("href", `${site.pathPrefix}${lang.path.slice(1)}`);
        await popup.locator("li a").first().click();
        await expect(popup).toBeHidden();
      });
    }
  });

  test.describe("header menu", () => {
    test("“All games” opens the menu, links to the hub and places the theme switch", async ({ page }, info) => {
      const lang = languages.find((l) => l.code === "de") ?? languages[0];
      await open(page, lang);
      const menu = page.locator(".navmenu");
      const panel = menu.locator(".navpanel");
      await expect(panel).toBeHidden();
      await menu.locator("summary").click();
      await expect(panel).toBeVisible();
      expect(await panel.locator(".navcap").count()).toBeGreaterThanOrEqual(3);
      await expect(panel.locator(".navhub")).toHaveAttribute("href", /^https:\/\/(hostelgames\.com|jankraut\.github\.io\/hostelgames)\/de\/$/);
      await expect(panel.locator(".navsearch")).toBeVisible();
      const inMenu = info.project.name === "mobile";
      await expect(panel.locator(".themeswitch")).toBeVisible({ visible: inMenu });
      await expect(page.locator(".toptheme .themeswitch")).toBeVisible({ visible: !inMenu });
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    });

    test("only one menu is open at a time, an outside click closes it", async ({ page }) => {
      const lang = languages.find((l) => l.code === "de") ?? languages[0];
      await open(page, lang);
      await page.locator(".navmenu summary").click();
      await page.locator(".sitehead .langmenu summary").click();
      await expect(page.locator(".sitehead .langmenu ul")).toBeVisible();
      await expect(page.locator(".navpanel")).toBeHidden();
      await page.mouse.click(2, 2);
      await expect(page.locator(".sitehead .langmenu ul")).toBeHidden();
    });

    test("random game leads to another game", async ({ page }) => {
      const lang = languages.find((l) => l.code === "de") ?? languages[0];
      await open(page, lang);
      const gamesList = JSON.parse(await page.locator(".js-random").first().getAttribute("data-games"));
      expect(gamesList.length).toBeGreaterThan(0);
      expect(gamesList.some((url) => url.includes(`/${game.path}/`))).toBe(false);
    });
  });

  test.describe("footer", () => {
    test("copyright, mut-im-rucksack link, hub logo and next-game buttons on every page", async ({ page }) => {
      const lang = languages.find((l) => l.code === "de") ?? languages[0];
      const hub = /^https:\/\/(hostelgames\.com|jankraut\.github\.io\/hostelgames)\/de\/$/;
      for (const { sub } of pages) {
        await open(page, lang, sub);
        const footer = page.locator("footer .gf-copy");
        await expect(footer).toContainText("© 2026 Hostelgames");
        await expect(footer).toContainText("by Jan Kraut");
        await expect(footer.locator("a")).toHaveAttribute("href", "https://mut-im-rucksack.de/");
        await expect(footer.locator("a")).toHaveAttribute("target", "_blank");
        await expect(footer.locator("a")).toHaveAttribute("rel", /noopener/);
        await expect(footer.locator("svg.heart")).toBeVisible();
        await expect(page.locator("footer .gf-logo")).toHaveAttribute("href", hub);
        await expect(page.locator("footer .gf-all")).toBeVisible();
        await expect(page.locator("footer .gf-random")).toBeVisible();
      }
      await open(page, lang);
      await expect(page.locator(".hero .gamename")).toHaveText(game.name);
      await expect(page.locator(".hero .gamelogo")).toBeVisible();
      await expect(page.locator(".hero .gamelogo")).toHaveAttribute("href", hub);
    });
  });

  test.describe("self-contained", () => {
    const sample = [languages[0], ...languages.filter((l) => ["de", "pl"].includes(l.code))];
    for (const lang of sample) {
      test(`${lang.code} loads nothing from other servers and every file exists`, async ({ page, baseURL }) => {
        const origin = new URL(baseURL).origin;
        const foreign = [];
        const broken = [];
        page.on("request", (request) => {
          if (!request.url().startsWith(origin)) foreign.push(request.url());
        });
        page.on("response", (response) => {
          if (response.status() >= 400) broken.push(`${response.status()} ${response.url()}`);
        });

        await open(page, lang);
        await page.evaluate(() => document.fonts.ready);

        expect(foreign, "requests to other servers").toEqual([]);
        expect(broken, "missing files").toEqual([]);
        const failedFonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").length);
        expect(failedFonts, "fonts that failed to load").toBe(0);
      });
    }

    test("icons and manifest exist", async ({ page, request }) => {
      await open(page, languages[0]);
      const links = page.locator('link[rel="icon"], link[rel="apple-touch-icon"]');
      await expect(links).toHaveCount(3);
      for (const href of await links.evaluateAll((all) => all.map((link) => link.getAttribute("href")))) {
        const response = await request.get(new URL(href, page.url()).href);
        expect(response.ok(), href).toBe(true);
      }
      const manifestLink = page.locator('link[rel="manifest"]');
      await expect(manifestLink).toHaveCount(1);
      const manifestUrl = new URL(await manifestLink.getAttribute("href"), page.url()).href;
      const manifest = await (await request.get(manifestUrl)).json();
      expect(manifest.start_url).toBe("./");
      expect(manifest.display).toBe("standalone");
      expect(manifest.icons.length).toBeGreaterThanOrEqual(4);
      for (const icon of manifest.icons) {
        const response = await request.get(new URL(icon.src, manifestUrl).href);
        expect(response.ok(), icon.src).toBe(true);
      }
    });
  });

  test.describe("offline", () => {
    async function installed(page) {
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
          await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
        }
      });
    }

    test("after one visit the site works without network", async ({ page, context }) => {
      const start = languages[0];
      const other = languages.find((l) => l.code === "pl") ?? languages.find((l) => l.code === "de") ?? start;
      await page.goto(pathOf(start));
      await installed(page);
      await context.setOffline(true);

      await page.reload();
      await expect(page.locator("main h2").first()).toBeVisible();
      await expect(page.locator("#qr svg")).toBeVisible();

      if (other.code !== start.code) {
        await page.locator(".sitehead .langmenu summary").click();
        await page.locator(`.sitehead .langmenu a[data-lang="${other.code}"]`).click();
        await expect(page.locator("html")).toHaveAttribute("lang", other.htmlLang);
        await page.evaluate(() => document.fonts.ready);
        const failedFonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").length);
        expect(failedFonts, "fonts that failed to load offline").toBe(0);
      }
      if (quiz.includes("rules")) {
        await page.locator("#btns .yes").click();
        await expect(page.locator("#fb span")).toBeVisible();
      }
    });
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the rules are readable and the language menu works", async ({ page }) => {
      const de = languages.find((l) => l.code === "de") ?? languages[0];
      const other = languages.find((l) => l.code === "pl") ?? languages[0];
      await page.goto(pathOf(de));
      await expect(page.locator("h1")).not.toBeEmpty();
      await expect(page.locator("#shurl")).toHaveText(de.url.replace(/^https?:\/\//, ""));
      await expect(page.locator("#shCopy")).toBeHidden();
      if (quiz.includes("rules")) await expect(page.locator("#practice")).toBeHidden();

      await page.locator(".sitehead .langmenu summary").click();
      await page.locator(`.sitehead .langmenu a[data-lang="${other.code}"]`).click();
      await expect(page.locator("html")).toHaveAttribute("lang", other.htmlLang);
    });

    test("the start page stays English", async ({ browser, baseURL }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, locale: "de-DE" });
      const page = await context.newPage();
      await page.goto(baseURL);
      await expect(page).toHaveURL(baseURL);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await context.close();
    });
  });

  // The same markup in every language, so German (or English) is enough.
  test("FAQ answers open on tap", async ({ page }) => {
    const lang = languages.find((l) => l.code === "de") ?? languages[0];
    for (const { name, sub } of content) {
      await open(page, lang, sub);
      const first = page.locator("#faq details").first();
      if (!(await first.count())) continue;
      await expect(first.locator("p").first(), name).toBeHidden();
      await first.locator("summary").click();
      await expect(first.locator("p").first(), name).toBeVisible();
    }
  });

  test("browser language does not redirect; picking a language in the menu is remembered", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ locale: "de-DE" });
    const page = await context.newPage();
    await page.goto(baseURL);
    await expect(page).toHaveURL(baseURL);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.locator(".sitehead .langmenu summary").click();
    await page.locator('.sitehead .langmenu a[data-lang="de"]').click();
    await expect(page).toHaveURL(/\/de\/$/);

    await page.goto(baseURL);
    await expect(page).toHaveURL(/\/de\/$/);

    await page.locator(".sitehead .langmenu summary").click();
    await page.locator('.sitehead .langmenu a[data-lang="en"]').click();
    await page.goto(baseURL);
    await expect(page).toHaveURL(baseURL);
    await context.close();
  });

  for (const sub of redirects ?? pages.map((p) => p.sub || "./")) {
    const name = sub === "./" ? "start page" : `${sub.replace(/\/$/, "")} page`;
    test(`the English ${name} sends visitors to their saved language`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("lang", "de"));
      await page.goto(sub);
      await expect(page).toHaveURL(new RegExp(`${site.pathPrefix}de/${sub === "./" ? "" : sub}$`));
    });
  }

  test.describe("404 page", () => {
    test("is English, not indexed, and its links work", async ({ page, request }) => {
      await page.goto("404.html");
      await expect(page.locator("h1")).toHaveText(languages[0].t.nfH);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
      for (const href of await page.locator(".nf-btns a").evaluateAll((all) => all.map((a) => a.getAttribute("href")))) {
        const response = await request.get(new URL(href, page.url()).href);
        expect(response.ok(), href).toBe(true);
      }
    });

    test("does not send visitors to their saved language", async ({ page }) => {
      await page.goto("de/");
      await page.evaluate(() => localStorage.setItem("lang", "de"));
      await page.goto("404.html");
      await expect(page).toHaveURL(/404\.html$/);
    });
  });

  test("structured data: WebSite on the start page of every language, Article and breadcrumbs, no HowTo or FAQPage", async ({ page }) => {
    const blocksOf = async (sub) => {
      await page.goto(sub);
      return (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
    };
    for (const [sub, code] of [["./", "en"], ["de/", "de"]]) {
      const blocks = await blocksOf(sub);
      const types = blocks.map((d) => d["@type"]);
      expect(types.filter((t) => t === "WebSite")).toHaveLength(1);
      expect(types).toContain("Article");
      const site = blocks.find((d) => d["@type"] === "WebSite");
      expect(site.name).toBe(game.name);
      if (game.alternateName) expect(site.alternateName).toEqual(game.alternateName);
      expect(site.inLanguage).toBe(code);
      expect(types).not.toContain("HowTo");
      expect(types).not.toContain("FAQPage");
    }
    if (pages.length > 1) {
      const blocks = await blocksOf(pages[1].sub);
      const types = blocks.map((d) => d["@type"]);
      expect(types).not.toContain("WebSite");
      const crumbs = blocks.find((d) => d["@type"] === "BreadcrumbList");
      expect(crumbs, "breadcrumb on a page below the start page").toBeTruthy();
      for (const item of crumbs.itemListElement) expect(item.item).toMatch(/^https?:\/\//);
    }
  });

  if (quiz.length) quizTests({ languages, pages: pages.filter((p) => quiz.includes(p.name)) });
}

/**
 * The practice quiz, the same in every game: a question, two answers, feedback in the page
 * language, the next question and the score. Whether an answer is right depends on the
 * game's rules and is tested in the game's own spec.
 */
function quizTests({ languages, pages }) {
  test.describe("practice quiz", () => {
    for (const lang of languages) {
      for (const { name, sub } of pages) {
        test(`${lang.code} ${name}: answer, feedback, next question, score`, async ({ page }) => {
          await open(page, lang, sub);
          const quiz = page.locator("#practice");
          await expect(quiz.locator("h2")).not.toBeEmpty();
          await expect(quiz.locator("#btns .yes")).toBeVisible();
          await expect(quiz.locator("#btns .no")).toBeVisible();
          await expect(quiz.locator("#next")).toBeHidden();
          const before = await quiz.locator("#score").innerText();

          await quiz.locator("#btns .yes").click();
          await expect(quiz.locator("#fb")).not.toBeEmpty();
          expect(await quiz.locator("#fb").innerText()).not.toMatch(LEFTOVERS);
          await expect(quiz.locator("#score")).not.toHaveText(before);
          await expect(quiz.locator("#next")).toBeVisible();

          await quiz.locator("#next").click();
          await expect(quiz.locator("#next")).toBeHidden();
          await expect(quiz.locator("#fb")).toBeEmpty();
          await expect(quiz.locator("#btns .yes")).toBeVisible();
        });
      }
    }
  });
}
