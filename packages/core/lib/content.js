// Content of the rules, strategy, quick start, more and variants pages as data (game.json), independent of the
// static site generator. A core component (components/ContentPage.astro) builds each page from it; what
// is special to one game stands in the game's page file (figures/rules.astro, strategy.astro,
// quickstart.astro) as a named part ({name === "<name>" && …}), called by { "figure": "<name>" }.
//
// Rules page    game.json "sections":         [{ id, h, lead?, content: [block …] }, "variants", "faq", "practice"]
// Strategy page game.json "strategySections": [{ id, h, lead?, content: [block …] }, "mistakes"]
// More page     game.json "moreSections":     [{ id, h, lead?, content: [block …] }, "faq"] – about the game, house rules
//                                             for the hostel, advanced rules, other numbers of players, names, more questions
// Variants page game.json "variantsSections": [{ id, h, lead?, content: [block …] }] – only for games whose variants fill
//                                             a page of their own (Schafkopf, Doppelkopf)
// Adults page   game.json "adultsSections":   [{ id, h, lead?, content: [block …] }] – questions or tasks only for adults (party
//                                             games), kept off the other pages so they stay family friendly
// Own pages     game.json "<page>Sections":   [{ id, h, lead?, content: [block …] }, "faq"] – pages only this game has, named in
//                                             "pages", e.g. "ideas" → "ideasSections" (lib/routes.js isOwnPage)
// Quick start   game.json "quickstart":       { two?: false, content: [quick block …] }
//
// A section is an object with its anchor (id), heading (h) and optional lead text, or the anchor of a
// standard section as a plain string (rules: variants, faq, practice = quiz; strategy: mistakes; more: faq).
//
// Blocks of a section, in the order they stand on the page:
//   { "p": key }        paragraph                      { "lead": key }   lead paragraph
//   { "note": key }     small note (p.note)            { "warn": key }   highlighted note (p.notup)
//   { "game": key }     note that leads to another game: "… [Arschloch-Regeln](asshole)." (GameNote.astro)
//   { "sub": key }      sub heading (h3.sub; closer when it opens a section, see resolveBlocks)
//   { "list": key }     list (ul.rules) of a list of texts, or { "list": [key …] } of single texts
//   { "steps": key }    numbered steps (list of { h, p })
//   { "strats": key }   strategy tips (list of texts)  { "figure": name } special part of the game
// Quick start blocks:
//   { "rule": [h, p], "icon": "1×" }       highlighted rule with a big icon (chRule)
//   { "block": h, "text"?: key, "content"?: [{ "p" | "note" | "figure" } …] }   block with heading (chBlock)
//   { "figure": name }
//
// Keys are paths in the texts of the page (rules → t.rules, strategy → t.strategy, more → t.more, variants →
// t.variants, adults → t.adults, an own page → t.<page>, quick start → t.quick), e.g. "setupP" or "phases.0.h". A key starting with "/" starts at the top of the texts:
// "/rules.winH", "/goal". Only text keys and block names stand in the data – no conditions, no
// classes, no HTML: anything else is a figure.
import { isContentPage, isOwnPage } from "./routes.js";

/** Field of game.json with the content of each page. */
export const CONTENT_FIELDS = { rules: "sections", strategy: "strategySections", more: "moreSections", variants: "variantsSections", adults: "adultsSections", quickstart: "quickstart" };
/** Pages made of sections with a section bar (all but the quick start). */
export const SECTION_PAGES = ["rules", "strategy", "more", "variants", "adults"];
/** Texts of each page (lang.t.<namespace>). */
export const NAMESPACES = { rules: "rules", strategy: "strategy", more: "more", variants: "variants", adults: "adults", quickstart: "quick" };
/** Standard sections, written as a plain anchor. */
export const STANDARD_SECTIONS = { rules: ["variants", "faq", "practice"], strategy: ["mistakes"], more: ["faq"], variants: [], adults: [] };

/** The same for any page, the game's own included ("ideas" → "ideasSections", t.ideas, standard section faq). */
export const fieldOf = (page) => CONTENT_FIELDS[page] ?? `${page}Sections`;
export const namespaceOf = (page) => NAMESPACES[page] ?? page;
const standardSectionsOf = (page) => STANDARD_SECTIONS[page] ?? ["faq"];
/** Pages of a game made of sections with a section bar, in the order of "pages". */
export const sectionPagesOf = (game) => (game.pages ?? []).filter((page) => page !== "quickstart" && isContentPage(page));

const SECTION_BLOCKS = ["p", "lead", "note", "warn", "game", "sub", "list", "steps", "strats", "figure"];
const QUICK_BLOCKS = ["rule", "block", "figure"];
const QUICK_INNER = ["p", "note", "figure"];

/** Anchor of a section entry (plain string or { id }). */
export const sectionId = (entry) => (typeof entry === "string" ? entry : entry?.id);

/** Takes the content out of a game.json (lib/games.js readGame): game.content.<page> keeps the
 *  sections with their content, game.sections / game.strategySections / … stay plain lists of anchors. */
export function splitContent(game) {
  game.content = {};
  for (const page of [...SECTION_PAGES, ...(Array.isArray(game.pages) ? game.pages.filter(isOwnPage) : [])]) {
    const value = game[fieldOf(page)];
    if (Array.isArray(value) && value.some((entry) => entry && typeof entry === "object")) {
      game.content[page] = value;
      game[fieldOf(page)] = value.map(sectionId);
    }
  }
  if (game.quickstart !== undefined) {
    game.content.quickstart = game.quickstart;
    delete game.quickstart;
  }
  return game;
}

/** Whether a page of the game is built from data (otherwise its page file is the whole page). */
export const fromData = (game, page) => Boolean(game.content?.[page]);

/** Text of a key on a page (see top). */
export function textOf(t, page, key) {
  const path = key.startsWith("/") ? key.slice(1).split(".") : [namespaceOf(page), ...key.split(".")];
  return path.reduce((value, part) => value?.[part], t);
}

const kindOf = (block, allowed) => {
  const kinds = Object.keys(block).filter((field) => allowed.includes(field));
  return kinds.length === 1 ? kinds[0] : null;
};

/** Problems with the content of a page (game.json), for lib/games.js. */
export function contentProblems(game, page) {
  const problems = [];
  const value = game.content?.[page];
  const where = fieldOf(page);
  const checkBlocks = (blocks, allowed, at) => {
    if (!Array.isArray(blocks)) return problems.push(`${at}: "content" must be a list of blocks`);
    blocks.forEach((block, i) => {
      const kind = block && typeof block === "object" && kindOf(block, allowed);
      if (!kind) return problems.push(`${at}.content[${i}]: one of ${allowed.join(", ")}`);
      if (kind === "block" && block.content) checkBlocks(block.content, QUICK_INNER, `${at}.content[${i}]`);
    });
  };
  if (page === "quickstart") {
    if (value) checkBlocks(value.content, QUICK_BLOCKS, where);
    return problems;
  }
  if (!fromData(game, page)) return problems;
  value.forEach((entry, i) => {
    if (typeof entry === "string") {
      if (!standardSectionsOf(page).includes(entry)) problems.push(`${where}[${i}]: "${entry}" needs { "id", "h", "content" } (standard sections: ${standardSectionsOf(page).join(", ")})`);
      return;
    }
    if (!entry.id || !entry.h) problems.push(`${where}[${i}]: "id" and "h" are needed`);
    checkBlocks(entry.content ?? [], SECTION_BLOCKS, `${where}[${i}]`);
  });
  return problems;
}

/** Names of the figures (special parts) a page calls, in order. */
export function figuresOf(game, page) {
  if (!fromData(game, page)) return [];
  const value = game.content[page];
  const blocks = page === "quickstart" ? value.content : value.filter((entry) => typeof entry === "object").flatMap((entry) => (entry.content ?? []).map((block) => ({ ...block, section: entry.id })));
  return blocks.flatMap((block) => [block, ...(block.content ?? []).map((inner) => ({ ...inner, section: block.section }))]).filter((block) => block.figure).map((block) => ({ name: block.figure, section: block.section }));
}

/** Every text key a page uses (for npm run check). */
export function contentKeys(game, page) {
  if (!fromData(game, page)) return [];
  const value = game.content[page];
  const keysOf = (blocks) =>
    (blocks ?? []).flatMap((block) => {
      if (block.figure) return [];
      if (block.list) return [block.list].flat();
      if (block.rule) return block.rule;
      if (block.block) return [block.block, ...(block.text ? [block.text] : []), ...keysOf(block.content)];
      return Object.values(block).filter((v) => typeof v === "string");
    });
  if (page === "quickstart") return ["h", ...keysOf(value.content)];
  return value.filter((entry) => typeof entry === "object").flatMap((entry) => [entry.h, ...(entry.lead ? [entry.lead] : []), ...keysOf(entry.content)]);
}

/** Blocks with their texts, ready for the components: { type, text | texts | name, first? }. */
function resolveBlocks(blocks, t, page, allowed, lead) {
  return (blocks ?? []).map((block, i) => {
    const type = kindOf(block, allowed);
    const key = block[type];
    const out = { type };
    if (type === "figure") out.name = key;
    else if (type === "list") out.texts = Array.isArray(key) ? key.map((k) => textOf(t, page, k)) : textOf(t, page, key);
    else if (type === "rule") Object.assign(out, { h: textOf(t, page, key[0]), text: textOf(t, page, key[1]), icon: block.icon });
    else if (type === "block") Object.assign(out, { h: textOf(t, page, key), text: block.text ? textOf(t, page, block.text) : "", content: resolveBlocks(block.content, t, page, QUICK_INNER) });
    else out.text = textOf(t, page, key);
    // Opening sub heading sits closer (h3.sub.first): on the rules page only without a lead, on the
    // other pages always (as the strategy pages were built by hand).
    if (type === "sub") out.first = i === 0 && (!lead || page !== "rules");
    return out;
  });
}

/** Sections of a page made of sections (SECTION_PAGES) with their texts:
 *  [{ id, standard: true } | { id, h, lead, blocks: [resolved block …] }]. */
export function sectionsOf(game, page, t) {
  return game.content[page].map((entry) => {
    if (typeof entry === "string") return { id: entry, standard: true };
    const lead = entry.lead ? textOf(t, page, entry.lead) : "";
    return { id: entry.id, h: textOf(t, page, entry.h), lead, blocks: resolveBlocks(entry.content, t, page, SECTION_BLOCKS, lead) };
  });
}

/** The quick start: { two, heading, blocks: [resolved block …] }. */
export function quickOf(game, t) {
  const value = game.content.quickstart;
  return { two: value.two !== false, heading: t.quick?.h, blocks: resolveBlocks(value.content, t, "quickstart", QUICK_BLOCKS) };
}

