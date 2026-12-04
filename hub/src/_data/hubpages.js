// The hub's own pages besides the start page (text pages and tools), one folder each below
// every language folder: hostelgames.com/<path>/ and hostelgames.com/de/<path>/.
// Texts of a page: <key> in the hub's i18n (seoT, seoD, h1, sub, …).
//
// The same folders hold games without a domain of their own (hostelgames.com/kniffel/), so a
// game's path must never be one of these folders, and no folder may be a language code.
// The build stops if one is.
//
// New page: add it here, create hub/src/<path>.njk (layout: layouts/hubpage.njk) and its texts.
import games from "@hostelgames/core/games";
import { LANGUAGE_CODES } from "@hostelgames/core/languages";

export const HUB_PAGES = [
  { key: "offline", path: "offline" },
  { key: "whoStarts", path: "who-goes-first" },
];

// Folders kept free for hub pages planned for later (see content plan), so no game takes them.
export const RESERVED = ["about", "tools", "printables", "scoresheets", "quiz", "faq", "compare", "hostels", "suggest", "new", "assets"];

const taken = new Map(games().map((game) => [game.path, game.slug]));
for (const path of [...HUB_PAGES.map((page) => page.path), ...RESERVED]) {
  if (taken.has(path)) throw new Error(`hub: folder "${path}" is kept for a hub page, but game ${taken.get(path)} uses it as its path`);
  if (LANGUAGE_CODES.includes(path)) throw new Error(`hub: folder "${path}" is a language code`);
}

export default HUB_PAGES;
