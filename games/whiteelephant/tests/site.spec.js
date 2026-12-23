// What is special about White Elephant: the game host (dice and steal), the idea generator, the extras and the texts they
// need. Head, menus, links, share box, narrow phones, tabs, fact sheet, section bar, FAQ, variants, language redirect and
// 404 are tested for every game in @hostelgames/core/testing.
import { expect, open, siteTests, test } from "@hostelgames/core/testing";
import { languages, site } from "@hostelgames/core/game";
import { EVENT_KINDS, ROOMS } from "../figures.js";

siteTests({ languages, site });

const en = languages.find((lang) => lang.code === "en");
const de = languages.find((lang) => lang.code === "de");
const host = (page) => page.locator("#master");
const tap = (page, text) => host(page).getByRole("button", { name: text, exact: true }).click();
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);

/** Chance on order: the next values of crypto.getRandomValues, 0 when the list is empty. */
async function chance(page, values = []) {
  await page.addInitScript((list) => {
    window.chance = list;
    crypto.getRandomValues = (array) => array.fill(0).map((_, i) => (array[i] = window.chance.shift() ?? 0)) && array;
  }, values);
}
const luck = (page, ...values) => page.evaluate((list) => (window.chance = list), values);

async function addNames(page, names) {
  for (const name of names) {
    await page.locator(".addname input").fill(name);
    await page.locator(".addname input").press("Enter");
  }
}

/** Starts a game with these names, the first one begins. */
async function begin(page, lang, names, sub = "") {
  const m = lang.t.tools.master;
  await open(page, lang, sub);
  await addNames(page, names);
  await tap(page, m.go);
  await tap(page, names[0]);
}

// ---------- Texts ----------

for (const lang of languages) {
  const { tools, junk } = lang.t;

  test(`${lang.code}: numbers in the texts, events and lists fit the tools`, () => {
    const ideas = ROOMS.flatMap((room) => junk[room].list);
    expect(new Set([...ideas, ...junk.backpack.list]).size, "no idea twice").toBe(ideas.length + junk.backpack.list.length);
    expect(lang.t.ideas.h1sub).toContain(String(ideas.length));
    expect(lang.t.backpack.packH).toContain(String(junk.backpack.list.length));
    for (const theme of ["master", "backpack"]) {
      expect(tools[theme].events, `${theme}: one kind per event`).toHaveLength(EVENT_KINDS.length);
      tools[theme].events.forEach((event, i) => expect(event.p.includes("{task}"), `${theme}: {task} only in the sale`).toBe(EVENT_KINDS[i] === "shop"));
    }
    for (const mood of ["nice", "normal", "mean"]) expect(tools.master[mood]).toHaveLength(6);
    expect(["dice", "steal"]).toContain(tools.master.way);
  });

  test(`${lang.code}: stories mark every left and right`, () => {
    const words = lang.code === "de" ? /\b(links|rechts|linken?|rechten?|linkes|rechtes)\b/i : /\b(left|right)\b/i;
    for (const story of [tools.story.junk, tools.story.backpack]) {
      for (const sentence of story) {
        expect(sentence, "at least one move").toMatch(/\[[lr]:/);
        for (const [, side, word] of sentence.matchAll(/\[([lr]):([^\]]+)\]/g)) expect(word).toMatch(side === "l" ? /^(links|linken?|left)$/i : /^(rechts|rechten?|right)$/i);
        expect(sentence.replace(/\[[lr]:[^\]]+\]/g, ""), "unmarked").not.toMatch(words);
      }
    }
  });
}

test("the usual way of the language comes first: dice in German, stealing in English", async ({ page }) => {
  for (const [lang, first, way] of [[de, "with-dice", "dice"], [en, "with-stealing", "steal"]]) {
    await open(page, lang);
    await expect(page.locator("#how-to-play .way").first()).toHaveAttribute("id", first);
    await expect(page.locator("#how-to-play .numbers li")).toHaveCount(6);
    await expect(host(page).locator('input[name="gm-way"]:checked')).toHaveValue(way);
  }
});

// ---------- Names ----------

test("names: at least three, removed by tap, plain text, also without names", async ({ page }) => {
  const { names, master } = de.t.tools;
  await open(page, de);
  await addNames(page, ["Ana", "<b>Ben</b>"]);
  await expect(host(page).locator(".name")).toHaveText(["Ana×", "<b>Ben</b>×"]);
  await tap(page, master.go);
  await expect(host(page).locator(".gm-msg")).toHaveText(names.few);
  await tap(page, fill(names.remove, { name: "Ana" }));
  await expect(host(page).locator(".name")).toHaveCount(1);
  await tap(page, names.without);
  await tap(page, names.less);
  await tap(page, names.ok);
  await expect(host(page).locator(".name")).toHaveCount(5);
  await expect(host(page).locator(".name").first()).toContainText(fill(names.person, { n: "1" }));
  await tap(page, master.go);
  await expect(host(page).locator("h2")).toHaveText(master.firstH);
});

// ---------- Dice ----------

test("dice: hand out, unwrap, roll in turns; the secret alarm ends the round", async ({ page }) => {
  await page.clock.install();
  await chance(page);
  const m = de.t.tools.master;
  await begin(page, de, ["Ana", "Ben", "Chris"]);
  await expect(host(page).locator(".order li")).toHaveText(["Ana", "Ben", "Chris"]);
  await tap(page, m.takeBtn);
  for (const next of ["Ben", "Chris"]) await tap(page, fill(m.nextName, { name: next }));
  await expect(host(page).locator(".gm-who")).toHaveText(fill(m.openWho, { name: "Chris" }));
  await tap(page, m.swapBtn);
  await expect(host(page).locator(".gm-who")).toHaveText("Ana");
  // A 6 (n = 1 + 5), no event (1 of 4).
  await luck(page, 5, 1);
  await tap(page, m.roll);
  await expect(host(page).locator("h2")).toHaveText(m.normal[5].h);
  await expect(host(page).locator(".gm-die .die")).toHaveAttribute("data-n", "6");
  await tap(page, fill(m.nextName, { name: "Ben" }));
  await expect(host(page).locator(".gm-who")).toHaveText("Ben");
  // Not a word about the time before it is over, at the earliest after ten minutes.
  await page.clock.fastForward("09:50");
  await expect(host(page).locator("h2")).toHaveText(m.turnH);
  await page.clock.fastForward("06:00");
  await expect(host(page).locator("h2")).toHaveText(m.endH);
  await expect(host(page).getByRole("button", { name: m.back }), "no way back behind the alarm").toHaveCount(0);
  // The winner of the Golden Bin Bag gets the certificate.
  await tap(page, "Chris");
  await expect(page).toHaveURL(/\/de\/extras\/#award$/);
  await expect(page.locator("#award-who")).toHaveValue("Chris");
  await expect(page.locator('input[name="prize"][value="bag"]')).toBeChecked();
});

test("dice: events, blackout and sale hold the alarm back", async ({ page }) => {
  await page.clock.install();
  await chance(page);
  const m = de.t.tools.master;
  await begin(page, de, ["Ana", "Ben", "Chris"]);
  await tap(page, m.takeBtn);
  for (const next of ["Ben", "Chris"]) await tap(page, fill(m.nextName, { name: next }));
  await tap(page, m.swapBtn);
  // Event (0 of 4), the first one: blackout.
  await luck(page, 2, 0, 0);
  await tap(page, m.roll);
  await expect(host(page).locator("h2")).toHaveText(m.events[0].h);
  await tap(page, m.dark);
  await expect(page.locator(".blackout")).toBeVisible();
  await page.clock.runFor(10500);
  await expect(page.locator(".blackout")).toHaveCount(0);
  // The next event is never the same one again: with the same luck the sale, with a task.
  await tap(page, fill(m.nextName, { name: "Ben" }));
  await luck(page, 2, 0, 0, 1);
  await tap(page, m.roll);
  await expect(host(page).locator("h2")).toHaveText(m.events[1].h);
  await expect(host(page).locator(".gm-say p").last()).toContainText(m.shop[1]);
  await page.clock.fastForward("09:30");
  await tap(page, m.shopBtn);
  await page.clock.runFor(20000);
  await expect(host(page).locator("h2"), "the sale goes on").toHaveText(m.events[1].h);
  await page.clock.runFor(11000);
  await expect(host(page).locator("h2")).toHaveText(m.endH);
});

test("a reload goes on where the game was, one step back undoes the last one", async ({ page }) => {
  const m = de.t.tools.master;
  await begin(page, de, ["Ana", "Ben", "Chris"]);
  await tap(page, m.takeBtn);
  await tap(page, fill(m.nextName, { name: "Ben" }));
  await expect(host(page).locator(".gm-who")).toHaveText(fill(m.openWho, { name: "Ben" }));
  await tap(page, m.back);
  await expect(host(page).locator(".gm-who")).toHaveText(fill(m.openWho, { name: "Ana" }));
  await page.reload();
  await expect(host(page).locator(".gm-who")).toHaveText(fill(m.openWho, { name: "Ana" }));
  // The Backpack Swap has a host of its own, with the same names.
  await open(page, de, "backpack/");
  await expect(host(page).locator(".name")).toHaveCount(3);
  await tap(page, m.go);
  const { first } = de.t.tools.backpack;
  const question = await host(page).locator(".gm-say p").innerText();
  expect(first.some((text) => question.includes(text)), question).toBe(true);
  // … and a round of its own: the one on "Play" is still there, and so is this one.
  await open(page, de);
  await expect(host(page).locator(".gm-who")).toHaveText(fill(m.openWho, { name: "Ana" }));
  await open(page, de, "backpack/");
  await expect(host(page).locator(".gm-say p")).toHaveText(question);
});

/** A round with dice in the middle of the swapping, its alarm after `seconds`. */
const round = (now, seconds, change = {}) => ({
  way: "dice", mood: "normal", clock: "long", limit: 3, names: ["Ana", "Ben", "Chris"], step: "swap", question: 0,
  at: 0, end: now + seconds * 1000, roll: null, gifts: [], chooser: 0, blocked: null, saved: now, ...change,
});
/** Puts a round into the storage of this device; the page has to be loaded again. */
async function store(page, theme, seconds, change) {
  const game = round(await page.evaluate(() => Date.now()), seconds, change);
  await page.evaluate(([key, value]) => localStorage.setItem("hg-whiteelephant", JSON.stringify({ names: value.names, games: { [key]: value } })), [theme, game]);
}
/** Counts the sounds: notes (ticks, alarm) and bangs. */
const listen = (page) =>
  page.addInitScript(() => {
    window.sounds = { notes: 0, bangs: 0 };
    for (const [name, key] of [["createOscillator", "notes"], ["createBufferSource", "bangs"]]) {
      const make = AudioContext.prototype[name];
      AudioContext.prototype[name] = function () {
        window.sounds[key] += 1;
        return make.call(this);
      };
    }
  });

test("a lit bomb goes out with its turn", async ({ page }) => {
  await page.clock.install();
  await listen(page);
  const m = de.t.tools.master;
  await open(page, de);
  await store(page, "junk", 600, { roll: { n: 3, event: EVENT_KINDS.indexOf("bomb") } });
  await page.reload();
  await tap(page, de.t.tools.bomb.start);
  await page.clock.runFor(2000);
  expect((await page.evaluate(() => window.sounds)).notes).toBeGreaterThan(1);
  await tap(page, fill(m.nextName, { name: "Ben" }));
  const before = await page.evaluate(() => window.sounds.notes);
  await page.clock.runFor(50000);
  expect(await page.evaluate(() => window.sounds)).toEqual({ notes: before, bangs: 0 });
  await expect(host(page).locator("h2")).toHaveText(m.turnH);
});

test("the alarm also rings on the other pages and leads back to the end of the round", async ({ page }) => {
  await page.clock.install();
  await listen(page);
  const { alarm, master } = de.t.tools;
  const bar = page.locator("#alarm");
  await open(page, de);
  await store(page, "junk", 60);
  await page.reload();
  await expect(bar, "not on the page of the round itself").toBeHidden();
  for (const sub of ["backpack/", "ideas/", "extras/"]) {
    await open(page, de, sub);
    await expect(bar, sub).toBeVisible();
    await expect(bar.locator("p:visible")).toHaveText(alarm.tap);
  }
  await bar.locator("p:visible").click();
  await page.clock.runFor(70000);
  await expect(bar.locator("p:visible")).toHaveText(alarm.rang);
  expect(await page.evaluate(() => window.sounds.notes)).toBe(8);
  await bar.getByRole("link", { name: alarm.back }).click();
  await expect(host(page).locator("h2")).toHaveText(master.endH);
  expect(await page.evaluate(() => window.sounds.notes), "not a second time").toBe(0);
  await open(page, de, "extras/");
  await expect(bar).toBeHidden();
});

test("a broken save starts a new round instead of an empty screen", async ({ page }) => {
  const m = de.t.tools.master;
  await open(page, de);
  for (const change of [{ step: "gone" }, { names: ["Ana"] }, { at: 7 }, { roll: { n: 9 } }, { gifts: [null] }, { step: "final", way: "steal" }]) {
    await store(page, "junk", 600, change);
    await page.reload();
    await expect(host(page).getByRole("button", { name: m.go, exact: true }), JSON.stringify(change)).toBeVisible();
  }
  await store(page, "junk", 600);
  await page.reload();
  await expect(host(page).locator("h2")).toHaveText(m.turnH);
});

// ---------- Steal ----------

test("steal: robbed players go on, no stealing back, locked after three, the first one swaps at the end", async ({ page }) => {
  const m = en.t.tools.master;
  const who = host(page).locator(".gm-who");
  const title = host(page).locator("h2");
  const gift = (what) => host(page).locator(".gift").filter({ has: page.locator("b", { hasText: what }) });
  const unwrap = async (what, first = false) => {
    await tap(page, first ? m.unwrapped : m.unwrap);
    await host(page).locator("input").fill(what);
    await tap(page, m.whatBtn);
  };
  await begin(page, en, ["Ana", "Ben", "Cleo", "Dan"]);
  await expect(title).toHaveText(m.stealFirstH);
  await unwrap("Fish", true);

  // Ben steals the fish (1), Ana was robbed, can't take it back and unwraps a vase.
  await expect(who).toHaveText("Ben");
  await gift("Fish").click();
  await expect(title).toHaveText(fill(m.robbedH, { name: "Ana" }));
  await expect(gift("Fish")).toBeDisabled();
  await unwrap("Vase");

  // Cleo steals the fish (2), Ben steals the vase (1), Ana takes the fish from Cleo (3): locked. Cleo unwraps.
  await expect(who).toHaveText("Cleo");
  await gift("Fish").click();
  await gift("Vase").click();
  await expect(title).toHaveText(fill(m.robbedH, { name: "Ana" }));
  await expect(gift("Vase")).toBeDisabled();
  await gift("Fish").click();
  await expect(title).toHaveText(fill(m.robbedH, { name: "Cleo" }));
  await expect(gift("Fish")).toContainText(m.safe);
  await tap(page, m.unwrap);
  await tap(page, m.whatBtn); // without a name: "Present 3"

  await expect(who).toHaveText("Dan");
  await expect(gift("Fish")).toBeDisabled();
  await expect(gift(fill(m.gift, { n: "3" }))).toContainText(fill(m.owner, { name: "Cleo" }));
  await unwrap("Clock");

  // Final swap: Ana gives the fish for the clock.
  await expect(title).toHaveText(m.finalH);
  await expect(host(page).locator(".gift")).toHaveCount(3);
  await gift("Clock").click();
  await expect(host(page).locator(".loot li")).toHaveText(["Ana Clock", "Ben Vase", "Cleo Present 3", "Dan Fish"]);
  await tap(page, "Dan");
  await expect(page.locator("#award-who")).toHaveValue("Dan");
  await expect(page.locator("#award-what")).toHaveValue("Fish");
});

// ---------- Ideas ----------

test("idea generator: only from the chosen rooms", async ({ page }) => {
  await open(page, de, "ideas/");
  const tool = page.locator("#generator");
  await tool.locator('input[value="office"]').check({ force: true });
  const seen = new Set();
  for (let i = 0; i < 25; i++) {
    const idea = await tool.locator(".gen-idea").innerText();
    expect(de.t.junk.office.list).toContain(idea);
    seen.add(idea);
    await tool.locator(".gm-btn").click();
    await expect(tool.locator(".gen-idea"), "never the same twice in a row").not.toHaveText(idea);
  }
  expect(seen.size).toBeGreaterThan(3);
});

// ---------- Extras ----------

test("story: with the players' names, sentence by sentence, two stories", async ({ page }) => {
  const s = en.t.tools.story;
  const plain = (text, [a, b, c]) => fill(text.replace(/\[[lr]:([^\]]+)\]/g, "$1"), { a, b, c });
  await open(page, en, "extras/");
  const tool = page.locator("#tool-story");
  await expect(tool.locator(".tale")).toHaveText(plain(s.junk[0], s.names));
  await expect(tool.locator(".story-hint")).toBeVisible();
  await addNames(page, ["Zoe", "Yan", "Xia"]);
  await expect(tool.locator(".tale")).toHaveText(plain(s.junk[0], ["Zoe", "Yan", "Xia"]));
  await expect(tool.locator(".story-hint")).toBeHidden();
  await expect(tool.locator(".tale mark.left")).toHaveCount(1);
  await tool.locator('input[value="backpack"]').check({ force: true });
  for (const sentence of s.backpack) {
    await expect(tool.locator(".tale")).toHaveText(plain(sentence, ["Zoe", "Yan", "Xia"]));
    await tool.locator(".story-next").click();
  }
  await expect(tool.locator(".tale")).toHaveText(s.end);
});

test("missions: secret, one each, revealed at the end, also after a reload", async ({ page }) => {
  const s = en.t.tools.missions;
  await open(page, en, "extras/");
  const tool = page.locator("#tool-missions");
  const players = ["Zoe", "Yan", "Xia"];
  await addNames(page, players);
  await tool.getByRole("button", { name: s.deal }).click();
  const dealt = [];
  for (const name of players) {
    await expect(tool.locator(".mission")).toHaveText(fill(s.give, { name }));
    await tool.getByRole("button", { name: fill(s.show, { name }) }).click();
    dealt.push(await tool.locator(".mission").innerText());
    await tool.getByRole("button", { name: s.hide }).click();
  }
  expect(new Set(dealt).size).toBe(3);
  for (const mission of dealt) expect(s.list).toContain(mission);
  await page.reload();
  await tool.getByRole("button", { name: s.reveal }).click();
  await expect(tool.locator(".loot span")).toHaveText(dealt);
});

test("bomb: ticks, goes off within 45 seconds, can be defused", async ({ page }) => {
  await page.clock.install();
  const s = en.t.tools.bomb;
  await open(page, en, "extras/");
  const tool = page.locator("#tool-bomb");
  await tool.getByRole("button", { name: s.start }).click();
  await expect(tool.locator(".bomb-word")).toHaveText(s.tick);
  await tool.getByRole("button", { name: s.stop }).click();
  await expect(tool.locator(".bomb-word")).toHaveText(s.ready);
  await tool.getByRole("button", { name: s.start }).click();
  await page.clock.runFor(14000);
  await expect(tool.locator(".bomb-word"), "not before 15 seconds").toHaveText(s.tick);
  await page.clock.runFor(33000);
  await expect(tool.locator(".bomb-word")).toHaveText(s.boom);
});

test("bingo: nine different fields, three in a row win, the card stays", async ({ page }) => {
  const s = en.t.tools.bingo;
  await open(page, en, "extras/");
  const cells = page.locator("#tool-bingo .cell");
  await expect(cells).toHaveCount(9);
  const texts = await cells.allInnerTexts();
  expect(new Set(texts).size).toBe(9);
  for (const i of [0, 4]) await cells.nth(i).click();
  await expect(page.locator(".bingo-win")).toHaveText("");
  await cells.nth(8).click();
  await expect(page.locator(".bingo-win")).toHaveText(s.win);
  await page.reload();
  expect(await cells.allInnerTexts()).toEqual(texts);
  await expect(page.locator('#tool-bingo .cell[aria-pressed="true"]')).toHaveCount(3);
});

test("certificate: a picture to save", async ({ page }) => {
  const s = en.t.tools.award;
  await open(page, en, "extras/");
  const tool = page.locator("#tool-award");
  await tool.locator("#award-who").fill("Zoe");
  await tool.locator("#award-what").fill("Fish");
  await tool.getByRole("button", { name: s.btn }).click();
  await expect(tool.locator("img")).toHaveAttribute("alt", fill(s.alt, { who: "Zoe", what: "Fish", n: "77" }));
  expect(await tool.locator("img").evaluate((img) => img.decode().then(() => img.naturalWidth))).toBe(1080);
  const [download] = await Promise.all([page.waitForEvent("download"), tool.locator(".award-save").click()]);
  expect(download.suggestedFilename()).toBe("award.png");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the rules are there, a note stands in for the tools", async ({ page }) => {
    await open(page, en);
    expect(await host(page).innerText()).toContain(en.t.tools.noJs);
    await expect(page.locator("#how-to-play .steps")).toHaveCount(2);
    await open(page, en, "extras/");
    await expect(page.locator("#tool-bomb")).toBeHidden();
    expect(await page.locator("#story").innerText()).toContain(en.t.tools.noJs);
  });
});
