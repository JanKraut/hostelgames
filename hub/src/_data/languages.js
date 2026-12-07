// The languages of the hub: codes from hub/hub.json ("languages"), flag, name and order
// from @hostelgames/core. English at /, every other language at /<code>/.
//
// Names and taglines of the games (t.games.<slug>.name / .tagline) come from the games
// themselves (gameTitle in @hostelgames/core/games: "name" or "h1" and "tagline" in
// games/<slug>/src/_data/i18n/<code>/common.json, else English, else game.json), so they are
// written only once. games.<slug> in the hub's own common.json still wins, for the rare text
// the hub needs to say differently or a language the game doesn't have (e.g. es).
import { readFileSync } from "node:fs";
import games, { gameTitle } from "@hostelgames/core/games";
import { createLanguages } from "@hostelgames/core/languages";
import site from "./site.js";

const hub = JSON.parse(readFileSync(new URL("../../hub.json", import.meta.url), "utf8"));
const all = games();

export default createLanguages({ ...site, game: { languages: hub.languages } }, new URL("./i18n/", import.meta.url)).map((lang) => {
  const own = lang.t.games ?? {};
  const fromGames = Object.fromEntries(all.map((game) => [game.slug, { ...gameTitle(game, lang.code), ...own[game.slug] }]));
  return { ...lang, t: { ...lang.t, games: { ...own, ...fromGames } } };
});
