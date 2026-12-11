// Filter pages of the hub ("Find" menu): every game with its filter tags (TAGS in
// @hostelgames/core/games, derived from game.json), so pages fill themselves – a new game
// appears on every page it fits.
//
//   tagPages   pages that list the games with one tag (template filter.njk, one per page and language)
//   categories main category pages (template category.njk): card, dice and drinking games
//   chips      the filter buttons on "All games A–Z" (allgames.njk), in this order
//   byLang     per language code: all games sorted by their name in that language
//   tagSoon    per tag page: games that don't exist yet, shown with "soon" (a page may be empty)
//   players    per language: the games for each number of players (page "By number of players")
//
// Games that are not live yet: in the preview linked as usual (marked as draft); on
// hostelgames.com shown with "soon" and without a link, so the pages don't look empty.
import allGames, { CATEGORIES, gameTags, minutesOf } from "@hostelgames/core/games";
import { LANGUAGES } from "@hostelgames/core/languages";
import languages from "./languages.js";
import site from "./site.js";
import routes from "./routes.js";

// Page key (texts: <key> in the hub's i18n, slug in _data/hubpages.js) → tag it lists
const TAG_PAGES = { quick: "quick", two: "two", groups: "groups", online: "online", nogear: "nogear" };

// Games without a folder yet, shown as "coming soon" on a tag page (names: menu.soon.<key>).
// Category pages take theirs from _data/menu.js.
const TAG_SOON = { nogear: ["neverhaveiever", "mostlikely", "paranoia"] };

// "By number of players": one section per number from 1 to PLAYERS_MAX, then one for more.
const PLAYERS_MAX = 10;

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
  // One route per tag page and language (with its tag), for the pagination in filter.njk
  entries: Object.entries(TAG_PAGES).flatMap(([key, tag]) => routes.page[key].map((route) => ({ ...route, tag }))),
  tagSoon: TAG_SOON,
  /** Sections of "By number of players": { n: 1 … PLAYERS_MAX, or "more" for larger groups, games }. */
  players(code) {
    const live = (list) => [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)];
    const known = byLang[code].filter((game) => game.players);
    const sections = Array.from({ length: PLAYERS_MAX }, (_, i) => i + 1).map((n) => ({
      n,
      games: live(known.filter((game) => game.players.min <= n && game.players.max >= n)),
    }));
    sections.push({ n: "more", games: live(known.filter((game) => game.players.max > PLAYERS_MAX)) });
    return sections;
  },
  playersMax: PLAYERS_MAX,
  // One route per category page and language, for the pagination in category.njk.
  // Page key = category key (texts: cards, dice, drinking in the hub's i18n).
  categoryEntries: CATEGORIES.flatMap((key) => routes.page[key].map((route) => ({ ...route, tag: key }))),
  // Tags offered on a category page as "narrow it down" links (to the A–Z list with ?c=…&f=…)
  refine: ["two", "groups", "quick", "scoresheet"],
  /** Games of a language with all the given tags (e.g. ["dice", "scoresheet"]); live ones first. */
  withTags(code, tags) {
    const list = byLang[code].filter((game) => tags.every((tag) => game.tags.includes(tag)));
    return [...list.filter((game) => !game.soon), ...list.filter((game) => game.soon)];
  },
  /** How many games of a language have all the given tags (e.g. ["cards", "two"]). */
  countTags(code, tags) {
    return byLang[code].filter((game) => tags.every((tag) => game.tags.includes(tag))).length;
  },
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
