// Menu of hostelgames.com (includes hubnav.njk): what each game category shows.
// Games come from _data/games.js, so the menu only names games the site may show (live only
// on hostelgames.com, all in the preview); a game listed here that is not shown is skipped.
//
//   featured  big dark tile on the right (desktop) / on top (phone): a game slug; null = none
//   popular   a few games as rows with a small picture
//   popularSoon / soon  games that don't exist yet, shown with "soon" (names: menu.soon.<key>)
//   art       picture of a game: cards [rank, suit] or dice faces (numbers)
//
// "More games" = every other game of the category plus `soon`, sorted by name.
import games from "./games.js";

const CONFIG = {
  cards: {
    featured: "shithead",
    popular: ["cabo", "cambio", "president"],
    soon: ["bullshit", "poker", "romme", "skat"],
  },
  dice: {
    // The big tile is the online dice (built separately, not linked yet).
    featured: null,
    popular: ["kniffel", "jule"],
    soon: ["maexchen", "perudo", "schocken", "zehntausend"],
  },
  drinking: {
    featured: "kingscup",
    popular: [],
    popularSoon: ["busfahrer", "beerpong", "neverhaveiever"],
    soon: ["flipcup", "higherlower", "mostlikely", "paranoia", "maexchendrink", "assholedrink"],
  },
};

const ART = {
  shithead: [["10", "♥"], ["2", "♠"], ["A", "♦"]],
  kingscup: [["K", "♥"], ["K", "♠"], ["K", "♦"]],
  cabo: [["K", "♥"], ["7", "♣"]],
  cambio: [["J", "♦"], ["Q", "♠"]],
  president: [["2", "♥"], ["2", "♠"], ["2", "♣"]],
  kniffel: [5, 5],
  jule: [6, 2],
};

const shown = new Map(games.map((game) => [game.slug, game]));

function category(key) {
  const c = CONFIG[key];
  const featured = c.featured ? shown.get(c.featured) ?? null : null;
  const popular = c.popular.map((slug) => shown.get(slug)).filter(Boolean);
  const taken = new Set([c.featured, ...c.popular]);
  const more = [
    ...games.filter((game) => game.category === key && !taken.has(game.slug)).map((game) => ({ game, sort: game.name })),
    ...c.soon.map((soon) => ({ soon, sort: soon })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));
  return {
    key,
    featured,
    popular,
    popularSoon: c.popularSoon ?? [],
    more,
    // Games of this category with an online score sheet (entry "Online score sheet(s)" if any)
    sheets: games.filter((game) => game.category === key && game.pages.includes("scoresheet")),
  };
}

// Footer column "Popular games": game slugs in this order; { soon } = a game that doesn't exist
// yet (name: menu.soon.<key>, shown with "soon"). A game the site doesn't show is skipped.
const FOOTER_POPULAR = ["shithead", "cambio", "president", "cabo", { soon: "bullshit" }, "kingscup"];

// Start page: the game in the big header box (hostelgames.com/, index.njk); null = no box.
const HERO = "shithead";

export default {
  hero: shown.get(HERO) ?? null,
  categories: Object.keys(CONFIG).map(category),
  footerPopular: FOOTER_POPULAR.map((e) => (typeof e === "string" ? (shown.has(e) ? { game: shown.get(e) } : null) : e)).filter(Boolean),
  art: ART,
};
