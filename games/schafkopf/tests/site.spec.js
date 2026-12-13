// What is special about Schafkopf. Head, menus, links, share box, narrow phones, fact sheet,
// FAQ, language redirect and 404 are tested for every game in @hostelgames/core/testing, and so are
// the headings, the section bar, FAQ, variants and mistakes (counted from the texts).
import { test, expect, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

siteTests({ languages, site });

/** The 14 trumps of the Sauspiel from the top, as rank letter + "bav-<suit>": 4 Ober, 4 Unter, 6 Herz. */
const SUITS = ["eichel", "gras", "herz", "schellen"];
const TRUMPS = (r) => [
  ...SUITS.map((s) => `${r.rO}bav-${s}`),
  ...SUITS.map((s) => `${r.rU}bav-${s}`),
  ...[r.rA, "10", r.rK, "9", "8", "7"].map((rank) => `${rank}bav-herz`),
];

for (const lang of languages) {
  const r = lang.t.rules;

  test(`${lang.code}: rules page with its header and all sections`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator("#setup h2")).toHaveText(r.setupH);
    await expect(page.locator("#trumps h2")).toHaveText(r.trH);
    await expect(page.locator(".hero #factsheet .fs-cards .card")).toHaveCount(2);
  });

  test(`${lang.code}: four suits, the 14 trumps in order, card points add up to 120`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".suits li")).toHaveCount(4);
    await expect(page.locator(".suits .suit .bav")).toHaveCount(4);
    // Rank letter and Bavarian suit (drawn: class bav-<suit>) of each card.
    const trumps = await page.locator(".trumps .card .c").evaluateAll((all) => all.map((c) => c.textContent + c.querySelector(".bav").classList[1]));
    expect(trumps).toEqual(TRUMPS(r));
    await expect(page.locator(".hero .fan .card")).toHaveCount(4);
    // One card of each rank, four cards of each rank in the pack: 4 × (11 + 10 + 4 + 3 + 2) = 120.
    const points = await page.locator(".points b").allTextContents();
    expect(points.map(Number).reduce((a, b) => a + b, 0) * 4).toBe(120);
    await expect(page.locator("#games .rulecard h3")).toHaveText([r.gm_sauH, r.gm_wenzH, r.gm_soloH]);
    // Example trick: four cards, the last one (Unter) wins.
    await expect(page.locator(".trick li")).toHaveCount(4);
    await expect(page.locator(".trick li.tr-win .tr-who")).toHaveText(r.pD);
    await expect(page.locator(".tariff tbody tr")).toHaveCount(5);
  });
}

for (const lang of languages) {
  const r = lang.t.rules;

  test(`${lang.code}: strategy page with example hands and all sections`, async ({ page }) => {
    await open(page, lang, "strategy/");
    // Three example hands of eight cards each.
    await expect(page.locator(".hands .hand")).toHaveCount(3);
    for (const hand of await page.locator(".hand .hand-cards").all()) await expect(hand.locator(".card")).toHaveCount(8);
    await expect(page.locator("#wenz-solo .rulecard")).toHaveCount(4);
  });

  test(`${lang.code}: quick start page with the 14 trumps, card points and games`, async ({ page }) => {
    await open(page, lang, "quickstart/");
    const trumps = await page.locator(".ch-trumps .ch-card").evaluateAll((all) => all.map((c) => c.textContent + c.querySelector(".bav").classList[1]));
    expect(trumps).toEqual(TRUMPS(r));
    await expect(page.locator(".ch-vals li")).toHaveCount(6);
    await expect(page.locator(".ch-rows li")).toHaveCount(6);
  });
}
