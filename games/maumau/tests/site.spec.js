// What is special about Mau-Mau. Head, menus, links, share box, narrow phones, tabs, fact sheet,
// FAQ, language redirect and 404 are tested for every game in @hostelgames/core/testing, and so are
// the headings, the section bar, FAQ, variants and mistakes (counted from the texts).
import { test, expect, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

siteTests({ languages, site });

for (const lang of languages) {
  test(`${lang.code}: rules page with its header, sections, special cards and points`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator("#setup h2")).toHaveText(lang.t.rules.setupH);
    await expect(page.locator("#special h2")).toHaveText(lang.t.rules.spH);
    // What fits on the nine of spades: three yes, one no.
    await expect(page.locator(".check .ck-yes")).toHaveCount(3);
    await expect(page.locator(".check .ck-no")).toHaveCount(1);
    // Special cards 7, 8 and jack; Mau and Mau-Mau; points for all eight ranks.
    await expect(page.locator(".rulecard h3")).toHaveText([lang.t.rules.sp7H, lang.t.rules.sp8H, lang.t.rules.spjH]);
    await expect(page.locator(".call-word")).toHaveText([lang.t.rules.mauWord1, lang.t.rules.mauWord2]);
    await expect(page.locator(".points li")).toHaveCount(8);
    await expect(page.locator(".hero #factsheet .fs-cards .card")).toHaveCount(2);
  });

  test(`${lang.code}: strategy page with hand example, specials and sections`, async ({ page }) => {
    await open(page, lang, "strategy/");
    await expect(page.locator(".fig-scene .sc-zone").nth(1).locator(".card")).toHaveCount(4);
    await expect(page.locator("#specials .rulecard")).toHaveCount(3);
  });

  test(`${lang.code}: quick start page with specials, Mau calls and points`, async ({ page }) => {
    await open(page, lang, "quickstart/");
    await expect(page.locator(".ch-specials li")).toHaveCount(3);
    await expect(page.locator(".ch-rows li")).toHaveCount(2);
    await expect(page.locator(".ch-vals li")).toHaveCount(8);
  });
}
