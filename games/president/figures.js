// Daten der Sonderfälle von President: welche Karten und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (src/rules.njk, src/strategy.njk, src/quickstart.njk), dort aufgerufen als figures.<name>(lang.t).

/** Karten je Art der Schlüsselkarten (strategy.cards[].kind). */
const KINDS = {
  two: [["2", "♠", "gold"]],
  ace: [["A", "♥"]],
  pair: [["K", "♣"], ["K", "♦"]],
  triple: [["J", "♠"], ["J", "♥"], ["J", "♦"]],
  low: [["3", "♣"], ["4", "♦"]],
  four: [["9", "♠"], ["9", "♥"], ["9", "♣"], ["9", "♦"]],
};

/** Strategie: Schlüsselkarten (specials) – je Eintrag in strategy.cards die Karten seiner Art. */
export const keyCards = (t) => t.strategy.cards.map((sp) => ({ cards: KINDS[sp.kind], h: sp.h, p: sp.p, list: sp.items }));
