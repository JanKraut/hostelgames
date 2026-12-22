// Register of the pages of hostelgames.com: every page of the hub besides the start page, once,
// with its type, and where the menus and the footer link to it. Menu, footer, the box "Find more
// games", the sitemap, the routes and the tests all follow from here.
//
// New page:
//   1. an entry in PAGES (key, type and what the type needs, see TYPES)
//   2. its texts in their own file per language: hub/i18n/<code>/<key>.json (slug, seoT, seoD, h1, sub, …)
//   3. if it belongs in a menu: its key in FIND_MENU or MORE_MENU (label in menu.json: findItems.<key> /
//      moreItems.<label>), in the footer: FOOTER
// No template: each type has one (hub/pages/<type>.astro), an info page is built from its sections here.
//
// Each page has a folder below every language folder, translated per language: <key>.slug in the
// texts, e.g. hostelgames.com/who-goes-first/ and hostelgames.com/de/wer-faengt-an/.

/**
 * Types of page, each with one page component of the same name in hub/pages/ (<type>.astro):
 *   info-page              info page from its sections: sections, optional next (box at the end),
 *                          script (/assets/<script>, e.g. a tool on the page), style (/assets/<style>, a stylesheet only for this page) and downloads (printables)
 *   games-with-tag         every game with one tag: tag, optional soon (games without a folder yet)
 *   games-in-category      a main category: tag = category; games coming soon from the menu (MENU in data.js)
 *   games-a-z              all games A–Z with filter buttons
 *   games-by-players       all games by number of players
 *   games-by-language      all games by language
 *   games-with-scoresheet  online score sheets by category
 *   guide-overview         overview of the Guide; its articles are files in hub/guide/ (hub/lib/guide.js,
 *                          page guide-article.astro)
 *   commercial-overview    overview of the commercial games (UNO, Skyjo …); their pages are files in
 *                          hub/commercial/ (hub/lib/commercial.js, page commercial-game.astro)
 * Outside the register: the start page (hub-home.astro), the Guide's articles (guide-article.astro) and the
 * pages of the commercial games (commercial-game.astro).
 *
 * draft: true – the page is only built in the preview (GitHub Pages), not on hostelgames.com; there the
 * menus show it with "soon" and without a link. Remove it to put the page live.
 */
export const TYPES = [
  "info-page",
  "games-with-tag",
  "games-in-category",
  "games-a-z",
  "games-by-players",
  "games-by-language",
  "games-with-scoresheet",
  "guide-overview",
  "commercial-overview",
];

/**
 * Sections of an info page, in order. Keys are texts of the page (lang.t.<page key>.<key>):
 *   { id, h, nav?, lead?, content: [block …] }   a section; nav = label in the section bar (none: not in the bar)
 *   { id, nav?, figure }                           a whole section from hub/components/HubFigures.astro
 *   "faq"                                          the FAQ (faqH, faq: [{ q, a }], label faqNav)
 * Blocks: { p }, { lead }, { note } (small note), { list } (list of texts), { steps } (list of { h, p }),
 *         { figure } (part of hub/components/HubFigures.astro).
 */
export const PAGES = [
  {
    key: "offline",
    type: "info-page",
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
    type: "info-page",
    script: "whostarts.js",
    sections: [
      { id: "tool", nav: "toolNav", figure: "whoStartsTool" },
      { id: "classic", nav: "rulesNav", h: "rulesH", lead: "rulesLead", content: [{ list: "rules" }, { note: "rulesNote" }] },
      "faq",
    ],
  },
  {
    key: "print",
    type: "info-page",
    sections: [
      { id: "downloads", nav: "downloadsNav", figure: "printables" },
      { id: "tips", nav: "tipsNav", h: "tipsH", content: [{ list: "tips" }] },
      "faq",
    ],
    // The PDFs (and a preview picture each) in hub/assets/print/<file>.pdf / .png, made by `npm run printables`
    // (scripts/printables/, file names there in texts.js). paper: A4 or A5 (preview 400 px wide); files: file name per language; game: a game whose
    // online score sheet is linked too. Texts: print.items.<key> { h, p, meta }.
    downloads: [
      { key: "kniffel", game: "kniffel", paper: "A5", files: { en: "hostelgames-kniffel-score-sheet", de: "hostelgames-kniffelblock" } },
      { key: "sheet", paper: "A4", files: { en: "hostelgames-score-sheet", de: "hostelgames-punkteblock" } },
    ],
  },
  { key: "allGames", type: "games-a-z" },
  { key: "quick", type: "games-with-tag", tag: "quick" },
  { key: "two", type: "games-with-tag", tag: "two" },
  { key: "groups", type: "games-with-tag", tag: "groups" },
  { key: "language", type: "games-by-language" },
  { key: "players", type: "games-by-players" },
  { key: "online", type: "games-with-tag", tag: "online" },
  // Games without a folder yet, shown as "coming soon" (names: menu.soon.<key>)
  { key: "nogear", type: "games-with-tag", tag: "nogear", soon: ["neverhaveiever", "mostlikely", "paranoia"] },
  { key: "sheets", type: "games-with-scoresheet" },
  {
    key: "diceOnline",
    type: "info-page",
    script: "dice-online.js",
    style: "dice-online.css",
    sections: [
      { id: "tool", nav: "toolNav", figure: "diceOnlineTool" },
      { id: "about", nav: "aboutNav", h: "aboutH", lead: "aboutLead", content: [{ list: "about" }, { note: "aboutNote" }] },
      "faq",
    ],
    next: { h: "nextH", p: "nextP", btn: "nextBtn", page: "dice" },
  },
  // Score sheet for the brand-name game Yahtzee (same boxes as Kniffel, plus 100 per further Yahtzee)
  {
    key: "yahtzeeSheet",
    type: "info-page",
    draft: true,
    script: "yahtzee-sheet.js",
    style: "core/sheet.css",
    sections: [
      { id: "sheet", nav: "sheetNav", figure: "yahtzeeSheet" },
      "faq",
    ],
  },
  { key: "cards", type: "games-in-category", tag: "cards" },
  { key: "dice", type: "games-in-category", tag: "dice" },
  { key: "drinking", type: "games-in-category", tag: "drinking" },
  // Best-of lists, comparisons, advice: one file per article in hub/guide/
  { key: "guide", type: "guide-overview" },
  // Games from the shop: link to the publisher's rules plus our own text, one folder per game in hub/commercial/
  { key: "commercial", type: "commercial-overview", draft: true },
];

/** Menu "Find" (and the box "Find more games" on the filter pages, and the quick filters on the start
 *  page): page keys in this order, in three columns of three. A key without a page (finder) shows "soon".
 *  Labels: menu.json findItems.<key> { label, sub? }. */
export const FIND_MENU = ["allGames", "finder", "quick", "players", "two", "groups", "online", "nogear", "language"];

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
      { icon: "die", label: "diceOnline", page: "diceOnline" },
    ],
  },
  {
    h: "learnH",
    items: [
      { icon: "print", label: "print", sub: "printSub", page: "print" },
      { icon: "quiz", label: "quiz", sub: "quizSub" },
    ],
  },
  {
    h: "hostelgamesH",
    items: [
      { icon: "offline", label: "offline", sub: "offlineSub", page: "offline" },
      { icon: "guide", label: "guide", sub: "guideSub", page: "guide" },
      { icon: "sheet", label: "commercial", sub: "commercialSub", page: "commercial" },
    ],
  },
];

/** Footer columns besides "Popular games" (MENU in data.js): "Find a game" (page keys, labels from
 *  findItems) and "Game helpers" (entries like MORE_MENU). "Games" are the categories, A–Z and play online. */
export const FOOTER = {
  find: ["two", "groups", "quick", "nogear", "language"],
  helpers: [
    { label: "whoStarts", page: "whoStarts" },
    { label: "sheetsOnline", page: "sheets" },
    { label: "diceOnline", page: "diceOnline" },
    { label: "offline", page: "offline" },
    { label: "print", page: "print" },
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
    if (["games-with-tag", "games-in-category"].includes(page.type) && !page.tag) problems.push(`${page.key}: type ${page.type} needs a tag`);
    if (page.type === "info-page" && !page.sections?.length) problems.push(`${page.key}: an info page needs sections`);
    for (const d of page.downloads ?? []) if (!d.files?.en) problems.push(`${page.key}: download ${d.key} needs an English file`);
  }
  for (const page of pages) {
    if (page.next?.page && !keys.has(page.next.page)) problems.push(`${page.key}: next page "${page.next.page}" does not exist`);
  }
  for (const item of [...MORE_MENU.flatMap((g) => g.items), ...FOOTER.helpers]) {
    if (item.page && !keys.has(item.page)) problems.push(`menu/footer: no page "${item.page}"`);
  }
  for (const key of FOOTER.find) if (!keys.has(key)) problems.push(`footer: no page "${key}"`);
  return problems;
}
