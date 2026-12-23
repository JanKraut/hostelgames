// "Weiter"-Kästen (#next-steps) at the end of every page of a game: always two, always from here.
// The layout puts them before the share box (layouts/Game.astro); games never build their own
// (npm run check fails on nextSteps( in a game page, siteTests checks the links of every page).
//
// Which pages, in this order, the first two that the game has (game.json "pages"):
//   rules       strategy, score sheet – or the game against bots if there is no score sheet, quick start, the game's own
//               pages (in the order of "pages"), adults, more
//   strategy    rules, score sheet – or the game against bots if there is no score sheet, quick start
//   quickstart  rules, score sheet, strategy
//   more        variants, rules, strategy, adults
//   variants    rules, more
//   adults      rules, more
//   own pages   rules, the game's other own pages, more
//   scoresheet  rules, quick start
//   play        rules, quick start
//
// Texts: cta<Target>H / …P / …Btn (Target: Rules, Strat, Quick, Sheet, Play, More, Variants, Adults; an own page: Ideas for "ideas"). Looked up in the texts of
// the page itself first (rules, strategy, quick, sheet, game), then in the standard texts under "next"
// (score sheet and game against bots), then in strategy, quick, rules, sheet, game – so a game writes a
// text once and every page uses it.

import { SUBPATHS, isOwnPage, subpathOf } from "./routes.js";

const ORDER = {
  rules: ["strategy", "tool", "quickstart", "own", "adults", "more"],
  strategy: ["rules", "tool", "quickstart"],
  quickstart: ["rules", "scoresheet", "strategy"],
  more: ["variants", "rules", "strategy", "adults"],
  variants: ["rules", "more"],
  adults: ["rules", "more"],
  scoresheet: ["rules", "quickstart"],
  play: ["rules", "quickstart"],
};

const TARGET = { rules: "Rules", strategy: "Strat", quickstart: "Quick", scoresheet: "Sheet", play: "Play", more: "More", variants: "Variants", adults: "Adults" };
const NAMESPACE = { rules: "rules", strategy: "strategy", quickstart: "quick", scoresheet: "sheet", play: "game", more: "more", variants: "variants", adults: "adults" };

/** Page name ("rules", "strategy" …) of a sub path ("", "strategy/" …). */
export const pageOfSub = (sub) => Object.keys(SUBPATHS).find((page) => SUBPATHS[page] === (sub || "")) ?? sub.replace(/\/$/, "");

/** The pages the two boxes on `page` lead to, e.g. nextTargets("rules", pages) → ["strategy", "scoresheet"]. */
export function nextTargets(page, pages) {
  const has = (name) => name === "rules" || pages.includes(name);
  const tool = has("scoresheet") ? "scoresheet" : has("play") ? "play" : null;
  const order = isOwnPage(page) ? ["rules", "own", "more"] : ORDER[page];
  return order
    .flatMap((name) => (name === "tool" ? [tool] : name === "own" ? pages.filter(isOwnPage) : [name]))
    .filter((name) => name && name !== page && has(name))
    .slice(0, 2);
}

/** Text cta<Target><part> as seen from `page` (see top). Throws when no text exists at all. */
export function nextText(t, page, target, part) {
  const key = `cta${TARGET[target] ?? target[0].toUpperCase() + target.slice(1)}${part}`;
  const spaces = [...new Set([NAMESPACE[page] ?? page, "next", "strategy", "quick", "rules", "sheet", "game"])];
  for (const space of spaces) {
    const text = t?.[space]?.[key];
    if (typeof text === "string" && text) return text;
  }
  throw new Error(`next steps: no text "${key}" for ${target} on the page ${page}`);
}

/** [[heading, text, href, button], …] for NextSteps.astro; `path` = language folder, e.g. "/de/",
 *  `pages` = the pages the game has in this language (lib/routes.js pagesIn). */
export function nextStepItems(t, path, sub, pages) {
  const page = pageOfSub(sub);
  return nextTargets(page, pages).map((target) => [
    nextText(t, page, target, "H"),
    nextText(t, page, target, "P"),
    path + subpathOf(target),
    nextText(t, page, target, "Btn"),
  ]);
}
