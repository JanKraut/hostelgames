// Daten der Sonderfälle von Bridge: welche Karten, Werte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { cardValues, numberedRows } from "@hostelgames/core/figures";

/** Regeln: Rangfolge der Farben in der Reizung, von Treff (niedrig) bis Sans Atout (hoch). */
export const suits = (t) => {
  const r = t.rules;
  return [
    ["♣", "sClub", false],
    ["♦", "sDia", true],
    ["♥", "sHeart", true],
    ["♠", "sSpade", false],
    [r.sNtSym, "sNt", false],
  ].map(([symbol, key, red], i, all) => ({ symbol, red, nt: i === all.length - 1, name: r[key], sub: r[`${key}S`] }));
};

/** Regeln: Wertung (tariff) aus sc1 … sc7 mit ihren Punkten. */
export const scoring = (t) => ({ head: [t.rules.scWhat, t.rules.scPts], rows: numberedRows(t.rules, "sc", 7) });

/** Strategie: Figurenpunkte (HCP) – Ass 4, König 3, Dame 2, Bube 1. */
export const handEval = () => cardValues([["A", "♠", "4"], ["K", "♥", "3"], ["Q", "♦", "2"], ["J", "♣", "1"]]);
