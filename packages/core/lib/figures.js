// Helpers for the data of a game's special parts (games/<slug>/figures.js): turn short tables of
// cards and text keys into the items the blocks of includes/figures.njk expect. Plain functions,
// independent of the template language.
//
//   import { cardValues, numberedRows, textCards } from "@hostelgames/core/figures";

/** Card values for cardPoints (figures.njk): [[rank, suit, value], …] → [{ cards: [[rank, suit]], value }].
 *  best: a value that is highlighted (e.g. "0" for the best card), sets best: true on those items. */
export const cardValues = (list, { best } = {}) =>
  list.map(([rank, suit, value]) => ({ cards: [[rank, suit]], value, ...(best === undefined ? {} : { best: value === best }) }));

/** Rows of a table (tariff in figures.njk) from numbered texts: <prefix>1 + <prefix>1v, <prefix>2 + … up to count. */
export const numberedRows = (texts, prefix, count) =>
  Array.from({ length: count }, (_, i) => [texts[`${prefix}${i + 1}`], texts[`${prefix}${i + 1}v`]]);

/** Rule cards (ruleCards in figures.njk) from [id, rank, suit] with texts <prefix><id>H and <prefix><id>P.
 *  withId: also id (link target card-<id>). */
export const textCards = (texts, prefix, list, { withId = false } = {}) =>
  list.map(([id, rank, suit]) => ({
    card: [rank, suit],
    ...(withId ? { id } : {}),
    h: texts[`${prefix}${id}H`],
    p: texts[`${prefix}${id}P`],
  }));

/** Chances for odds (figures.njk) from [[dice, pct], …] and the goal texts in the same order (e.g. strategy.odds). */
export const oddsItems = (goals, list) => list.map(([dice, pct], i) => ({ dice, goal: goals[i], pct }));

/** Text made safe for HTML, like Nunjucks' escape filter (for a text placed inside HTML built here). */
export const escapeHtml = (text) =>
  String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
