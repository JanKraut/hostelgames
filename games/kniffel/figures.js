// Daten der Sonderfälle von Kniffel: welche Würfel, Punkte und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).
import { oddsItems } from "@hostelgames/core/figures";

/** Untere Felder: Name (lb_<id>H / …P), Beispielwurf (gold = zählt), Punkte ("t" = Summe aller Augen). */
const LOWER = [
  ["three", [[4, "held"], [4, "held"], [4, "held"], 2, 6], "t"],
  ["four", [[6, "held"], [6, "held"], [6, "held"], [6, "held"], 1], "t"],
  ["full", [[3, "held"], [3, "held"], [3, "held"], [5, "held"], [5, "held"]], "25"],
  ["small", [[1, "held"], [2, "held"], [3, "held"], [4, "held"], 4], "30"],
  ["large", [[2, "held"], [3, "held"], [4, "held"], [5, "held"], [6, "held"]], "40"],
  ["kniffel", [[2, "held"], [2, "held"], [2, "held"], [2, "held"], [2, "held"]], "50"],
  ["chance", [6, 5, 3, 3, 1], "t"],
];

/** Regeln und Kurzanleitung: die sechs oberen Felder (Einser … Sechser, Texte up1 … up6) mit ihrem Soll 3 × n. */
export const upper = (t) => [1, 2, 3, 4, 5, 6].map((n) => ({ n, name: t.rules[`up${n}`], goal: 3 * n }));

/** Regeln: die unteren Felder mit Bedingung, Beispielwurf und Punkten. */
export const boxes = (t) =>
  LOWER.map(([id, dice, pts]) => ({ h: t.rules[`lb_${id}H`], p: t.rules[`lb_${id}P`], dice, pts: pts === "t" ? t.rules.ptsTotal : pts }));

/** Kurzanleitung: die unteren Felder kurz – Name, Wurf ohne Markierung, Punkte (Σ = Summe aller Augen). */
export const chLower = (t) =>
  LOWER.map(([id, dice, pts]) => ({ name: t.rules[`lb_${id}H`], dice: dice.map((d) => (Array.isArray(d) ? d[0] : d)), pts: pts === "t" ? "Σ" : pts }));

/** Strategie: Plus-Minus-Rechnung – Soll ist dreimal jede Zahl; Beispiel-Block mit Ergebnis je Feld. */
export const par = (t) =>
  [[1, 2], [2, 3], [3, 3], [4, 2], [5, 4], [6, 4]].map(([n, got]) => {
    const diff = (got - 3) * n;
    return {
      n,
      name: t.rules[`up${n}`],
      got,
      total: got * n,
      kind: diff > 0 ? "plus" : diff < 0 ? "minus" : "",
      diff: `${diff > 0 ? "+" : diff < 0 ? "−" : "±"}${Math.abs(diff)}`,
    };
  });

/** Strategie: Chancen beim Weiterwürfeln (Ziele: strategy.odds). */
export const keep = (t) =>
  oddsItems(t.strategy.odds, [
    [[[6, "held"], [6, "held"], [6, "held"], [6, "held"], 0], "31 %"],
    [[[6, "held"], [6, "held"], [6, "held"], 0, 0], "9 %"],
    [[[3, "held"], [3, "held"], [5, "held"], [5, "held"], 0], "56 %"],
    [[[2, "held"], [3, "held"], [4, "held"], [5, "held"], 0], "56 %"],
    [[[1, "held"], [2, "held"], [3, "held"], [4, "held"], 0], "31 %"],
    [[[3, "held"], [4, "held"], [5, "held"], 0, 0], "80 %"],
  ]);
