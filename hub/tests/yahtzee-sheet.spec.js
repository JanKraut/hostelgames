// Browser tests for the Yahtzee score sheet of the hub (/yahtzee-score-sheet/, /de/yahtzee-block/ …):
// the core's dice score sheet plus the Yahtzee bonus.
// Run: npm run build -- hub && npm test -- hub
import { test, expect, open } from "@hostelgames/core/testing";
import { hubData } from "../lib/data.js";
import site from "../lib/site.js";

const data = hubData(site);
const routes = data.routes.page.yahtzeeSheet;

const cell = (page, id, player = 0) => page.locator(`#sheet-table [data-cell="${player}-${id}"]`);
const total = (page) => page.locator("#sheet-table tr.sheet-total td").first();
const dialog = (page) => page.locator("#sheet-dialog");

async function start(page, route) {
  await open(page, route.lang, route.subpath);
  await page.getByRole("button", { name: route.lang.t.sheet.start }).click();
  await expect(page.locator("#sheet-game")).toBeVisible();
}

for (const route of routes) {
  const t = route.lang.t.yahtzeeSheet;

  test(`${route.lang.code}: page with its own texts and the field names`, async ({ page }) => {
    await start(page, route);
    await expect(page.locator(".hero h1")).toHaveText(t.h1);
    for (const label of Object.values(t.fields)) await expect(page.locator("#sheet-table")).toContainText(label);
    await expect(page.locator("#sheet-table")).toContainText(t.sheet.extraBonus);
    expect(await page.locator("body").innerText()).not.toMatch(/undefined|\[object|\{n\}|\{points\}/);
  });
}

test("listed on the page Online score sheets, with the dice games", async ({ page }) => {
  for (const route of routes) {
    const overview = data.routes.page.sheets.find((r) => r.lang.code === route.lang.code);
    await open(page, overview.lang, overview.subpath);
    const tile = page.locator("#dice a.game", { hasText: "Yahtzee" });
    await expect(tile).toHaveAttribute("href", new RegExp(`${route.path}$`));
  }
});

test("Yahtzee bonus: only with 50 in the Yahtzee box, adds to the totals, undo, saved", async ({ page }) => {
  const route = routes.find((r) => r.lang.code === "de");
  const s = route.lang.t.yahtzeeSheet.sheet;
  await start(page, route);
  await expect(cell(page, "extra")).toHaveCount(0);

  await cell(page, "kniffel").click();
  await dialog(page).locator("button.sheet-primary").click();
  await expect(total(page)).toHaveText("50");

  await cell(page, "extra").click();
  await dialog(page).locator("button.sheet-primary").click();
  await expect(cell(page, "extra")).toHaveText("100");
  await expect(total(page)).toHaveText("150");

  await cell(page, "extra").click();
  await dialog(page).locator("button.sheet-primary").click();
  await expect(total(page)).toHaveText("250");
  await page.locator("#sheet-undo").click();
  await expect(total(page)).toHaveText("150");

  await page.reload();
  await expect(cell(page, "extra")).toHaveText("100");

  // Striking the Yahtzee box takes the bonus out of the totals again.
  await cell(page, "kniffel").click();
  await dialog(page).locator("button", { hasText: s.strike }).click();
  await expect(cell(page, "extra")).toHaveCount(0);
  await expect(total(page)).toHaveText("0");
});
