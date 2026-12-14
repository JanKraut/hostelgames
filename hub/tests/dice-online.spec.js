// Browser tests for the Online Dice tool (/online-dice/, /de/wuerfel-online/, /es/dados-online/)
// and the shared core dice module used by "Who goes first?".
// Run: npm run build -- hub && npm test -- hub
import { test, expect, open } from "@hostelgames/core/testing";
import { hubData } from "../lib/data.js";
import site from "../lib/site.js";

const data = hubData(site);
const de = data.languages.find((l) => l.code === "de");
const diceRoute = data.routes.page.diceOnline.find((r) => r.lang.code === "de");
const whoStartsRoute = data.routes.page.whoStarts.find((r) => r.lang.code === "de");

const openDice = (page, query = "") => open(page, diceRoute.lang, `${diceRoute.subpath}${query}`);

const dieValues = (page) =>
  page.locator(".dice-slot .die").evaluateAll((els) => els.map((el) => Number(el.dataset.n)));

test.describe("Online dice (Stufe 1 + 2 + history)", () => {
  test("Stufe 1: count 1–6, roll by button and die tap, sum toggle, aria-live and reload persistence", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page);

    // Default: 1 unrolled die, minus disabled
    await expect(page.locator(".dice-slot")).toHaveCount(1);
    await expect(page.locator('[data-action="count-dec"]')).toBeDisabled();

    // Increase to 3 dice
    await page.locator('[data-action="count-inc"]').click();
    await page.locator('[data-action="count-inc"]').click();
    await expect(page.locator('[data-role="count-val"]')).toHaveText("3");
    await expect(page.locator(".dice-slot")).toHaveCount(3);

    // Roll via main button
    await page.locator('[data-action="roll"]').click();
    const first = await dieValues(page);
    expect(first).toHaveLength(3);
    for (const n of first) expect(n).toBeGreaterThanOrEqual(1);
    for (const n of first) expect(n).toBeLessThanOrEqual(6);

    const sum = first.reduce((a, b) => a + b, 0);
    await expect(page.locator('[data-role="sum"]')).toContainText(String(sum));
    await expect(page.locator('[data-role="live"]')).toContainText(`${first.join(", ")} – Summe ${sum}`);

    // Toggle sum off and back on
    await page.locator('[data-toggle="showSum"]').click();
    await expect(page.locator('[data-role="sum"]')).toBeHidden();
    await page.locator('[data-toggle="showSum"]').click();
    await expect(page.locator('[data-role="sum"]')).toBeVisible();

    // Roll by tapping a die (hold mode is off)
    await page.locator(".dice-slot").first().click();
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(2);

    // Reload preserves count and last throw
    const beforeReload = await dieValues(page);
    await page.reload();
    await expect(page.locator('[data-role="count-val"]')).toHaveText("3");
    expect(await dieValues(page)).toEqual(beforeReload);
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(2);

    // Cap at 6 dice
    await page.locator('[data-action="count-inc"]').click();
    await page.locator('[data-action="count-inc"]').click();
    await page.locator('[data-action="count-inc"]').click();
    await expect(page.locator('[data-role="count-val"]')).toHaveText("6");
    await expect(page.locator('[data-action="count-inc"]')).toBeDisabled();
  });

  test("Stufe 2: Kniffel preset, hold dice, 3-roll limit and Next player reset", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page);

    await page.locator('[data-preset="kniffel"]').click();
    await expect(page.locator('[data-preset="kniffel"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".dice-slot")).toHaveCount(5);
    await expect(page.locator('[data-toggle="hold"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-role="rolls-val"]')).toHaveText("3");
    await expect(page.locator('[data-role="counter"]')).toHaveText("3 Würfe pro Zug");

    // Roll 1
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator('[data-role="counter"]')).toHaveText("Wurf 1 von 3");
    const r1 = await dieValues(page);

    // Hold dice 0 and 2
    await page.locator(".dice-slot").nth(0).click();
    await page.locator(".dice-slot").nth(2).click();
    await expect(page.locator(".dice-slot").nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".dice-slot").nth(0).locator(".die")).toHaveClass(/\bheld\b/);

    // Roll 2: held dice must keep their exact values
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator('[data-role="counter"]')).toHaveText("Wurf 2 von 3");
    const r2 = await dieValues(page);
    expect(r2[0]).toBe(r1[0]);
    expect(r2[2]).toBe(r1[2]);
    // Hold mode: partial throws of a turn stay out of the history
    await expect(page.locator('[data-role="history"]')).toBeHidden();

    // Holding all remaining dice disables Roll until one is released
    await page.locator(".dice-slot").nth(1).click();
    await page.locator(".dice-slot").nth(3).click();
    await page.locator(".dice-slot").nth(4).click();
    await expect(page.locator('[data-action="roll"]')).toBeDisabled();
    await page.locator(".dice-slot").nth(4).click();
    await expect(page.locator('[data-action="roll"]')).toBeEnabled();

    // Roll 3 exhausts the turn
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator('[data-role="counter"]')).toHaveText("Alle 3 Würfe verbraucht");
    await expect(page.locator('[data-action="roll"]')).toBeDisabled();
    // The final throw of the turn is logged once, also after "Next player"
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(1);

    // Next player resets counter and holds
    await page.locator('[data-action="next"]').click();
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(1);
    await expect(page.locator('[data-role="counter"]')).toHaveText("3 Würfe pro Zug");
    await expect(page.locator('[data-action="roll"]')).toBeEnabled();
    await expect(page.locator(".dice-slot .die.held")).toHaveCount(0);
  });

  test("Stufe 2: Mäxchen cup mode (covered roll, hold-to-peek, reveal for all, no history leak)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page);

    await page.locator('[data-preset="maexchen"]').click();
    await expect(page.locator('[data-role="count-val"]')).toHaveText("2");
    await expect(page.locator('[data-toggle="hidden"]')).toHaveAttribute("aria-pressed", "true");
    // Mäxchen reads the dice as a number (6 and 5 = 65), so the preset hides the sum
    await expect(page.locator('[data-toggle="showSum"]')).toHaveAttribute("aria-pressed", "false");

    // Roll under the cup: dice and sum stay hidden, history stays empty; "Peek" becomes the main button
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator('[data-action="roll"]')).toHaveClass(/wgf-btn-2/);
    await expect(page.locator('[data-action="peek"]')).not.toHaveClass(/wgf-btn-2/);
    await expect(page.locator('[data-role="hint"]')).toHaveText("„Nachsehen“ gedrückt halten zum Anschauen, dann Handy weitergeben.");
    await expect(page.locator('[data-role="cup"]')).toBeVisible();
    await expect(page.locator('[data-role="slots"]')).toBeHidden();
    await expect(page.locator('[data-role="sum"]')).toBeHidden();
    await expect(page.locator('[data-role="history"]')).toBeHidden();

    // Press and hold peek button: dice become visible while held, re-cover on release, still not in history
    const peek = page.locator('[data-action="peek"]');
    await expect(peek).toBeVisible();
    await peek.dispatchEvent("pointerdown", { pointerId: 1 });
    await expect(page.locator('[data-role="slots"]')).toBeVisible();
    await expect(page.locator('[data-role="cup"]')).toBeHidden();
    await expect(page.locator('[data-role="sum"]')).toBeHidden();
    await expect(page.locator('[data-role="history"]')).toBeHidden();

    await peek.dispatchEvent("pointerup", { pointerId: 1 });
    await expect(page.locator('[data-role="cup"]')).toBeVisible();
    await expect(page.locator('[data-role="slots"]')).toBeHidden();
    await expect(page.locator('[data-role="history"]')).toBeHidden();

    // Show all: reveals dice permanently and logs the roll to history once
    await page.locator('[data-action="reveal"]').click();
    await expect(page.locator('[data-role="slots"]')).toBeVisible();
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(1);

    // Covering and revealing the same roll again does not duplicate it in history
    await page.locator('[data-action="reveal"]').click();
    await expect(page.locator('[data-role="cup"]')).toBeVisible();
    await page.locator('[data-action="reveal"]').click();
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(1);
  });

  test("Stufe 2: deep link ?game=kniffel applies preset and preserves an active roll on reload", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page, "?game=kniffel");

    await expect(page.locator('[data-preset="kniffel"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-role="count-val"]')).toHaveText("5");
    await expect(page.locator('[data-toggle="hold"]')).toHaveAttribute("aria-pressed", "true");

    await page.locator('[data-action="roll"]').click();
    await page.locator(".dice-slot").nth(1).click();
    const rolled = await dieValues(page);

    // Reloading the same ?game=kniffel URL must keep the active roll and held die
    await page.reload();
    expect(await dieValues(page)).toEqual(rolled);
    await expect(page.locator(".dice-slot").nth(1)).toHaveAttribute("aria-pressed", "true");

    // Opening with a different game preset (?game=maexchen) switches to that game
    await openDice(page, "?game=maexchen");
    await expect(page.locator('[data-preset="maexchen"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-role="count-val"]')).toHaveText("2");
    await expect(page.locator('[data-toggle="hidden"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("Stufe 3 history: keeps last 10 rolls newest first and clears cleanly", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page);

    await page.locator('[data-action="count-inc"]').click(); // 2 dice
    for (let i = 0; i < 12; i++) {
      await page.locator('[data-action="roll"]').click();
    }
    const items = page.locator('[data-role="history"] > li');
    await expect(items).toHaveCount(10);

    // Newest entry at the top matches the current dice on the tray
    const current = await dieValues(page);
    const newest = await items.first().locator(".die").evaluateAll((els) => els.map((el) => Number(el.dataset.n)));
    expect(newest).toEqual(current);

    // Clear history
    await page.locator('[data-action="clear-history"]').click();
    await expect(page.locator('[data-role="history"]')).toBeHidden();
    await expect(page.locator('[data-role="history-empty"]')).toBeVisible();
  });

  test("screen stays on only from the first roll (not while just reading the page)", async ({ page }) => {
    await page.addInitScript(() => {
      window.__wakeLocks = 0;
      Object.defineProperty(navigator, "wakeLock", {
        value: {
          request: async () => {
            window.__wakeLocks += 1;
            return { release: async () => {}, addEventListener: () => {} };
          },
        },
      });
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDice(page);
    await expect(page.locator('[data-action="roll"]')).toBeEnabled();
    expect(await page.evaluate(() => window.__wakeLocks)).toBe(0);
    await page.locator('[data-action="roll"]').click();
    await expect.poll(() => page.evaluate(() => window.__wakeLocks)).toBe(1);
  });

  test("animation completes cleanly without reduced motion", async ({ page }) => {
    await openDice(page);
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator('[data-role="sum"]')).toBeVisible();
    await expect(page.locator('[data-role="history"] > li')).toHaveCount(1);
  });

  test("Who goes first? dice mode still works with shared core dice module", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, de, whoStartsRoute.subpath);
    await page.locator('.wgf-mode[data-mode="dice"]').click();
    await page.locator('[data-action="roll"]').click();
    await expect(page.locator(".wgf-round .die").first()).toBeVisible();
    await expect(page.locator(".wgf-dicewinner")).toContainText("fängt an!");
  });
});
