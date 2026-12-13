// Daten der Sonderfälle von Schafkopf: welche Karten, Werte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
// Die Ränge Ober, Unter, König und Ass heißen je Sprache anders (rules.rO, rU, rK, rA).
import { cardValues, numberedRows } from "@hostelgames/core/figures";

/** Rangbuchstaben in der Sprache der Seite. */
const ranks = (t) => ({ O: t.rules.rO, U: t.rules.rU, K: t.rules.rK, A: t.rules.rA });

// ---------- Regeln ----------

/** Bayerische Farben und ihre französischen Gegenstücke, von hoch nach niedrig (Texte s<Farbe> / s<Farbe>F). */
export const suits = (t) =>
  [["eichel", "sEichel"], ["gras", "sGras"], ["herz", "sHerz"], ["schellen", "sSchellen"]].map(([suit, key]) => ({ suit, name: t.rules[key], french: t.rules[`${key}F`] }));

/** Augen der Karten: Ass 11, Zehn 10, König 4, Ober 3, Unter 2, Neun bis Sieben 0. */
export const points = (t) => {
  const { O, U, K, A } = ranks(t);
  return cardValues([[A, "eichel", "11"], ["10", "gras", "10"], [K, "herz", "4"], [O, "schellen", "3"], [U, "eichel", "2"], ["9", "gras", "0"], ["8", "herz", "0"], ["7", "schellen", "0"]]);
};

/** Spielarten: Sauspiel, Wenz, Solo (Texte gm_<id>H / gm_<id>P). */
export const games = (t) => {
  const { U, A } = ranks(t);
  return [["sau", A, "gras"], ["wenz", U, "eichel"], ["solo", A, "eichel"]].map(([id, rank, suit]) => ({ card: [rank, suit], h: t.rules[`gm_${id}H`], p: t.rules[`gm_${id}P`] }));
};

/** Wertung (tariff) aus sc1 … sc5. */
export const scoring = (t) => ({ head: [t.rules.scWhat, t.rules.scPts], rows: numberedRows(t.rules, "sc", 5) });

// ---------- Strategie ----------

/** Drei Beispielhände mit je acht Karten: Trümpfe links, dann die Farben (Texte hand<id>H / hand<id>P). */
export const hand = (t) => {
  const { O, U, K, A } = ranks(t);
  return [
    ["Sau", [[O, "gras"], [U, "eichel"], [U, "schellen"], [A, "herz"], ["9", "herz"], [A, "eichel"], ["10", "eichel"], ["7", "gras"]]],
    ["Wenz", [[U, "eichel"], [U, "gras"], [A, "schellen"], ["10", "schellen"], [K, "schellen"], ["9", "schellen"], [A, "eichel"], [A, "gras"]]],
    ["Solo", [[O, "eichel"], [O, "gras"], [U, "eichel"], [U, "gras"], [U, "schellen"], [A, "herz"], ["10", "herz"], [A, "eichel"]]],
  ].map(([id, cards]) => ({ h: t.strategy[`hand${id}H`], cards, p: t.strategy[`hand${id}P`] }));
};

/** Wenz und Solo: vier Karten mit den Texten solo1h/solo1p … solo4h/solo4p. */
export const wenzSolo = (t) => {
  const { O, U, A } = ranks(t);
  return [[U, "eichel"], [U, "schellen"], [O, "eichel"], [A, "gras"]].map((card, i) => ({ card, h: t.strategy[`solo${i + 1}h`], p: t.strategy[`solo${i + 1}p`] }));
};
