// What is special about Kniffel. Head, menus, links, share box, narrow phones, tabs, fact sheet,
// FAQ, language redirect, 404 and basic quiz interaction are tested for every game in
// @hostelgames/core/testing.
import { test, expect, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";

const byCode = Object.fromEntries(languages.map((lang) => [lang.code, lang]));

siteTests({ languages, site, quiz: ["rules", "quickstart"] });

// Alle Abschnitte der Regelseite, in der Reihenfolge der Abschnittsnavigation.
const SECTIONS = ["setup", "how-to-play", "upper", "lower", "scoring", "variants", "faq", "practice"];

for (const lang of languages) {
  test(`${lang.code}: rules page with its header and all sections`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".hero h1")).toContainText(lang.t.rules.h1);
    await expect(page.locator(".hero h1 .h1-sub")).toHaveText(lang.t.rules.h1sub);
    for (const id of SECTIONS) await expect(page.locator(`main section#${id} h2`)).toBeVisible();
    const nav = await page.locator(".secnav a").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(nav).toEqual(SECTIONS.map((id) => `#${id}`));
    await expect(page.locator(".hero #factsheet .fs-dice .die")).toHaveCount(5);
  });

  test(`${lang.code}: dice show the right number of pips`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".upper li")).toHaveCount(6);
    await expect(page.locator(".boxes .box")).toHaveCount(7);
    const dice = await page.locator(".die").evaluateAll((all) => all.map((d) => [Number(d.dataset.n), d.querySelectorAll("i.p").length]));
    expect(dice.length).toBeGreaterThan(20);
    for (const [n, pips] of dice) expect(pips).toBe(n);
  });
}

test.describe("practice quiz rules", () => {
  // Independent implementation of the six lower-section Kniffel rules.
  function countsOf(dice) {
    const m = new Map();
    for (const d of dice) m.set(d, (m.get(d) ?? 0) + 1);
    return [...m.values()].sort((a, b) => a - b);
  }

  function maxRun(dice) {
    const uniq = [...new Set(dice)].sort((a, b) => a - b);
    let best = 1;
    let cur = 1;
    for (let i = 1; i < uniq.length; i++) {
      cur = uniq[i] === uniq[i - 1] + 1 ? cur + 1 : 1;
      if (cur > best) best = cur;
    }
    return best;
  }

  function allowed(dice, box) {
    const freq = countsOf(dice);
    const top = freq[freq.length - 1];
    const run = maxRun(dice);
    if (box === "three") return top >= 3;
    if (box === "four") return top >= 4;
    if (box === "full") return freq.length === 2 && freq[0] === 2 && freq[1] === 3;
    if (box === "small") return run >= 4;
    if (box === "large") return run === 5;
    if (box === "kniffel") return top === 5;
    throw new Error(`Unknown box ${box}`);
  }

  test("judges rolls by Kniffel rules and counts the score", async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 7;
      Math.random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    });
    const lang = byCode.en;
    await open(page, lang);
    await expect(page.locator("#score")).toHaveText("0 of 0 correct");

    const seenBoxes = new Set();
    const rounds = 30;
    for (let round = 1; round <= rounds; round++) {
      const dice = await page.locator("#quizDice .die").evaluateAll((all) => all.map((d) => Number(d.dataset.n)));
      expect(dice).toHaveLength(5);
      const box = await page.locator("#quizBox").getAttribute("data-box");
      seenBoxes.add(box);
      const answer = allowed(dice, box) ? "Yes" : "No";
      await page.getByRole("button", { name: answer, exact: true }).click();
      await expect(page.locator("#fb .ok"), `${dice.join("-")} for ${box}`).toHaveText(lang.t.quiz.right.trim());
      await expect(page.locator("#score")).toHaveText(`${round} of ${round} correct`);
      await page.getByRole("button", { name: lang.t.quiz.next }).click();
    }

    for (const box of ["three", "four", "full", "small", "large", "kniffel"]) {
      expect(seenBoxes, `should cover ${box}`).toContain(box);
    }

    // Wrong answer is marked wrong.
    const dice = await page.locator("#quizDice .die").evaluateAll((all) => all.map((d) => Number(d.dataset.n)));
    const box = await page.locator("#quizBox").getAttribute("data-box");
    await page.getByRole("button", { name: allowed(dice, box) ? "No" : "Yes", exact: true }).click();
    await expect(page.locator("#fb .ko")).toBeVisible();
    await expect(page.locator("#score")).toHaveText(`${rounds} of ${rounds + 1} correct`);
  });

  test("German rules & quickstart headings and localized feedback", async ({ page }) => {
    const de = byCode.de;
    await open(page, de);
    await expect(page.locator("#practice h2")).toHaveText(de.t.quiz.h);
    await expect(page.locator("#score")).toHaveText("0 von 0 richtig");
    await page.locator("#btns .yes").click();
    await expect(page.locator("#fb")).toContainText(/Richtig!|Nicht ganz\./);

    await open(page, de, "quickstart/");
    await expect(page.locator("#practice h2")).toHaveText(de.t.quick.tryH);
    await expect(page.locator("#quizDice .die")).toHaveCount(5);
  });
});
