// The game page: every language, without JavaScript, and complete series through the UI.
import { test, expect } from "@hostelgames/core/testing";
import { languages } from "@hostelgames/core/game";

const byCode = Object.fromEntries(languages.map((lang) => [lang.code, lang]));
const playPath = (lang) => (lang.path === "/" ? "play/" : `${lang.code}/play/`);

async function openPlay(page, lang) {
  await page.addInitScript((code) => localStorage.setItem("lang", code), lang.code);
  await page.goto(playPath(lang));
}

// Bots move quickly with reduced motion.
test.use({ reducedMotion: "reduce" });

test.describe("game page in every language", () => {
  for (const lang of languages) {
    test(`${lang.code}`, async ({ page }) => {
      await openPlay(page, lang);
      await expect(page).toHaveTitle(lang.t.seo.playT);
      await expect(page.locator("h1")).toHaveText(lang.t.game.h1);
      await expect(page.locator("#setup h2")).toHaveText(lang.t.game.setupH);
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", `${lang.url}play/`);
      await expect(page.locator('.langmenu a[data-lang="de"]')).toHaveAttribute("href", /\/de\/play\/$/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("the rules page links to the game", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("lang", "de"));
  await page.goto("de/");
  await page.locator("#play-bots a").click();
  await expect(page).toHaveURL(/\/de\/play\/$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows the header, but no game controls", async ({ page }) => {
    await page.goto("de/play/");
    await expect(page.locator("h1")).toHaveText(byCode.de.t.game.h1);
    await expect(page.locator("#setup")).toBeHidden();
    await expect(page.locator("#table")).toBeHidden();
  });
});

/** Waits until you have something to do: Vorbehalt, a card to play, or a result. */
async function waitForYou(page) {
  await page.waitForFunction(
    () => !document.getElementById("result").hidden || !document.getElementById("reserve").hidden || document.getElementById("me").classList.contains("active"),
  );
  if (await page.locator("#result").isVisible()) return "result";
  if (await page.locator("#reserve").isVisible()) return "reserve";
  return "play";
}

/** Plays like a beginner: gesund, the first card you may play (tap to lift, tap again to play). */
async function playGame(page, { reserve = "healthy" } = {}) {
  for (let move = 0; move < 40; move++) {
    const what = await waitForYou(page);
    if (what === "result") return;
    if (what === "reserve") {
      await page.locator(`#reserve [data-choice="${reserve}"]`).click();
      continue;
    }
    const card = page.locator("#my-hand button.playable").first();
    await card.click({ position: { x: 6, y: 20 } });
    await expect(card).toHaveClass(/selected/);
    await card.click({ position: { x: 6, y: 20 } });
  }
  throw new Error("game did not end");
}

const PLAYER = "<b>Jo</b>";

for (const [level, code] of [
  ["normal", "de"],
  ["easy", "en"],
]) {
  test(`a complete series of 4 games against ${level} bots (${code})`, async ({ page }) => {
    test.setTimeout(180_000);
    const lang = byCode[code];
    const g = lang.t.game;
    await openPlay(page, lang);
    await page.check(`input[name=level][value="${level}"]`, { force: true });
    await page.locator("input[name=player]").fill(PLAYER);
    await page.locator("#setup-form button[type=submit]").click();

    // Three bots with typical first names of the page language, each with 12 face-down cards.
    await expect(page.locator("#opponents .opp")).toHaveCount(3);
    const names = g.botNames.split(/\s*,\s*/).map((pair) => pair.split("/")[0]);
    const shown = await page.locator("#opponents .oppname").allTextContents();
    expect(new Set(shown).size).toBe(3);
    for (const name of shown) expect(names).toContain(name.trim());
    for (const fan of await page.locator("#opponents .oppfan").all()) await expect(fan.locator(".fanback")).toHaveCount(12);
    await expect(page.locator("#my-hand button")).toHaveCount(12);
    // Your name is plain text, never HTML.
    await expect(page.locator("#myname")).toHaveText(PLAYER);

    for (let game = 1; game <= 4; game++) {
      await expect(page.locator("#gameno")).toHaveText(g.gameNo.replace("{n}", game).replace("{total}", 4));
      await playGame(page);
      await expect(page.locator("#result")).toBeVisible();
      // The card points of both sides add up to 240.
      const eyes = (await page.locator("#result-eyes").textContent()).match(/\d+/g).map(Number);
      expect(eyes[0] + eyes[1]).toBe(240);
      // This game's points add up to zero.
      const points = await page.locator("#result-scores tr td:nth-child(2)").allTextContents();
      expect(points.map(Number).reduce((a, b) => a + b, 0)).toBe(0);
      await page.locator("#btn-next").click();
    }

    await expect(page.locator("#over")).toBeVisible();
    await expect(page.locator("#over h2")).toHaveText(g.overH);
    await expect(page.locator("#ranking li")).toHaveCount(4);
    await expect(page.locator("#ranking li.you")).toContainText(PLAYER);
    await expect(page.locator("#ranking b")).toHaveCount(0);

    // Statistics: one series and four games at this level.
    const levelName = level === "easy" ? g.easy : g.normal;
    const row = page.locator("#over table.stats tr", { has: page.locator(`th:text-is("${levelName}")`) }).locator("td");
    await expect(row.nth(0)).toHaveText("1");
    await expect(row.nth(2)).toHaveText("4");

    // Play again: a fresh series with the same settings.
    await page.locator("#btn-again").click();
    await expect(page.locator("#over")).toBeHidden();
    await expect(page.locator("#gameno")).toHaveText(g.gameNo.replace("{n}", 1).replace("{total}", 4));
  });
}

test("a solo of your own: you lead, the contract is shown, and you are Re", async ({ page }) => {
  test.setTimeout(60_000);
  const lang = byCode.en;
  await openPlay(page, lang);
  await page.locator("#setup-form button[type=submit]").click();
  // The first game: you announce first (no bot before you).
  await expect(page.locator("#reserve")).toBeVisible();
  await page.locator('#reserve [data-choice="solo:queens"]').click();
  await expect(page.locator("#contract")).toHaveText(lang.t.game.cSolo.replace("{solo}", lang.t.game.soloQueens).replace("{name}", lang.t.game.you));
  await expect(page.locator("#me")).toHaveClass(/active/);
  await expect(page.locator("#status")).toHaveText(lang.t.game.yourLead);
  await expect(page.locator("#mybadge .badge.re")).toBeVisible();
  // In a queen solo the hand starts with the queens.
  const first = await page.locator("#my-hand button").first().getAttribute("aria-label");
  const queens = await page.locator('#my-hand button[aria-label^="Q"]').count();
  if (queens) expect(first).toMatch(/^Q/);
  // You can announce Re right away.
  await expect(page.locator("#btn-announce")).toHaveText(`${lang.t.game.re}!`);
  await page.locator("#btn-announce").click();
  await expect(page.locator("#mybadge .badge.re")).toHaveText(lang.t.game.re);
  await expect(page.locator("#log li").first()).toContainText(lang.t.game.re);
});

test("a card you may not play is refused with a hint", async ({ page }) => {
  const lang = byCode.en;
  const g = lang.t.game;
  await openPlay(page, lang);
  await page.locator("#setup-form button[type=submit]").click();
  // Play until you have to follow and hold a card you may not play.
  for (let move = 0; move < 40; move++) {
    const what = await waitForYou(page);
    if (what === "result") break;
    if (what === "reserve") {
      await page.locator('#reserve [data-choice="healthy"]').click();
      continue;
    }
    const dim = page.locator("#my-hand button.dim");
    if (await dim.count()) {
      await dim.first().click({ position: { x: 6, y: 20 } });
      await expect(page.locator("#status")).toHaveText(new RegExp(`^(${g.mustTrump}|${g.mustSuit.replace("{suit}", ".")})$`));
      await expect(page.locator("#my-hand button.selected")).toHaveCount(0);
      return;
    }
    const card = page.locator("#my-hand button.playable").first();
    await card.click({ position: { x: 6, y: 20 } });
    await page.locator("#btn-play").click();
  }
});

test.describe("statistics", () => {
  const g = byCode.de.t.game;

  test("are hidden before the first game and can be reset", async ({ page }) => {
    await openPlay(page, byCode.de);
    await expect(page.locator("#setup [data-stats]")).toBeEmpty();
    await page.evaluate(() =>
      localStorage.setItem("doppelkopf-stats", JSON.stringify({ normal: { series: 2, seriesWon: 1, games: 8, gamesWon: 5 } })),
    );
    await page.reload();
    const total = page.locator("#setup table.stats tr.total td");
    await expect(total).toHaveText(["2", "1", "8", "5"]);
    page.once("dialog", (dialog) => dialog.accept());
    await page.locator("#setup [data-reset-stats]").click();
    await expect(page.locator("#setup [data-stats]")).toBeEmpty();
    await expect(page.locator("#setup")).not.toContainText(g.statsH);
  });
});

test.describe("names", () => {
  test("a bot with your name uses its alternative, and your name is remembered", async ({ page }) => {
    const lang = byCode.de;
    const [name, alternative] = lang.t.game.botNames.split(/\s*,\s*/)[0].split("/");
    // Over a few games the bot with that name must sit at the table at least once.
    let seen = false;
    for (let i = 0; i < 8 && !seen; i++) {
      await openPlay(page, lang);
      await page.locator("input[name=player]").fill(name.toUpperCase());
      await page.locator("#setup-form button[type=submit]").click();
      const shown = (await page.locator("#opponents .oppname").allTextContents()).map((n) => n.trim());
      expect(shown).not.toContain(name);
      seen = shown.includes(alternative);
    }
    expect(seen).toBe(true);
    await page.goto(playPath(lang));
    await expect(page.locator("input[name=player]")).toHaveValue(name.toUpperCase());
  });
});

test.describe("layout during a game", () => {
  // Where every area of the table is; must stay the same for the whole game.
  const areas = (page) =>
    page.evaluate(() => {
      const result = {};
      for (const selector of [".topbar", "#opponents", ".center", ".status", "#me", "#my-hand", ".controls", "#btn-play", "#btn-announce"]) {
        const box = document.querySelector(selector).getBoundingClientRect();
        result[selector] = [box.x, box.y, box.width, box.height].map(Math.round).join(",");
      }
      return { result, scroll: document.documentElement.scrollHeight - window.innerHeight, wide: document.documentElement.scrollWidth - window.innerWidth };
    });

  for (const [name, viewport] of [
    ["smallest phone", { width: 320, height: 568 }],
    ["tablet", { width: 768, height: 1024 }],
  ]) {
    test(`fits on one screen and nothing moves (${name})`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await openPlay(page, byCode.de);
      await page.locator("#setup-form button[type=submit]").click();
      const start = await areas(page);
      expect(start.scroll, "page scrolls").toBeLessThanOrEqual(0);
      expect(start.wide, "page is too wide").toBeLessThanOrEqual(0);
      // The Vorbehalt buttons fit on the felt.
      if (await page.locator("#reserve").isVisible()) {
        const fits = await page.evaluate(() => {
          const box = document.getElementById("reserve");
          return box.scrollHeight <= box.clientHeight;
        });
        expect(fits, "Vorbehalt buttons fit").toBe(true);
      }
      for (let move = 0; move < 12; move++) {
        const what = await waitForYou(page);
        if (what === "result") break;
        if (what === "reserve") await page.locator('#reserve [data-choice="healthy"]').click();
        else {
          const card = page.locator("#my-hand button.playable").first();
          await card.click({ position: { x: 6, y: 20 } });
          await page.locator("#btn-play").click();
        }
        const now = await areas(page);
        expect(now.scroll, `page scrolls after move ${move}`).toBeLessThanOrEqual(0);
        expect(now.result, `layout moved after move ${move}`).toEqual(start.result);
      }
    });
  }
});
