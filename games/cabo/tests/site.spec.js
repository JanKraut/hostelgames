// What is special about Cabo. Head, menus, links, share box, narrow phones, tabs, fact sheet,
// FAQ, language redirect and 404 are tested for every game in @hostelgames/core/testing, and so are
// the headings, the section bar, FAQ, variants and mistakes (counted from the texts).
import { test, expect, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

siteTests({ languages, site });

for (const lang of languages) {
  test(`${lang.code}: rules page with its header and all sections`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".hero #factsheet .fs-cards .card")).toHaveCount(2);
  });

  test(`${lang.code}: strategy page with memory graphic, powers and sections`, async ({ page }) => {
    await open(page, lang, "strategy/");
    await expect(page.locator(".memvis .mv-panel")).toHaveCount(2);
    await expect(page.locator("#powers .sp")).toHaveCount(4);
  });

  test(`${lang.code}: quick start page with values, powers and Cabo summary`, async ({ page }) => {
    await open(page, lang, "quickstart/");
    await expect(page.locator(".ch-vals li")).toHaveCount(6);
    await expect(page.locator(".ch-powers li")).toHaveCount(4);
    await expect(page.locator(".ch-rows li")).toHaveCount(3);
  });
}
