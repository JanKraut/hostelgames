// Daten der Sonderfälle von Mau-Mau: welche Karten, Werte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { cardValues, textCards } from "@hostelgames/core/figures";

/** Strafpunkte der Karten am Ende einer Runde. */
const POINTS = [["J", "♣", "20"], ["A", "♥", "11"], ["10", "♠", "10"], ["9", "♥", "9"], ["8", "♠", "8"], ["7", "♦", "7"], ["K", "♦", "4"], ["Q", "♣", "3"]];

/** Regeln: Sonderkarten 7, 8 und Bube (Texte sp<id>H / sp<id>P, Link-Ziel card-<id>). */
export const special = (t) => textCards(t.rules, "sp", [["7", "7", "♥"], ["8", "8", "♠"], ["j", "J", "♣"]], { withId: true });

/** Regeln: Strafpunkte (cardPoints). */
export const scoring = () => cardValues(POINTS);

/** Kurzanleitung: Strafpunkte als Kacheln (chVals). */
export const sc = () => POINTS.map(([rank, suit, value]) => ({ card: [rank, suit], value }));
