// Daten der Sonderfälle von King’s Cup: welche Karten und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { escapeHtml, textCards } from "@hostelgames/core/figures";

/** Die 13 Ränge: [Rang, id der Texte (c_<id>H / c_<id>P), Farbe]. */
const CARDS = [
  ["a", "A", "♠"], ["2", "2", "♥"], ["3", "3", "♣"], ["4", "4", "♦"], ["5", "5", "♠"],
  ["6", "6", "♥"], ["7", "7", "♣"], ["8", "8", "♦"], ["9", "9", "♠"], ["10", "10", "♥"],
  ["j", "J", "♣"], ["q", "Q", "♦"], ["k", "K", "♥"],
];

/** Ränge, die in der Strategie erklärt werden. */
const TRICKY = ["a", "8", "9", "10", "j", "q"];

/** Regeln: eine Box pro Rang – Karte, Name, was passiert (Link-Ziel card-<id>). */
export const cards = (t) => textCards(t.rules, "c_", CARDS, { withId: true });

/** Regeln: die vier Könige (king1H/P … king4H/P); der vierte trinkt den Becher. */
export const kings = (t) =>
  ["♠", "♥", "♣", "♦"].map((suit, i, all) => ({ suit, h: t.rules[`king${i + 1}H`], p: t.rules[`king${i + 1}P`], last: i === all.length - 1 }));

/** Regeln: sicher spielen (safe1 … safe5). */
export const safe = (t) => [1, 2, 3, 4, 5].map((i) => t.rules[`safe${i}`]);

/** Kurzanleitung: alle Ränge als Mini-Karten mit Name und Kurzregel (quick.c_<id>); der König breit. */
export const quickCards = (t) =>
  CARDS.map(([id, rank, suit]) => ({
    cards: [[rank, suit]],
    text: `<strong>${escapeHtml(t.rules[`c_${id}H`])}</strong> – ${t.quick[`c_${id}`]}`,
    kind: rank === "K" ? "order" : "",
    wide: rank === "K",
  }));

/** Strategie: die kniffligen Ränge mit Tipp (strategy.c_<id>). */
export const tricky = (t) =>
  CARDS.filter(([id]) => TRICKY.includes(id)).map(([id, rank, suit]) => ({ card: [rank, suit], h: t.rules[`c_${id}H`], p: t.strategy[`c_${id}`] }));
