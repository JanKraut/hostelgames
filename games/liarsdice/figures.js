// Daten der Sonderfälle von Liar’s Dice (aufgerufen als figures.<name>(t) in figures/*.astro). Rechnungen: bids.js.
import { chance, matches } from "./bids.js";

/** Regeln: Was geht nach „vier 3er“? [Anzahl, Zahl, erlaubt], Texte dazu in rules.raises (gleiche Reihenfolge). */
export const LAST_BID = [4, 3];
export const RAISES = [
  [5, 3, true],
  [4, 5, true],
  [5, 2, true],
  [4, 2, false],
  [3, 6, false],
];

export const raise = (t) => RAISES.map(([count, face, ok], i) => ({ count, face, ok, text: t.rules.raises[i] }));

/** Regeln: Beispielrunde. Gezählt werden die gebotene Zahl und die Einsen (goldener Rand). */
export const EXAMPLE = { bid: [6, 4], hands: [[4, 4, 1, 2, 6], [3, 4, 5, 5, 2], [1, 4, 6, 3, 3]] };
export const example = (t) =>
  EXAMPLE.hands.map((hand, i) => ({ n: t.rules.exNames[i], dice: hand.map((die) => [die, matches(die, EXAMPLE.bid[1]) ? "held" : "ld-dim"]) }));

/** Kurzanleitung: erlaubte und nicht erlaubte Gebote nach „vier 3er“. */
export const bids = (t) => t.quick.bids.map((text, i, all) => (i < all.length - 1 ? ["✓", text] : ["✗", text, "ld-no"]));

/** Strategie: Zeilen „dir fehlen 2 … 8“, Spalten 10, 15 und 20 fremde Würfel. */
export const ODDS_DICE = [10, 15, 20];
export const odds = (t) => ({
  head: t.strategy.oddsHead,
  rows: [2, 3, 4, 5, 6, 7, 8].map((need) => [
    `<strong>${need}</strong>`,
    ...ODDS_DICE.map((dice) => {
      const pct = Math.round(chance(need, dice) * 100);
      return t.strategy.oddsPct.replace("{n}", pct < 1 ? "&lt; 1" : pct > 99 ? "&gt; 99" : String(pct));
    }),
  ]),
});
