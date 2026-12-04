// Filter pages of the hub ("Find" menu): every game with its filter tags (TAGS in
// @hostelgames/core/games, derived from game.json), so pages fill themselves – a new game
// appears on every page it fits.
//
//   tagPages   pages that list the games with one tag (template filter.njk, one per page and language)
//   chips      the filter buttons on "All games A–Z" (allgames.njk), in this order
//   byLang     per language code: all games sorted by their name in that language
//
// Games that are not live yet: in the preview linked as usual (marked as draft); on
// hostelgames.com shown with "soon" and without a link, so the pages don't look empty.
import allGames, { gameTags, minutesOf } from "@hostelgames/core/games";
import { LANGUAGES } from "@hostelgames/core/languages";
import languages from "./languages.js";
import site from "./site.js";

// Page key (texts: <key> in the hub's i18n, slug in _data/hubpages.js) → tag it lists
const TAG_PAGES = { quick: "quick", two: "two", groups: "groups" };

const games = allGames().map(({ dir, ...game }) => ({
  ...game,
  tags: gameTags(game),
  minutes: minutesOf(game.duration),
  soon: site.indexable && game.status !== "live",
}));

const byLang = Object.fromEntries(
  languages.map((lang) => {
    const named = games.map((game) => {
      const label = lang.t.games?.[game.slug]?.name ?? game.name;
      // First letter for the A–Z list, without accents (Ä → A); digits and signs under "#"
      const first = label.normalize("NFD")[0].toUpperCase();
      return { ...game, label, letter: /[A-Z]/.test(first) ? first : "#" };
    });
    return [lang.code, named.sort((a, b) => a.label.localeCompare(b.label, lang.code))];
  }),
);

export default {
  tagPages: Object.keys(TAG_PAGES),
  // One entry per tag page and language, for the pagination in filter.njk
  entries: Object.entries(TAG_PAGES).flatMap(([key, tag]) => languages.map((lang) => ({ key, tag, lang }))),
  chips: ["cards", "dice", "drinking", "two", "groups", "quick", "scoresheet"],
  byLang,
  /** Games of a language with a tag; live ones first, then those coming soon. */
  withTag(code, tag) {
    const list = byLang[code].filter((game) => game.tags.includes(tag));
    return [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)];
  },
  /** Every site language that at least one game offers, with its games (live first). */
  languages(code) {
    return LANGUAGES.map((l) => {
      const list = byLang[code].filter((game) => game.languages.includes(l.code));
      return { ...l, games: [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)] };
    }).filter((l) => l.games.length);
  },
};
