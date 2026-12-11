// The fixed places where a game puts its own parts into the core's blocks (src/_includes/ of the game).
// Each slot is a core include with a default (often empty); the game's file of the same name replaces it.
// Any other file in a game's _includes with the name of a core include would silently replace that
// core block – an error (npm run check). Files with names of their own (e.g. ring.njk of King's Cup,
// imported by the game itself) are allowed.
//
// docs/core-components.md lists the slots for games; another generator (Astro) gets the same list.
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SLOTS = {
  "hero-art.njk": "picture in the big header (head-hero.njk)",
  "factsheet-art.njk": "picture in the box \"What you need\" of the fact sheet",
  "factsheet-players.njk": "the two player groups of the fact sheet",
  "factsheet-gear.njk": "the box \"What you need\" of the fact sheet",
  "quiz-stage.njk": "picture of a quiz question (quiz.njk)",
  "quiz-data.njk": "data for the game's quiz.js from other texts (no core default)",
  "notfound-art.njk": "picture on the 404 page (head-notfound.njk)",
};

const CORE_INCLUDES = fileURLToPath(new URL("../includes/", import.meta.url));

/** Problems with a game's src/_includes/: files that replace a core include which is not a slot. */
export function slotProblems(includesDir) {
  if (!existsSync(includesDir)) return [];
  const core = new Set(readdirSync(CORE_INCLUDES, { recursive: true }).map(String));
  return readdirSync(includesDir, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".njk") && core.has(file) && !SLOTS[file])
    .map((file) => `src/_includes/${file} replaces the core block ${file} – only these can be replaced: ${Object.keys(SLOTS).join(", ")}`);
}

/** Slots a game fills (files of SLOTS in its src/_includes/). */
export const filledSlots = (includesDir) => (existsSync(includesDir) ? readdirSync(includesDir).filter((file) => SLOTS[file]) : []);

