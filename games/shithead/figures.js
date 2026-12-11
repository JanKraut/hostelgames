// Daten der Sonderfälle von Shithead: welche Karten und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (src/rules.njk, src/strategy.njk, src/quickstart.njk), dort aufgerufen als figures.<name>(lang.t).

/** Farbe der Sonderkarten nach Rang. */
const SUITS = { 2: "♣", 3: "♥", 7: "♠", 8: "♥", 10: "♦" };

/** Strategie: Sonderkarten richtig einsetzen (specials) – Four of a Kind als Fächer aus vier Neunen. */
export const usingSpecialCards = (t) =>
  t.strategy.sp.map((sp) => ({
    cards: sp.rank === "four" ? [["9", "♠"], ["9", "♥"], ["9", "♣"], ["9", "♦"]] : [[sp.rank, SUITS[sp.rank]]],
    h: sp.h,
    p: sp.p,
    list: sp.items,
  }));
