// What is special about Never Have I Ever: the card deck and the lists of questions. Head, menus, links, share box,
// narrow phones, tabs, fact sheet, section bar, FAQ, variants, steps, language redirect and 404 are tested for every
// game in @hostelgames/core/testing.
import { expect, open, siteTests, test } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";
import { TOPICS } from "../figures.js";

siteTests({ languages, site });

const list = (t, ids) => ids.flatMap((id) => t.questions[id].list);
const cardText = (page) => page.locator(".deck-text b");

for (const lang of languages) {
  const q = lang.t.questions;

  test(`${lang.code}: every question once, the numbers in the texts are right`, async ({ page }) => {
    const all = list(lang.t, [...TOPICS.rules, ...TOPICS.adults]);
    expect(new Set(all).size, "no question twice").toBe(all.length);
    for (const text of all) expect(text, "goes on after “Never have I ever …”, no full stop").not.toMatch(/[.!?…]$/);
    for (const [name, sub, text] of [["rules", "", lang.t.rules.h1sub], ["adults", "adults/", lang.t.adults.h1sub]]) {
      const count = list(lang.t, TOPICS[name]).length;
      expect(text).toContain(`${count} `);
      await open(page, lang, sub);
      await expect(page.locator("#questions .qs li")).toHaveCount(count);
      await expect(page.locator("#questions h2")).toContainText(String(count));
    }
  });

  test(`${lang.code}: adult questions only on their own page`, async ({ page }) => {
    await open(page, lang);
    const html = await page.content();
    for (const text of list(lang.t, TOPICS.adults)) expect(html).not.toContain(text);
    // There, the other topics can be added.
    await open(page, lang, "adults/");
    await expect(page.locator(".deck-topics input")).toHaveCount(TOPICS.rules.length + TOPICS.adults.length);
    await expect(page.locator(".deck-topics input:checked")).toHaveCount(TOPICS.adults.length);
  });

  test(`${lang.code}: draws cards of the chosen topic, back and forth`, async ({ page }) => {
    await open(page, lang);
    await expect(page.locator(".deck-count")).toHaveText(lang.t.deck.count.replace("{n}", "1").replace("{total}", String(list(lang.t, TOPICS.rules).length)));
    await page.locator('.qdraw[data-topic="epic"]').click();
    const epic = q.epic.list.map((text) => `${text}.`);
    const seen = [];
    for (let i = 0; i < epic.length; i++) {
      await expect(page.locator(".deck-topic")).toHaveText(q.epic.name);
      seen.push(await cardText(page).innerText());
      if (i + 1 < epic.length) await page.locator(".deck-next").click();
    }
    expect([...seen].sort(), "every card of the topic exactly once").toEqual([...epic].sort());
    await page.locator(".deck-back").click();
    await expect(cardText(page)).toHaveText(seen.at(-2));
    await expect(page.locator(".deck-sum")).toContainText(q.epic.name);
  });
}

test("settings and own cards stay after a reload, own cards are plain text", async ({ page }) => {
  const lang = languages[0];
  await open(page, lang);
  await page.locator(".deck-opts summary").click();
  for (const id of TOPICS.rules.filter((id) => id !== "mild")) await page.locator(`.deck-topics input[value="${id}"]`).uncheck({ force: true });
  await page.locator('.deck-mode input[value="finger"]').check({ force: true });
  await expect(page.locator(".deck-hint")).toHaveText(lang.t.deck.finger);
  await page.locator("#deck-own").fill("Never have I ever … <b>won</b> a card game.");
  await page.locator('.deck-own button[type="submit"]').click();
  await expect(page.locator(".deck-msg")).toHaveText(lang.t.deck.ownOk);

  await page.reload();
  await expect(page.locator(".deck-hint")).toHaveText(lang.t.deck.finger);
  await expect(page.locator(".deck-topics input:checked")).toHaveCount(1);
  const total = lang.t.questions.mild.list.length + 1;
  await expect(page.locator(".deck-count")).toHaveText(lang.t.deck.count.replace("{n}", "1").replace("{total}", String(total)));
  const texts = [];
  for (let i = 0; i < total; i++) {
    texts.push(await cardText(page).innerText());
    if (i + 1 < total) await page.locator(".deck-next").click();
  }
  expect(texts).toContain("<b>won</b> a card game.");

  // The last topic cannot be switched off; own cards can be deleted.
  await page.locator(".deck-opts summary").click();
  await page.locator('.deck-topics input[value="mild"]').click({ force: true });
  await expect(page.locator(".deck-topics input:checked")).toHaveCount(1);
  await page.locator(".deck-clear").click();
  await expect(page.locator(".deck-clear")).toBeHidden();
  await expect(page.locator(".deck-count")).toHaveText(lang.t.deck.count.replace("{n}", "1").replace("{total}", String(total - 1)));
});

test("own cards written on the adults page stay there, those of the page for everyone show on both", async ({ page }) => {
  const lang = languages[0];
  const write = async (text) => {
    await page.locator(".deck-opts summary").click();
    await page.locator("#deck-own").fill(text);
    await page.locator('.deck-own button[type="submit"]').click();
  };
  // Every card of the deck, seen by drawing to the end.
  const drawAll = () =>
    page.evaluate(() => {
      const texts = [];
      do {
        texts.push(document.querySelector(".deck-text b").textContent);
        document.querySelector(".deck-next").click();
      } while (!document.querySelector(".deck-back").disabled);
      return texts;
    });
  await open(page, lang, "adults/");
  await write("written after midnight");
  await open(page, lang);
  await expect(page.locator(".deck-clear")).toBeHidden();
  await write("written at dinner");
  const everyone = await drawAll();
  expect(everyone).toContain("written at dinner.");
  expect(everyone).not.toContain("written after midnight.");

  await open(page, lang, "adults/");
  const adults = await drawAll();
  expect(adults).toContain("written at dinner.");
  expect(adults).toContain("written after midnight.");
  // Deleting there deletes every own card that page shows.
  await page.locator(".deck-opts summary").click();
  await page.locator(".deck-clear").click();
  await page.reload();
  await expect(page.locator(".deck-clear")).toBeHidden();
  await open(page, lang);
  expect(await drawAll()).not.toContain("written at dinner.");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("one card, no buttons, every question in the lists", async ({ page }) => {
    const lang = languages[0];
    await open(page, lang);
    await expect(cardText(page)).toHaveText(`${lang.t.questions.mild.list[0]}.`);
    await expect(page.locator(".deck-next")).toBeHidden();
    await expect(page.locator(".qdraw").first()).toBeHidden();
    await expect(page.locator("#questions .qs li")).toHaveCount(list(lang.t, TOPICS.rules).length);
  });
});
