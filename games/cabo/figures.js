// Daten der Sonderfälle von Cabo: welche Karten und Werte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { cardValues } from "@hostelgames/core/figures";

/** Regeln: Kartenwerte A = 1 … K = 13, der rote König 0 (beste Karte, hervorgehoben). */
export const values = () =>
  cardValues(
    [["A", "♠", "1"], ["2", "♥", "2"], ["3", "♣", "3"], ["4", "♦", "4"], ["5", "♠", "5"], ["6", "♥", "6"], ["7", "♣", "7"], ["8", "♦", "8"], ["9", "♠", "9"], ["10", "♥", "10"], ["J", "♣", "11"], ["Q", "♦", "12"], ["K", "♠", "13"], ["K", "♥", "0"]],
    { best: "0" },
  );
