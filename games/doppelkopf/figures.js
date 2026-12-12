// Daten der Sonderfälle von Doppelkopf: welche Karten, Werte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { cardValues, numberedRows, textCards } from "@hostelgames/core/figures";

// ---------- Regeln ----------

/** Fehlfarben: Kreuz und Pik je A, 10, K, 9 – Herz nur A, K, 9 (die Herz-10 ist Trumpf). Eine Reihe je Farbe. */
export const plain = () => ["♣", "♠", "♥"].map((s) => (s === "♥" ? [["A", s], ["K", s], ["9", s]] : [["A", s], ["10", s], ["K", s], ["9", s]]));

/** Augen der Karten: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, Neun 0. */
export const points = () => cardValues([["A", "♣", "11"], ["10", "♠", "10"], ["K", "♥", "4"], ["Q", "♦", "3"], ["J", "♣", "2"], ["9", "♠", "0"]]);

/** Parteien: Re, Kontra, Hochzeit (Texte tm_<id>H / tm_<id>P). */
export const teams = (t) => textCards(t.rules, "tm_", [["re", "Q", "♣"], ["kontra", "Q", "♠"], ["wedding", "Q", "♣"]]);

/** Ansagen (tariff) aus an1 … an5. */
export const announcements = (t) => ({ head: [t.rules.anWhat, t.rules.anWhen], rows: numberedRows(t.rules, "an", 5) });

/** Soli: Damen-, Buben-, Farb- und Fleischlos-Solo (Texte so_<id>H / so_<id>P). */
export const solos = (t) => textCards(t.rules, "so_", [["queen", "Q", "♠"], ["jack", "J", "♠"], ["suit", "A", "♣"], ["none", "A", "♠"]]);

/** Wertung (tariff) aus sc1 … sc6. */
export const scoring = (t) => ({ head: [t.rules.scWhat, t.rules.scPts], rows: numberedRows(t.rules, "sc", 6) });

/** Sonderpunkte: Doppelkopf, Fuchs gefangen, Karlchen (Texte ex_<id>H / ex_<id>P). */
export const scoring2 = (t) => textCards(t.rules, "ex_", [["dk", "10", "♥"], ["fox", "A", "♦"], ["charlie", "J", "♣"]]);

// ---------- Strategie ----------

/** Drei Beispielhände mit je zwölf Karten: Trümpfe links (hoch → niedrig), dann die Fehlfarben (Texte hand<id>H / hand<id>P). */
export const hand = (t) =>
  [
    ["Re", [["10", "♥"], ["Q", "♣"], ["Q", "♥"], ["J", "♠"], ["J", "♦"], ["A", "♦"], ["K", "♦"], ["9", "♦"], ["A", "♣"], ["10", "♣"], ["A", "♠"], ["K", "♥"]]],
    ["Weak", [["Q", "♦"], ["J", "♥"], ["10", "♦"], ["9", "♦"], ["A", "♣"], ["K", "♣"], ["9", "♣"], ["10", "♠"], ["K", "♠"], ["9", "♠"], ["A", "♥"], ["9", "♥"]]],
    ["Solo", [["Q", "♣"], ["Q", "♣"], ["Q", "♠"], ["Q", "♠"], ["Q", "♥"], ["Q", "♦"], ["Q", "♦"], ["A", "♣"], ["A", "♣"], ["10", "♣"], ["A", "♠"], ["A", "♥"]]],
  ].map(([id, cards]) => ({ h: t.strategy[`hand${id}H`], cards, p: t.strategy[`hand${id}P`] }));

/** Wann sich welches Solo lohnt: vier Karten mit den Texten solo1h/solo1p … solo4h/solo4p. */
export const solo = (t) =>
  [["Q", "♣"], ["J", "♣"], ["A", "♦"], ["A", "♠"]].map((card, i) => ({ card, h: t.strategy[`solo${i + 1}h`], p: t.strategy[`solo${i + 1}p`] }));
