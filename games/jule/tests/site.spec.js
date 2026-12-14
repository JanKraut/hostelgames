// What is special about Jule. Head, menus, links, share box, narrow phones, tabs, fact sheet,
// FAQ, language redirect and 404 are tested for every game in @hostelgames/core/testing, and so are
// the headings, the section bar, FAQ, variants and mistakes (counted from the texts).
import { test, expect, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

siteTests({ languages, site });

for (const lang of languages) {
  test(`${lang.code}: rules page with its header and all sections`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".hero #factsheet .fs-dice .die")).toHaveCount(1);
  });

  test(`${lang.code}: dice 1 to 6 in the header, example round and the sheet`, async ({ page }) => {
    await open(page, lang);
    const faces = await page.locator(".hero .throw .die").evaluateAll((all) => all.map((d) => d.dataset.n));
    expect(faces).toEqual(["1", "2", "3", "4", "5", "6"]);
    await expect(page.locator("#how-to-play .steps li")).toHaveCount(3);
    await expect(page.locator("#how-to-play .roll")).toHaveCount(4);
    await expect(page.locator("#how-to-play .roll.hit")).toHaveCount(2);
    await expect(page.locator(".jsheet .js-nums").first().locator("li.done")).toHaveCount(6);
    await expect(page.locator(".jsheet li.struck")).toHaveCount(2);
    await expect(page.locator(".jsheet li.next")).toHaveText("4");
    await expect(page.locator("#silent .rules li")).toHaveCount(3);
  });

  test(`${lang.code}: strategy page with odds, dice and Silent Jule tactics`, async ({ page }) => {
    const s = lang.t.strategy;
    await open(page, lang, "strategy/");
    await expect(page.locator(".odds li")).toHaveCount(s.odds.length);
    await expect(page.locator(".odds .die.open").first()).toBeVisible();
    // Every die shows as many pips as its number (open dice: none).
    const dicePips = await page.locator(".die").evaluateAll((all) => all.map((d) => [Number(d.dataset.n), d.querySelectorAll("i.p").length]));
    for (const [n, pips] of dicePips) expect(pips).toBe(n);
  });

  test(`${lang.code}: quick start page with way there, way back and Silent Jule`, async ({ page }) => {
    await open(page, lang, "quickstart/");
    await expect(page.locator(".ch-path .die")).toHaveCount(12);
  });
}

test("play page: start, roll, bots take their turn, game over with ranking", async ({ page }) => {
  // Without motion the bots are quick. Dice in a fixed cycle 1 2 3 4 5 6 6 (odd length, so with two
  // players each sees every number): the game ends after a few dozen rolls.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    let i = 0;
    Math.random = () => (Math.min(i++ % 7, 5) + 0.5) / 6;
  });
  const de = languages.find((l) => l.code === "de");
  await open(page, de, "play/");
  await page.locator('#setup-form input[name="bots"][value="1"]').check({ force: true });
  await page.locator("#setup-form button[type=submit]").click();
  await expect(page.locator("#sheets .sheet")).toHaveCount(2);
  await expect(page.locator("#sheets .sheet.you")).toHaveCount(1);

  // Roll whenever it is your turn until the game is over.
  const over = page.locator("#over");
  for (let n = 0; n < 400 && !(await over.isVisible()); n++) {
    const roll = page.locator("#btn-roll");
    if (await roll.isEnabled()) await roll.click();
    else await page.waitForTimeout(40);
  }
  await expect(over).toBeVisible();
  await expect(page.locator("#ranking li")).toHaveCount(2);
  await expect(page.locator("#btn-again")).toHaveText(de.t.game.again);
  await expect(page.locator("#sheets .sheet.won")).toHaveCount(1);
  await expect(page.locator(".statsbox table.stats").first()).toBeAttached();
});
