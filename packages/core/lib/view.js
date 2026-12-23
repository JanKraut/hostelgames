// What the pages show, worked out outside the components: lists, links, texts picked by page and the
// head of a page. The components only print what these functions return – no
// lists built in markup, no lookups with computed keys, no decisions over several values.
// They (components/, layouts/) import what they need from here.
//
// Rule of thumb for components: printing a value, an optional element ({text && …}), a loop over a list
// from here and a class chosen by one flag stay in the component; everything else comes from here.

import { fieldOf, namespaceOf, sectionPagesOf } from "./content.js";
import { isContentPage, isOwnPage, pagesIn, subpathOf } from "./routes.js";

/** Suits shown in red (hearts, diamonds). */
const RED = /[♥♦]/;

/** Whether a suit (or a group like "♥♦") is red. */
export const isRed = (suit) => RED.test(suit ?? "");

/** The Bavarian suits (Schafkopf), written by name: they have no characters like ♣ ♠ ♥ ♦ and are drawn by CSS
 *  (.bav in assets/css/03-game-pieces.css). Same list in assets/quiz.js. */
export const BAVARIAN_SUITS = ["eichel", "gras", "herz", "schellen"];

/** How components/Suit.astro shows a suit: { bav: classes } for a Bavarian suit ("eichel"), else { text } (♣, "♥♦", ""). */
export const suitOf = (suit) => (BAVARIAN_SUITS.includes(suit) ? { bav: `bav bav-${suit}` } : { text: suit ?? "" });

/** Pips 1–9 in the 3 × 3 grid of a die, row by row, for the faces 1 to 6 (0 = a die still to roll). */
const PIPS = [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

/** The nine places of a die showing n: true = pip. */
export function diePips(n) {
  const pips = PIPS[n] ?? [];
  return Array.from({ length: 9 }, (_, i) => pips.includes(i + 1));
}

// ---------- Head of a page ----------

/** Attributes of <main> on a page of a game: the layout writes it around the page's content (Game.astro),
 *  followed by the "Weiter"-Kästen and the share box. */
export function mainAttributes(page) {
  if (page === "scoresheet") return { class: "wrap sheet", id: "sheet" };
  if (page === "play") return { class: "wrap game" };
  if (page === "quickstart") return { class: "wrap quick" };
  return { class: "wrap" };
}

/** Data for a <script type="application/json"> or JSON-LD block (set:html): JSON with <, > and & escaped, so a text
 *  containing "</script>" cannot end the block early. JSON.parse reads it unchanged. */
export function scriptJson(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

/** The three font files every page needs first (body text, bold and headings), preloaded in <head>. */
export const CORE_FONTS = ["manrope-latin-400-normal.woff2", "manrope-latin-700-normal.woff2", "manrope-latin-800-normal.woff2"];

/** <link rel="alternate"> of a page in every language: [{ hreflang, href }], x-default last.
 *  subpathOf(lang) = folder of the page in that language ("" = start page). */
export function alternateLinks(languages, subpathOf) {
  const links = languages.map((l) => ({ hreflang: l.htmlLang, href: l.url + subpathOf(l) }));
  return [...links, { hreflang: "x-default", href: languages[0].url + subpathOf(languages[0]) }];
}

/** Class of the <header> of a game page by its kind (lib/routes.js HEADS). */
export const headerClass = (head) => ({ sheet: "hero hero-small", play: "hero hero-small", notfound: "hero notfound" })[head] ?? "hero";

/** Who writes the texts of every page (author of an Article): the Hostelgames brand. */
export const AUTHOR = { "@type": "Organization", name: "Hostelgames", url: "https://hostelgames.com/" };

/** BreadcrumbList (schema.org) from [{ name, url }], or null with fewer than two steps (a start page). */
export function breadcrumbList(steps) {
  const list = steps.filter((step) => step && step.name && step.url);
  if (list.length < 2) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((step, i) => ({ "@type": "ListItem", position: i + 1, name: step.name, item: step.url })),
  };
}

/** Name of a page of a game in the breadcrumb: its tab label (pgRules … in the game's texts, navPlay from the header). */
const pageLabel = (t = {}, navT = {}, sub) =>
  ({ "strategy/": t.pgStrategy, "quickstart/": t.pgQuick, "more/": t.navMore, "variants/": t.rules?.varH, "adults/": t.pgAdults, "scoresheet/": t.pgSheet, "play/": navT.navPlay })[sub] ?? t[sub.replace(/\/$/, "")]?.tab;

/**
 * Structured data of a game page (schema.org, JSON-LD in layouts/Game.astro), a list:
 *   start page of every language   WebSite (name, address, language, description, publisher)
 *   rules, strategy, quick start, more, variants, adults, own pages   Article (headline, description, language, address, image, author, publisher)
 *   every page below the start page and every page of a game below hostelgames.com   BreadcrumbList:
 *     Hostelgames (hub start page, only for games without their own domain) › game › page
 * No HowTo and no FAQPage: Google shows neither as a rich result any more.
 */
export function gameStructuredData({ site, lang, sub = "", pageTitle, pageDescription, navT = {}, image }) {
  const game = site.game;
  const url = lang.url + sub;
  const publisher = { "@type": "Organization", name: "Mut im Rucksack", url: "https://mut-im-rucksack.de/" };
  const out = [];
  if (sub === "") {
    out.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: game.name,
      alternateName: game.alternateName,
      url: lang.url,
      description: pageDescription,
      inLanguage: lang.htmlLang,
      publisher,
    });
  }
  if (game.pages.some((page) => subpathOf(page) === sub && isContentPage(page))) {
    out.push({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: pageTitle,
      description: pageDescription,
      inLanguage: lang.htmlLang,
      url,
      mainEntityOfPage: url,
      ...(image ? { image } : {}),
      author: AUTHOR,
      publisher,
    });
  }
  const hub = !game.domain && site.hubUrl ? { name: "Hostelgames", url: site.hubUrl(lang.code) } : null;
  out.push(breadcrumbList([hub, { name: game.name, url: lang.url }, sub ? { name: pageLabel(lang.t, navT, sub), url } : null]));
  return out.filter(Boolean);
}

/**
 * Everything in <head> of a game page that depends on the page (layouts/Game.astro):
 *   noindex     previews, drafts and the 404 page are not listed by search engines
 *   canonical, alternates   address of the page and of its other languages (not on the 404 page)
 *   ogImage     { url, alt } or null
 *   jsonLd      structured data of the page (schema.org), a list: see gameStructuredData
 *   redirect    the language redirect (components/LangRedirect.astro) on the pages in English
 *   stylesheets every stylesheet of the page in order (without ?v=…)
 *   sectionNav  "rules", "strategy", "more" … or an own page: the section bar under the header, else null
 *  languages = the languages that offer this page (lib/routes.js gameRoutes)
 */
export function gameHead({ site, lang, languages, subpath = "", notFound = false, pageTitle, pageDescription, navT = {}, ogImage, siteFiles, styles }) {
  const game = site.game;
  const sub = subpath || "";
  // Own image of the game, else (a game below hostelgames.com) the default image of the hub.
  const image = ogImage || siteFiles?.ogImage;
  const hubImage = !image && !game.domain && site.hubUrl ? site.hubUrl("en") + "assets/og-image.png" : null;
  const ogImageUrl = image ? site.origin + site.pathPrefix + image : hubImage;
  return {
    noindex: !site.indexable || game.status !== "live" || Boolean(notFound),
    canonical: notFound ? null : lang.url + sub,
    alternates: notFound ? [] : alternateLinks(languages, () => sub),
    ogImage: notFound || !ogImageUrl ? null : { url: ogImageUrl },
    ogAlternates: lang.ogLocale ? languages.filter((l) => l.code !== lang.code && l.ogLocale && l.ogLocale !== lang.ogLocale).map((l) => l.ogLocale) : [],
    jsonLd: notFound ? [] : gameStructuredData({ site, lang, sub, pageTitle, pageDescription, navT, image: ogImageUrl }),
    redirect: lang.path === "/" && !notFound,
    stylesheets: [
      "/assets/core/core.css",
      ...(sub === "scoresheet/" ? ["/assets/core/sheet.css"] : []),
      ...(sub === "play/" ? ["/assets/core/play.css"] : []),
      "/assets/styles.css",
      ...(styles ?? []),
    ],
    sectionNav: notFound ? null : sectionPagesOf(game).find((page) => subpathOf(page) === sub && game[fieldOf(page)]) ?? null,
  };
}

/** Targets of the language redirect (components/LangRedirect.astro): [{ code, path, sub }] – path = the
 *  language folder with the path prefix, sub = folder of the page in that language. */
export function redirectTargets(languages, site, subpath, subpaths) {
  return languages.map((l) => ({
    code: l.code,
    path: site.pathPrefix + l.path.replace("/", ""),
    sub: subpaths ? subpaths[l.code] ?? "" : subpath || "",
  }));
}

/** Entries of the language menu (components/LangMenu.astro): the same page in every language.
 *  subpaths = { code: folder } for pages whose folder is translated (hub), else subpath. */
export function languageLinks(languages, lang, subpath, subpaths) {
  return languages.map((l) => ({
    href: l.path + (subpaths ? subpaths[l.code] ?? "" : subpath || ""),
    code: l.code,
    htmlLang: l.htmlLang,
    name: l.name,
    current: l.code === lang.code,
  }));
}

// ---------- Header of a game page ----------

/** Links to the pages of a game (SiteHead.astro), in the order of "pages" in game.json, the game
 *  against bots last as "Play online": [{ href, label, current, play }]; empty with only one page.
 *  The page "variants" has no tab: "more" leads to it. t = texts of the page, nt = header texts (nav.t),
 *  here = sub path of the page, code = language (pages this language does not have yet are left out). */
export function pageTabs(game, t, nt, langPath, here = "", code) {
  const known = { rules: ["", t.pgRules], strategy: ["strategy/", t.pgStrategy], quickstart: ["quickstart/", t.pgQuick], adults: ["adults/", t.pgAdults], more: ["more/", t.navMore], scoresheet: ["scoresheet/", t.pgSheet] };
  const pages = pagesIn(game, code);
  for (const page of pages.filter(isOwnPage)) known[page] = [subpathOf(page), t[page]?.tab];
  const tabs = pages.filter((name) => known[name]).map((name) => [...known[name], false]);
  if (pages.includes("play")) tabs.push(["play/", nt.navPlay, true]);
  if (tabs.length < 2) return [];
  return tabs.map(([sub, label, play]) => ({ href: langPath + sub, label, current: sub === (here || ""), play }));
}

// ---------- Footer of a game page ----------

/** Heading of the footer's "next game" block (GameFooter.astro): footer.againH with the game's name,
 *  e.g. "Not Shithead again?"; empty without a game. */
export function footerHeading(t, game) {
  return game ? t.footer.againH.replace("{name}", game.name) : "";
}

/** Game categories in the menu "All games" (SiteHead.astro): [{ href, emoji, label }]. */
export function menuCategories(categories, nt) {
  const names = { cards: ["🃏", nt.navCards], dice: ["🎲", nt.navDice], drinking: ["🍻", nt.navDrinking] };
  return categories.map((cat) => ({ href: cat.href, emoji: names[cat.key][0], label: names[cat.key][1] }));
}

/** Title, second line and intro of the big header (HeadHero.astro) by page:
 *  rules rules.h1 + rules.h1sub, quick start h1 (never a second line), other pages <page>.h1 + .h1sub; intro sub / <page>.sub. */
export function heroTexts(t, subpath = "") {
  if (!subpath) return { heading: t.rules?.h1, second: t.rules?.h1sub, intro: t.sub };
  if (subpath === "quickstart/") return { heading: t.h1, second: "", intro: t.sub };
  const texts = t[subpath.replaceAll("/", "")] ?? {};
  return { heading: texts.h1, second: texts.h1sub, intro: texts.sub };
}

/** Fact sheet (Factsheet.astro) from game.json "factsheet" and the texts `info`:
 *  { id, scales: [{ from, to, value }], groups: [{ players, mode, people }] }. */
export function factsheetOf(info, factsheet) {
  return {
    id: factsheet.id || "factsheet",
    scales: (factsheet.scales ?? []).map(([from, to, value]) => ({ from: info[from], to: info[to], value })),
    groups: [1, 2].map((n, i) => ({ players: info[`players${n}`], mode: info[`mode${n}`], people: factsheet.people?.[i] })),
  };
}

/** Kinds of link in the fact sheet's "What you need" (info.gearN), written as [text](kind):
 *  "5 dice, sheet & pen" → "[5 dice](dice), [sheet & pen](sheet)". */
export const GEAR_LINKS = ["dice", "sheet"];

/**
 * The text "What you need" (info.gearN) as parts [{ text, href }] for FactsheetGear.astro.
 * [text](dice) → the hub page "Online dice"; [text](sheet) → the game's own online score sheet if it has
 * one (pages: "scoresheet"), otherwise the hub page "Online score sheets". All of them full addresses:
 * hub pages on hostelgames.com, the own score sheet on the game's own site (e.g. https://shitheadgame.de/…).
 * @param {string} text   info.gearN
 * @param {{ game: object, home: string, hub: { dice: string, sheets: string } }} where
 *   home: the game's start page in this language (nav.gameUrl), hub: nav.links(code)
 */
export function gearParts(text = "", { game, home, hub }) {
  const href = {
    dice: game?.dice && game?.slug ? `${hub.dice}?game=${game.slug}` : hub.dice,
    sheet: game?.pages?.includes("scoresheet") ? `${home}scoresheet/` : hub.sheets,
  };
  return textParts(text, (key) => {
    if (!GEAR_LINKS.includes(key)) throw new Error(`info.gearN: unknown link "(${key})" in "${text}" (${GEAR_LINKS.join(", ")})`);
    return href[key];
  });
}

/** Splits a text with [text](key) into [{ text, href }], href from hrefOf(key), null for the text between. */
function textParts(text, hrefOf) {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([a-z0-9-]+)\)/g)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), href: null });
    parts.push({ text: m[1], href: hrefOf(m[2]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), href: null });
  return parts;
}

/** The text of a hint to another game (GameNote.astro) as parts [{ text, href }]: [text](slug) becomes a link if the site
 *  shows that game (hrefOf(slug)), otherwise only its text stays – so a hint never leads to a page that isn't live. */
export const gameNoteParts = (text = "", hrefOf) => textParts(text, (slug) => hrefOf(slug) ?? null);

// ---------- Blocks ----------

/** Links of a section bar (SectionBar.astro) from [[target, label, class?], …]: a target starting
 *  with "/" or "#" is the href itself, anything else an anchor on the page. */
export function secnavLinks(items) {
  return items.map(([target, label, cls]) => ({ href: target[0] === "/" || target[0] === "#" ? target : `#${target}`, label, cls }));
}

/** Section bar of a page: the anchors of game.json "sections" / "strategySections" / "moreSections" /
 *  "variantsSections" / "adultsSections" with their labels (rules.nav / strategy.nav / …), the quiz marked js-only. [[id, label, class], …] for SectionBar. */
export function sectionNavItems(t, game, page = "rules") {
  const ids = game[fieldOf(page)];
  const labels = t[namespaceOf(page)]?.nav;
  // "FAQ" is a standard text of the rules page, an own page need not repeat it.
  return ids.map((id) => [id, labels?.[id] ?? (id === "faq" ? t.rules?.nav?.faq : undefined), id === "practice" ? "js-only" : ""]);
}

/** Class of a special card in the cheat sheet (CheatSpecials.astro): its kind and "wide". */
export const specialClass = (item) => [item.kind, item.wide ? "wide" : ""].filter(Boolean).join(" ");

// ---------- Quiz, game against bots, score sheet ----------

/** The quiz block (Quiz.astro), or null when the game has no quiz: { h, texts, script }.
 *  Heading quiz.h, on the quick start quick.tryH if the game has it; script: the game's own
 *  assets/quiz.js (generated questions) or the core's quiz-list.js (questions in the texts). */
export function quizOf(t, subpath, siteFiles) {
  const texts = t.quiz ?? {};
  const own = Boolean(siteFiles?.quiz);
  if (!own && !texts.questions) return null;
  const h = subpath === "quickstart/" && t.quick?.tryH ? t.quick.tryH : texts.h;
  return { h, texts, script: own ? "/assets/quiz.js" : "/assets/core/quiz-list.js" };
}

/** Settings of the game against bots (BotGame.astro) with their defaults. */
export function playSettings(options = {}) {
  return {
    bots: options.bots || [1, 2, 3, 4],
    botsDefault: options.botsDefault || 2,
    levels: options.levels || ["easy", "normal"],
    levelDefault: options.levelDefault || "normal",
  };
}

/** Data the online score sheet script reads (ScoreSheet.astro, #sheet-texts). */
export const sheetData = (lang, game, texts, extra) => ({ lang: lang.code, game: game.name, t: texts, extra: extra || {} });
