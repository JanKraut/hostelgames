// Daten der Sonderfälle von Jule: welche Würfel und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { oddsItems } from "@hostelgames/core/figures";

/** Strategie: exakte Wahrscheinlichkeiten für Jule und Varianten (1/6 ≈ 17 %, 1−(5/6)³ ≈ 42 %,
 *  (5/6)⁶ ≈ 33 %, 1/36 ≈ 3 %, 6/36 ≈ 17 %); Ziele: strategy.odds. */
export const odds = (t) =>
  oddsItems(t.strategy.odds, [
    [[[1, "held"]], "17 %"],
    [[[3, "held"], 0, 0], "42 %"],
    [[[6, "held"], [6, "held"]], "3 %"],
    [[0], "33 %"],
    [[[1, "held"], [1, "held"]], "3 %"],
    [[[3, "held"], [4, "held"]], "17 %"],
  ]);
