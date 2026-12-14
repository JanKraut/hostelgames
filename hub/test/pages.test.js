// Tests for the register of the hub's pages (hub/lib/pages.js) and the info pages built from it.
// Run with the core tests: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { HUB_PAGES } from "@hostelgames/core/nav";
import { createSite } from "@hostelgames/core/site";
import { hubData } from "../lib/data.js";
import { FIND_MENU, FOOTER, MORE_MENU, PAGES, PAGE_KEYS, START_FILTERS, TYPES, pageProblems } from "../lib/pages.js";

const data = hubData(createSite(null));

test("the register has no problems; problems are found", () => {
  assert.deepEqual(pageProblems(), []);
  assert.match(pageProblems([{ key: "x", type: "nope" }]).join(), /unknown type/);
  assert.match(pageProblems([{ key: "x", type: "games-with-tag" }]).join(), /needs a tag/);
  assert.match(pageProblems([{ key: "x", type: "info-page" }]).join(), /needs sections/);
  assert.match(pageProblems([{ key: "x", type: "info-page", sections: ["faq"], next: { page: "nope" } }]).join(), /next page "nope"/);
  assert.match(pageProblems([{ key: "x", type: "games-a-z" }, { key: "x", type: "games-a-z" }]).join(), /twice/);
});

test("every type of page has a template, every page of a type is built", () => {
  for (const page of PAGES) assert.ok(TYPES.includes(page.type), page.key);
  for (const type of new Set(PAGES.map((page) => page.type))) {
    assert.equal(data.hubpages.byType[type].length, PAGES.filter((page) => page.type === type).length * data.languages.length, type);
  }
});

test("menus and footer: every label exists in every language, every page key is a page", () => {
  for (const lang of data.languages) {
    const m = lang.t.menu;
    for (const key of FIND_MENU) assert.ok(m.findItems[key]?.label, `${lang.code}: menu.findItems.${key}`);
    for (const group of MORE_MENU) {
      assert.ok(m[group.h], `${lang.code}: menu.${group.h}`);
      for (const item of group.items) {
        assert.ok(m.moreItems[item.label], `${lang.code}: menu.moreItems.${item.label}`);
        if (item.sub) assert.ok(m.moreItems[item.sub], `${lang.code}: menu.moreItems.${item.sub}`);
      }
    }
    for (const item of FOOTER.helpers) assert.ok(m.moreItems[item.label], `${lang.code}: menu.moreItems.${item.label}`);
  }
  for (const key of [...START_FILTERS, ...FOOTER.find]) assert.ok(PAGE_KEYS.includes(key), key);
  // The menu "All games" of the game pages (core lib/nav.js) points to pages of the register.
  for (const key of Object.values(HUB_PAGES)) assert.ok(PAGE_KEYS.includes(key), `nav.js: ${key}`);
});

test("info pages: every section and block finds its texts in every language", () => {
  for (const route of data.hubpages.byType["info-page"]) {
    const v = data.views.infoPage(route, route.lang);
    const where = `${route.lang.code} ${route.key}`;
    assert.ok(v.nav.length, where);
    for (const [id, label] of v.nav) assert.ok(label, `${where}: label of #${id}`);
    for (const s of v.sections) {
      if (s.faq) {
        assert.ok(v.texts.faqH && v.texts.faq?.length, `${where}: faq`);
        continue;
      }
      if (s.figure) continue;
      assert.ok(s.h, `${where}: heading of #${s.id}`);
      for (const b of s.blocks) if (b.type !== "figure") assert.ok(b.text, `${where}: ${b.type} in #${s.id}`);
    }
  }
});
