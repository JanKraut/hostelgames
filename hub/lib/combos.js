// Landing pages for popular combinations of filters ("card games for 3 players"), for search engines: an own
// address below the category, a heading, a few paragraphs (above the list) and the games that match. Not in the
// header menu; linked from the category and filter pages. Texts of all of them: hub/i18n/<code>/combos.json,
// <key> { slug, seoT, seoD, h1, sub, label (text of links to the page), about: [paragraphs] }.
//
// New combination: an entry in COMBOS and its texts in every language of the hub.
//   key      its texts
//   parent   the category page (hub/lib/pages.js) or combination it sits below; none: below the language folder
//   all      tags a game must all have (core gameTags: cards, dice, drinking, two, groups …)
//   any      tags of which a game needs at least one
//   players  a game must be playable with exactly this many
//   games    only these games (for what no tag says, e.g. "played with cards")
//   also     further links on the page: keys of combinations or hub pages
//   draft    only in the preview, not on hostelgames.com
export const COMBOS = [
  { key: "cards2", parent: "cards", all: ["cards", "two"], draft: true },
  { key: "cards3", parent: "cards", all: ["cards"], players: 3, draft: true },
  { key: "cards4", parent: "cards", all: ["cards"], players: 4, draft: true },
  { key: "cardsGroups", parent: "cards", all: ["cards", "groups"], draft: true },
  // New drinking games played with a deck of cards: add them to "games" here
  { key: "drinkingCards", parent: "drinking", all: ["drinking"], games: ["kingscup"], draft: true },
  { key: "drinking2", parent: "drinking", all: ["drinking", "two"], also: ["cards2", "dice2", "two"], draft: true },
  { key: "drinking4", parent: "drinking", all: ["drinking"], players: 4, draft: true },
  { key: "dice2", parent: "dice", all: ["dice", "two"], draft: true },
  { key: "dice4", parent: "dice", all: ["dice"], players: 4, draft: true },
  { key: "travel", any: ["cards", "dice"], draft: true },
  { key: "travel2", parent: "travel", any: ["cards", "dice"], all: ["two"], draft: true },
];

/** The combinations a site builds: all in the preview, without drafts on hostelgames.com. */
export const shownCombos = (site, combos = COMBOS) => combos.filter((combo) => !(combo.draft && site.indexable));

/** Does a game (with its tags and players) belong to the combination? */
export function inCombo(combo, game) {
  if (combo.games && !combo.games.includes(game.slug)) return false;
  if (combo.players && !(game.players && game.players.min <= combo.players && game.players.max >= combo.players)) return false;
  if (combo.any && !combo.any.some((tag) => game.tags.includes(tag))) return false;
  return (combo.all ?? []).every((tag) => game.tags.includes(tag));
}

/**
 * One route per combination and language. pageSubpaths(key) = folders of a hub page ({ en: "card-games/", … });
 * a parent combination must come before its children in the list. taken: folders that are already used
 * (paths of games, language codes) and must not be a top-level address of a combination.
 */
export function comboRoutes(languages, combos, pageSubpaths, taken = []) {
  const folders = {};
  return combos.flatMap((combo) => {
    const parent = combo.parent ? folders[combo.parent] ?? pageSubpaths(combo.parent) : null;
    const subpaths = Object.fromEntries(
      languages.map((lang) => {
        const slug = lang.t.combos?.[combo.key]?.slug;
        if (!/^[a-z0-9-]+$/.test(slug ?? "")) throw new Error(`combos.${combo.key}.slug (${lang.code}) must be lower case letters, digits and "-"`);
        if (!parent && taken.includes(slug)) throw new Error(`hub: combos.${combo.key}.slug (${lang.code}) "${slug}" is a game or a language`);
        return [lang.code, `${parent ? parent[lang.code] : ""}${slug}/`];
      }),
    );
    folders[combo.key] = subpaths;
    return languages.map((lang) => ({
      key: combo.key,
      lang,
      subpath: subpaths[lang.code],
      subpaths,
      path: lang.path + subpaths[lang.code],
      title: lang.t.combos[combo.key].seoT,
      description: lang.t.combos[combo.key].seoD,
      combo,
    }));
  });
}
