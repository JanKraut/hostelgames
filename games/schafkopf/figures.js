// Daten der Sonderfälle von Schafkopf: welche Karten, Werte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
// Die Ränge Ober, Unter, König und Ass heißen je Sprache anders (rules.rO, rU, rK, rA).
import { isRed } from "@hostelgames/core/view";
import { cardValues, numberedRows } from "@hostelgames/core/figures";

/** Rangbuchstaben in der Sprache der Seite. */
const ranks = (t) => ({ O: t.rules.rO, U: t.rules.rU, K: t.rules.rK, A: t.rules.rA });

// ---------- Regeln ----------

/** Bayerische Farben und ihre französischen Gegenstücke, von hoch nach niedrig (Texte s<Farbe> / s<Farbe>F). */
export const suits = (t) =>
  [["♣", "sEichel"], ["♠", "sGras"], ["♥", "sHerz"], ["♦", "sSchellen"]].map(([symbol, key]) => ({ symbol, red: isRed(symbol), name: t.rules[key], french: t.rules[`${key}F`] }));

/** Augen der Karten: Ass 11, Zehn 10, König 4, Ober 3, Unter 2, Neun bis Sieben 0. */
export const points = (t) => {
  const { O, U, K, A } = ranks(t);
  return cardValues([[A, "♣", "11"], ["10", "♠", "10"], [K, "♥", "4"], [O, "♦", "3"], [U, "♣", "2"], ["9", "♠", "0"], ["8", "♥", "0"], ["7", "♦", "0"]]);
};

/** Spielarten: Sauspiel, Wenz, Solo (Texte gm_<id>H / gm_<id>P). */
export const games = (t) => {
  const { U, A } = ranks(t);
  return [["sau", A, "♠"], ["wenz", U, "♣"], ["solo", A, "♣"]].map(([id, rank, suit]) => ({ card: [rank, suit], h: t.rules[`gm_${id}H`], p: t.rules[`gm_${id}P`] }));
};

/** Wertung (tariff) aus sc1 … sc5. */
export const scoring = (t) => ({ head: [t.rules.scWhat, t.rules.scPts], rows: numberedRows(t.rules, "sc", 5) });

// ---------- Strategie ----------

/** Drei Beispielhände mit je acht Karten: Trümpfe links, dann die Farben (Texte hand<id>H / hand<id>P). */
export const hand = (t) => {
  const { O, U, K, A } = ranks(t);
  return [
    ["Sau", [[O, "♠"], [U, "♣"], [U, "♦"], [A, "♥"], ["9", "♥"], [A, "♣"], ["10", "♣"], ["7", "♠"]]],
    ["Wenz", [[U, "♣"], [U, "♠"], [A, "♦"], ["10", "♦"], [K, "♦"], ["9", "♦"], [A, "♣"], [A, "♠"]]],
    ["Solo", [[O, "♣"], [O, "♠"], [U, "♣"], [U, "♠"], [U, "♦"], [A, "♥"], ["10", "♥"], [A, "♣"]]],
  ].map(([id, cards]) => ({ h: t.strategy[`hand${id}H`], cards, p: t.strategy[`hand${id}P`] }));
};

/** Wenz und Solo: vier Karten mit den Texten solo1h/solo1p … solo4h/solo4p. */
export const wenzSolo = (t) => {
  const { O, U, A } = ranks(t);
  return [[U, "♣"], [U, "♦"], [O, "♣"], [A, "♠"]].map((card, i) => ({ card, h: t.strategy[`solo${i + 1}h`], p: t.strategy[`solo${i + 1}p`] }));
};
