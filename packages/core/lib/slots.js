// The fixed places where a game puts its own pictures into the core's blocks: art/<slot>.astro in the
// game's folder. Each slot has a default in the core (often nothing); the game's file of the same name is
// used instead (astro/page.astro finds it by its name).
//
// Other files in a game's art/ are its own parts (e.g. ring.astro of King's Cup), imported by the game's
// own files; a file there that is neither a slot nor imported anywhere is an error (npm run check) – most
// likely a misspelt slot.
//
// docs/core-components.md lists the slots for games.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const SLOTS = {
  "hero-art": "picture in the big header (HeadHero.astro)",
  "factsheet-art": "picture in the box \"What you need\" of the fact sheet",
  "factsheet-players": "the two player groups of the fact sheet",
  "factsheet-gear": "the box \"What you need\" of the fact sheet",
  "quiz-stage": "picture of a quiz question (Quiz.astro)",
  "quiz-data": "data for the game's quiz.js from other texts (no core default)",
  "notfound-art": "picture on the 404 page (GameHeadNotFound.astro)",
};

/** .astro files of a game folder (figures/, art/, pages/), as paths relative to it. */
const astroFiles = (gameDir) =>
  ["figures", "art", "pages"].flatMap((dir) => (existsSync(join(gameDir, dir)) ? readdirSync(join(gameDir, dir)).filter((f) => f.endsWith(".astro")).map((f) => `${dir}/${f}`) : []));

/** Problems with a game's art/: files that are neither a slot nor imported by another file of the game. */
export function slotProblems(gameDir) {
  const files = astroFiles(gameDir);
  const sources = files.map((file) => readFileSync(join(gameDir, file), "utf8")).join("\n");
  return files
    .filter((file) => file.startsWith("art/"))
    .map((file) => file.slice("art/".length, -".astro".length))
    .filter((name) => !SLOTS[name] && !new RegExp(`["'/]${name}\\.astro["']`).test(sources))
    .map((name) => `art/${name}.astro is neither a slot (${Object.keys(SLOTS).join(", ")}) nor imported by the game`);
}

/** Slots a game fills (files of SLOTS in its art/). */
export const filledSlots = (gameDir) =>
  existsSync(join(gameDir, "art")) ? readdirSync(join(gameDir, "art")).map((f) => f.replace(/\.astro$/, "")).filter((name) => SLOTS[name]) : [];
