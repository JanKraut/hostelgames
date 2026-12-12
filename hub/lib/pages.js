// Register of the pages of hostelgames.com: every page of the hub besides the start page, once,
// with its type, and where the menus and the footer link to it. Menu, footer, the box "Find more
// games", the sitemap, the routes and the tests all follow from here.
//
// New page:
//   1. an entry in PAGES (key, type and what the type needs, see TYPES)
//   2. its texts in their own file per language: hub/i18n/<code>/<key>.json (slug, seoT, seoD, h1, sub, …)
//   3. if it belongs in a menu: its key in FIND_MENU or MORE_MENU (label in menu.json: findItems.<key> /
//      moreItems.<label>), in the footer: FOOTER
// No template: each type has one (hub/pages/<type>.astro), a text page is built from its sections here.
//
// Each page has a folder below every language folder, translated per language: <key>.slug in the
// texts, e.g. hostelgames.com/who-goes-first/ and hostelgames.com/de/wer-faengt-an/.

/**
 * Types of page, each with one page component in hub/pages/:
 *   text      text page from its sections (text.astro): sections, optional next (box at the end) and
 *             script (/assets/<script>, e.g. a tool on the page)
 *   filter    every game with one tag (filter.astro): tag, optional soon (games without a folder yet)
 *   category  a main category (category.astro): tag = category; games coming soon from the menu (MENU in data.js)
 *   az        all games A–Z with filter buttons (az.astro)
 *   players   games by number of players (players.astro)
 *   languages games by language (languages.astro)
 *   sheets    online score sheets by category (sheets.astro)
 *   guide     overview of the Guide (guide.astro); its articles are files in hub/guide/ (hub/lib/guide.js, article.astro)
 *
 * draft: true – the page is only built in the preview (GitHub Pages), not on hostelgames.com; there the
 * menus show it with "soon" and without a link. Remove it to put the page live.
 */
export const TYPES = ["text", "filter", "category", "az", "players", "languages", "sheets", "guide"];

/**
 * Sections of a text page, in order. Keys are texts of the page (lang.t.<page key>.<key>):
 *   { id, h, nav?, lead?, content: [block …] }   a section; nav = label in the section bar (none: not in the bar)
 *   { id, nav?, figure }                           a whole section from hub/components/HubFigures.astro
 *   "faq"                                          the FAQ (faqH, faq: [{ q, a }], label faqNav)
 * Blocks: { p }, { lead }, { note } (small note), { list } (list of texts), { steps } (list of { h, p }),
 *         { figure } (part of hub/components/HubFigures.astro).
 */
export const PAGES = [
  {
    key: "offline",
    type: "text",
    sections: [
      { id: "how", nav: "howNav", h: "howH", content: [{ steps: "how" }] },
      { id: "works", nav: "canNav", h: "canH", content: [{ list: "can" }, { note: "canNote" }] },
      { id: "home-screen", nav: "homeNav", h: "homeH", lead: "homeLead", content: [{ figure: "homeScreen" }] },
      { id: "test", h: "tipsH", content: [{ list: "tips" }] },
      "faq",
    ],
    // Box at the end: back to the start page
    next: { h: "nextH", p: "nextP", btn: "nextBtn" },
  },
  {
    key: "whoStarts",
    type: "text",
    script: "whostarts.js",
    sections: [
      { id: "tool", nav: "toolNav", figure: "whoStartsTool" },
      { id: "classic", nav: "rulesNav", h: "rulesH", lead: "rulesLead", content: [{ list: "rules" }, { note: "rulesNote" }] },
      "faq",
    ],
  },
  { key: "az", type: "az" },
  { key: "quick", type: "filter", tag: "quick" },
  { key: "two", type: "filter", tag: "two" },
  { key: "groups", type: "filter", tag: "groups" },
  { key: "language", type: "languages" },
  { key: "players", type: "players" },
  { key: "online", type: "filter", tag: "online" },
  // Games without a folder yet, shown as "coming soon" (names: menu.soon.<key>)
  { key: "nogear", type: "filter", tag: "nogear", soon: ["neverhaveiever", "mostlikely", "paranoia"] },
  { key: "sheets", type: "sheets" },
  { key: "cards", type: "category", tag: "cards" },
  { key: "dice", type: "category", tag: "dice" },
  { key: "drinking", type: "category", tag: "drinking" },
  // Best-of lists, comparisons, advice: one file per article in hub/guide/
  { key: "guide", type: "guide", draft: true },
];

/** Menu "Find" (and the box "Find more games" on the filter pages, and the quick filters on the start
 *  page): page keys in this order, in three columns of three. A key without a page (finder) shows "soon".
 *  Labels: menu.json findItems.<key> { label, sub? }. */
export const FIND_MENU = ["az", "finder", "quick", "players", "two", "groups", "online", "nogear", "language"];

/** Quick filters on the start page (next to "Popular in hostels"): page keys, labels from findItems. */
export const START_FILTERS = ["two", "groups", "quick", "players", "language"];

/** Menu "More": groups (heading menu.json <h>) with entries { icon, label (moreItems.<label>), sub?, page? };
 *  an entry without a page shows "soon". */
export const MORE_MENU = [
  {
    h: "helpersH",
    items: [
      { icon: "hand", label: "whoStarts", page: "whoStarts" },
      { icon: "sheet", label: "sheetsOnline", page: "sheets" },
      { icon: "die", label: "diceOnline" },
    ],
  },
  {
    h: "learnH",
    items: [
      { icon: "print", label: "print", sub: "printSub" },
      { icon: "quiz", label: "quiz", sub: "quizSub" },
    ],
  },
  {
    h: "hostelgamesH",
    items: [
      { icon: "offline", label: "offline", sub: "offlineSub", page: "offline" },
      { icon: "guide", label: "guide", sub: "guideSub", page: "guide" },
    ],
  },
];

/** Footer columns besides "Popular games" (MENU in data.js): "Find a game" (page keys, labels from
 *  findItems) and "Game helpers" (entries like MORE_MENU). "Games" are the categories, A–Z and play online. */
export const FOOTER = {
  find: ["two", "groups", "quick", "language"],
  helpers: [
    { label: "whoStarts", page: "whoStarts" },
    { label: "sheetsOnline", page: "sheets" },
    { label: "offline", page: "offline" },
    { label: "print" },
    { label: "quiz" },
  ],
};

/** Keys of all pages, in the order of PAGES. */
export const PAGE_KEYS = PAGES.map((page) => page.key);

/** The pages a site builds: all in the preview, without drafts on hostelgames.com (site.indexable). */
export const shownPages = (site, pages = PAGES) => pages.filter((page) => !(page.draft && site.indexable));

/** Problems with the register (unknown types, missing fields, menu entries without a page that should have one). */
export function pageProblems(pages = PAGES) {
  const problems = [];
  const keys = new Set();
  for (const page of pages) {
    if (keys.has(page.key)) problems.push(`${page.key}: twice in PAGES`);
    keys.add(page.key);
    if (!TYPES.includes(page.type)) problems.push(`${page.key}: unknown type "${page.type}" (${TYPES.join(", ")})`);
    if (["filter", "category"].includes(page.type) && !page.tag) problems.push(`${page.key}: type ${page.type} needs a tag`);
    if (page.type === "text" && !page.sections?.length) problems.push(`${page.key}: a text page needs sections`);
  }
  for (const item of [...MORE_MENU.flatMap((g) => g.items), ...FOOTER.helpers]) {
    if (item.page && !keys.has(item.page)) problems.push(`menu/footer: no page "${item.page}"`);
  }
  for (const key of FOOTER.find) if (!keys.has(key)) problems.push(`footer: no page "${key}"`);
  return problems;
}
