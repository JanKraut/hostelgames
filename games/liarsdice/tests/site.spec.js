// What is special about Liar’s Dice: the bids, the example round and the odds. Head, menus, links, share box, narrow phones,
// tabs, fact sheet, section bar, FAQ, variants, steps, quiz, language redirect and 404 are tested for every game in
// @hostelgames/core/testing.
import { expect, open, siteTests, test } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";
import { chance, isHigher, matches } from "../bids.js";
import { EXAMPLE, LAST_BID, RAISES } from "../figures.js";

siteTests({ languages, site });

test("the pictures follow the rules", () => {
  for (const [count, face, ok] of RAISES) expect(isHigher([count, face], LAST_BID), `${count} × ${face}`).toBe(ok);
  // "Exactly as many" is the point of the example round.
  const [count, face] = EXAMPLE.bid;
  expect(EXAMPLE.hands.flat().filter((die) => matches(die, face))).toHaveLength(count);
});

test("the odds are right, also those in the texts", () => {
  // Every throw of up to six dice counted out.
  for (const dice of [1, 3, 6]) {
    for (let need = 0; need <= dice; need++) {
      let hits = 0;
      for (let i = 0; i < 6 ** dice; i++) {
        let n = i;
        let found = 0;
        for (let d = 0; d < dice; d++, n = Math.floor(n / 6)) if (matches((n % 6) + 1, 5)) found++;
        if (found >= need) hits++;
      }
      expect(chance(need, dice), `${need} of ${dice}`).toBeCloseTo(hits / 6 ** dice, 10);
    }
  }
  for (const { t } of languages) expect(t.strategy.oddsP).toContain(t.strategy.oddsPct.replace("{n}", String(Math.round(chance(4, 15) * 100))));
});

for (const lang of languages) {
  test(`${lang.code}: bids and example round`, async ({ page }) => {
    await open(page, lang);
    const bids = page.locator("#raise .ld-raise li");
    await expect(bids).toHaveCount(RAISES.length);
    for (const [i, [, , ok]] of RAISES.entries()) {
      await expect(bids.nth(i)).toContainText(lang.t.rules.raises[i]);
      await expect(bids.nth(i).getByRole("img", { name: ok ? lang.t.rules.raiseOk : lang.t.rules.raiseNo, exact: true })).toBeVisible();
    }
    await expect(page.locator("#doubt .die.held")).toHaveCount(EXAMPLE.bid[0]);
    // All five dice of a hand stay in one row, on phones too.
    for (const row of await page.locator("#doubt .dicerow").all()) {
      const tops = await row.locator(".die").evaluateAll((dice) => dice.map((die) => die.getBoundingClientRect().top));
      expect(new Set(tops.map(Math.round)).size).toBe(1);
    }
    await open(page, lang, "strategy/");
    await expect(page.locator("#odds tbody tr")).toHaveCount(7);
  });
}
