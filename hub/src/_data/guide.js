// The Guide of hostelgames.com: articles that bring people to the site from search engines –
// lists ("The best hostel games"), comparisons ("Shithead or Asshole?") and guides. They get no menu
// entry of their own: the overview (guide.njk, blog view, newest first) is under "More", and the
// category and filter pages link to the articles that fit them ("Related", includes/guidelinks.njk).
//
// One entry per article below; its texts are a file of their own per language, named like its key:
// i18n/en/<key>.json, i18n/de/<key>.json (slug, seoT, seoD, h1, sub, teaser, intro, games, outro, faqH, faq).
// Its address is flat and translated like every hub page (hostelgames.com/de/<slug>/).
//
//   key         page key (texts, address)
//   type        "list", "compare" or "guide" (label and filter on the overview: guide.types.<type>)
//   date        first published, updated  last real change (shown, sorts the overview) – YYYY-MM-DD
//   status      "draft": only in the preview (GitHub Pages); "live": also on hostelgames.com
//   games       slugs of the games it presents, in this order (a list: the ranking)
//   categories  category pages it fits (cards, dice, drinking); tags  filter pages it fits (two, quick …)
//   art         small picture on the overview: cards [rank, suit] or dice faces (numbers)
import allGames, { CATEGORIES, TAGS } from "@hostelgames/core/games";
import filters from "./filters.js";
import languages from "./languages.js";
import site from "./site.js";

const TYPES = ["list", "compare", "guide"];

const ARTICLES = [
  {
    key: "best",
    type: "list",
    date: "2026-12-04",
    updated: "2026-12-04",
    status: "draft",
    games: ["shithead", "kingscup", "asshole", "cabo", "kniffel", "maumau", "cambio", "jule"],
    categories: ["cards", "dice", "drinking"],
    tags: ["groups"],
    art: [["A", "♠"], ["K", "♥"], 6],
  },
];

// Check the list once, so a typo stops the build with a clear message.
const slugs = new Set(allGames().map((game) => game.slug));
const day = /^\d{4}-\d{2}-\d{2}$/;
for (const a of ARTICLES) {
  const fail = (message) => {
    throw new Error(`hub/src/_data/guide.js, article "${a.key}": ${message}`);
  };
  if (!/^[a-zA-Z]+$/.test(a.key)) fail(`"key" must be letters only (it is also the name of its text files)`);
  if (!TYPES.includes(a.type)) fail(`"type" must be one of ${TYPES.join(", ")}`);
  if (!day.test(a.date) || !day.test(a.updated) || a.updated < a.date) fail(`"date" and "updated" must be YYYY-MM-DD, updated not before date`);
  if (!["draft", "live"].includes(a.status)) fail(`"status" must be "draft" or "live"`);
  for (const slug of a.games) if (!slugs.has(slug)) fail(`no game "${slug}" in games/`);
  for (const c of a.categories) if (!CATEGORIES.includes(c)) fail(`unknown category "${c}"`);
  for (const tag of a.tags) if (!TAGS.includes(tag)) fail(`unknown tag "${tag}"`);
}

// Shown on this site: in the preview all of them, on hostelgames.com only live ones; newest first.
const list = ARTICLES.filter((a) => !site.indexable || a.status === "live").sort((a, b) => b.updated.localeCompare(a.updated));

export default {
  types: TYPES,
  list,
  // One entry per article and language, for the pagination in article.njk
  entries: list.flatMap((article) => languages.map((lang) => ({ key: article.key, article, lang }))),
  /** The article's games in a language (name, players, soon … from filters.js), in the article's order. */
  games(article, code) {
    return article.games.map((slug) => filters.byLang[code].find((game) => game.slug === slug));
  },
  /** Articles that fit a category page or filter page, without the one given (newest first). */
  related({ category = "", tag = "", not = "" }) {
    return list.filter((a) => a.key !== not && ((category && a.categories.includes(category)) || (tag && a.tags.includes(tag))));
  },
  /** Articles sharing a category or tag with an article (for "Related" below it). */
  relatedTo(article) {
    return list.filter((a) => a.key !== article.key && (a.categories.some((c) => article.categories.includes(c)) || a.tags.some((t) => article.tags.includes(t))));
  },
  /** A date like "4. Dezember 2026" / "4 December 2026" in a language. */
  dateText(iso, code) {
    return new Date(`${iso}T12:00:00Z`).toLocaleDateString(code, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  },
};
