// What is special about Shithead. Head, menus, flags, external links, asset versioning, QR popup,
// footer, self-contained assets/icons/manifest, offline smoke test, without-JS, narrow phones,
// tabs, fact sheet, FAQ, language redirect, 404, structured data and basic quiz interaction are
// tested for every game in @hostelgames/core/testing.
import { test, expect, pathOf, open, siteTests } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";
const byCode = Object.fromEntries(languages.map((lang) => [lang.code, lang]));

test.describe("every language page", () => {
  for (const lang of languages) {
    test(`${lang.code} renders its own texts`, async ({ page }) => {
      await open(page, lang);

      await expect(page.locator("main h2").first()).toHaveText(lang.t.rules.setupH);
      await expect(page.locator(".hero h1")).toHaveText(`${lang.t.rules.h1} ${lang.t.rules.h1sub}`);
      await expect(page.locator("#cheat-sheet")).toHaveCount(0);
      await expect(page.locator(".pagetabs a[aria-current=page]")).toHaveText(lang.t.pgRules);

      // Placeholders of the quiz texts are filled in.
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(/\{(mine|top|right|total)\}/);
    });
  }
});

// Strategy and quick start: one page each per language, linked by the tabs at the top.
const SUBPAGES = [
  { sub: "strategy/", tab: (t) => t.pgStrategy, check: () => "#swap .swapex" },
  { sub: "quickstart/", tab: (t) => t.pgQuick, check: () => "#cheat-sheet h2" },
];

test.describe("strategy and quick start pages", () => {
  for (const lang of languages) {
    for (const { sub, tab, check } of SUBPAGES) {
      test(`${lang.code} ${sub} shows its own content`, async ({ page }) => {
        await open(page, lang, sub);
        await expect(page.locator(check(lang.t)).first()).toBeVisible();
        await expect(page.locator(".pagetabs a[aria-current=page]")).toHaveText(tab(lang.t));
      });
    }
  }

  test("fact sheet in the rules header and quick start specials", async ({ page }) => {
    await open(page, byCode.de);
    await expect(page.locator(".hero #factsheet .fs-scale")).toHaveCount(3);
    await expect(page.locator("#special-cards .sp-tag")).toHaveCount(5);
    await page.goto("de/quickstart/");
    await expect(page.locator("#factsheet")).toHaveCount(0);
    await expect(page.locator("#cheat-sheet .ch-specials li")).toHaveCount(6);
    await expect(page.locator("#special-cards .sp")).toHaveCount(6);

    await open(page, byCode.en);
    await expect(page.locator("#factsheet")).toHaveCount(1);
    await page.goto("quickstart/");
    await expect(page.locator("#cheat-sheet .ch-specials li")).toHaveCount(6);
    await expect(page.locator("#special-cards .sp-tag")).toHaveCount(5);
  });

  // The page starts with the same header as the rules; scrolled to, the cheat sheet fits one screen.
  for (const [width, height] of [[360, 740], [390, 844]]) {
    test(`the quick start cheat sheet fits on one phone screen (${width} × ${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, byCode.de, "quickstart/");
      await expect(page.locator(".hero h1")).toBeVisible();
      const box = await page.locator("#cheat-sheet .cheat").boundingBox();
      expect(box.height).toBeLessThanOrEqual(height);
    });
  }
});

test("dealing graphic: fanned hand, three stacks, three labels", async ({ page }) => {
  await open(page, byCode.de);
  const vis = page.locator("#setup .dealvis");
  await expect(vis.locator(".dv-fan .card.back")).toHaveCount(3);
  await expect(vis.locator(".dv-table .stack")).toHaveCount(3);
  await expect(vis.locator(".dv-note")).toHaveCount(3);
  await expect(vis.locator(".dv-arrow")).toHaveCount(3);
});

test("swap graphic: same style, ace and 4 marked", async ({ page }) => {
  await open(page, byCode.de);
  const vis = page.locator("#swap .dealvis");
  await expect(vis.locator(".dv-fan .card")).toHaveCount(3);
  await expect(vis.locator(".dv-table .stack")).toHaveCount(3);
  await expect(vis.locator(".card.gold")).toHaveCount(2);
  await expect(vis.locator(".dv-swap")).toBeVisible();
});

test("variants and FAQ: in every language", async ({ page }) => {
  await open(page, byCode.de);
  await expect(page.locator("#variants .variants li")).toHaveCount(3);
  await expect(page.locator('.secnav a[href="#faq"]')).toBeVisible();

  await open(page, byCode.en);
  await expect(page.locator("#faq details")).toHaveCount(8);
  await expect(page.locator("#variants .variants li")).toHaveCount(3);
});

test("strategy page: big header, swap example and sections", async ({ page }) => {
  const s = byCode.de.t.strategy;
  await open(page, byCode.de, "strategy/");
  await expect(page.locator(".hero h1")).toHaveText(s.h1);
  await expect(page.locator(".hero .fan .card")).toHaveCount(4);
  await expect(page.locator(".hero .goal")).toBeVisible();
  await expect(page.locator("#principle h2")).toHaveText(s.principleH);
  await expect(page.locator("#swap .strats li")).toHaveCount(s.up.length);
  await expect(page.locator(".swapex .sx-panel")).toHaveCount(2);
  await expect(page.locator(".swapex .sx-panel .stack")).toHaveCount(6);
  for (const phase of s.phases) {
    await expect(page.locator(`#${phase.id} .strats li`)).toHaveCount(phase.items.length);
  }
  await expect(page.locator("#using-special-cards .sp")).toHaveCount(s.sp.length);
  await expect(page.locator("#mistakes li")).toHaveCount(s.mistakes.length);
  await expect(page.locator(".secnav a")).toHaveCount(s.phases.length + 5);
  await page.locator("#next-steps a", { hasText: s.ctaRulesBtn }).click();
  await expect(page).toHaveURL(/\/de\/$/);

  const fr = byCode.fr.t.strategy;
  await open(page, byCode.fr, "strategy/");
  await expect(page.locator("#principle h2")).toHaveText(fr.principleH);
  await expect(page.locator(".swapex .sx-panel")).toHaveCount(2);
  await expect(page.locator(".secnav a")).toHaveCount(fr.phases.length + 5);
});

test("404 page: Shithead punch line and three cards side by side", async ({ page }) => {
  for (const width of [320, 390, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("404.html");
    await expect(page.locator(".nf-punch")).toHaveText("Well. You’re the shithead.");
    const boxes = await page.locator(".nf-cards .card").evaluateAll((cards) =>
      cards.map((card) => card.getBoundingClientRect().toJSON()),
    );
    expect(boxes).toHaveLength(3);
    for (let i = 0; i < 2; i++) expect(boxes[i].right, `card ${i + 1} overlaps the next (${width}px)`).toBeLessThanOrEqual(boxes[i + 1].left);
    expect(boxes[0].left).toBeGreaterThanOrEqual(0);
    expect(boxes[2].right).toBeLessThanOrEqual(width);
  }
});

test("legacy language code 'br' still redirects to pt-br", async ({ page, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem("lang", "br"));
  await page.goto(baseURL);
  await expect(page).toHaveURL(/\/pt-br\/$/);
});

test("header menu marks Shithead under Popular", async ({ page }) => {
  await open(page, byCode.de);
  await page.locator(".navmenu summary").click();
  await expect(page.locator(".navpanel .navcap")).toHaveText(["Spiele", "Kategorien", "Extras", "Beliebt"]);
  await expect(page.locator(".navpanel a[aria-current]")).toHaveText("Shithead");
});

test("play page: QR popup and offline gameplay", async ({ page, context }) => {
  await open(page, byCode.de, "play/");
  await page.locator(".qrbtn").click();
  const popup = page.locator(".qrpop");
  await expect(popup.locator(".qr svg")).toBeVisible();
  await expect(popup.locator(".shurl a")).toHaveAttribute("href", byCode.de.url + "play/");
  await popup.locator(".qrclose").click();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
  });
  await context.setOffline(true);
  await page.goto("pl/play/");
  await page.locator("#setup-form button[type=submit]").click();
  await expect(page.locator("#btn-ready")).toBeVisible();
});

test.describe("practice quiz rules", () => {
  const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

  function allowed(top, mine) {
    if (["2", "3", "10"].includes(mine)) return true;
    if (top === "2") return true;
    if (top === "7") return RANKS.indexOf(mine) <= RANKS.indexOf("7");
    return RANKS.indexOf(mine) >= RANKS.indexOf(top);
  }

  const rankOf = async (locator) => (await locator.locator(".c").innerText()).replace(/[♠♥♦♣\s]/g, "");

  test("own heading on the quick start and both cards dealt", async ({ page }) => {
    for (const code of ["de", "fr"]) {
      const lang = byCode[code];
      await open(page, lang);
      await expect(page.locator("#practice h2")).toHaveText(lang.t.quiz.h);
      await page.goto(pathOf(lang) + "quickstart/");
      const quiz = page.locator("#practice");
      await expect(quiz.locator("h2")).toHaveText(lang.t.quick.tryH);
      await expect(quiz.locator("#topCard .card")).toBeVisible();
      await expect(quiz.locator("#myCard .card")).toBeVisible();
    }
  });

  test("judges answers by the rules and counts the score", async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 2;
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

    const seen = new Set();
    const rounds = 30;
    for (let round = 1; round <= rounds; round++) {
      const top = await rankOf(page.locator("#topCard"));
      const mine = await rankOf(page.locator("#myCard"));
      expect(["3", "10"], "3 and 10 never lie on top").not.toContain(top);
      seen.add(`top:${top}`).add(`mine:${mine}`);
      if (top === "7" && !allowed(top, mine)) seen.add("blocked by 7");

      const answer = allowed(top, mine) ? "Yes" : "No";
      await page.getByRole("button", { name: answer, exact: true }).click();
      await expect(page.locator("#fb .ok"), `${mine} on ${top}`).toHaveText(lang.t.quiz.right.trim());
      await expect(page.locator("#score")).toHaveText(`${round} of ${round} correct`);
      await page.getByRole("button", { name: lang.t.quiz.next }).click();
    }

    for (const must of ["top:2", "top:7", "mine:2", "mine:3", "mine:10", "blocked by 7"]) {
      expect(seen, `dealt cards should include ${must}`).toContain(must);
    }

    const top = await rankOf(page.locator("#topCard"));
    const mine = await rankOf(page.locator("#myCard"));
    await page.getByRole("button", { name: allowed(top, mine) ? "No" : "Yes", exact: true }).click();
    await expect(page.locator("#fb .ko")).toBeVisible();
    await expect(page.locator("#score")).toHaveText(`${rounds} of ${rounds + 1} correct`);
  });

  test("feedback is in the page language", async ({ page }) => {
    await open(page, byCode.de);
    await expect(page.locator("#score")).toHaveText("0 von 0 richtig");
    await page.locator("#btns .yes").click();
    await expect(page.locator("#fb")).toContainText(/Richtig!|Nicht ganz\./);
  });
});

// Tests every game needs; Shithead has the practice quiz on the rules page and the quick start.
siteTests({ languages, site, quiz: ["rules", "quickstart"] });
