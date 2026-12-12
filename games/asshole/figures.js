// Daten der Sonderfälle von Arschloch: welche Karten und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro, figures/strategy.astro, figures/quickstart.astro), dort aufgerufen als figures.<name>(t).

/** Karten je Art der Schlüsselkarten (strategy.cards[].kind). */
const KINDS = {
  ace: [["A", "♠", "gold"]],
  king: [["K", "♥"]],
  pair: [["Q", "♣"], ["Q", "♦"]],
  triple: [["J", "♠"], ["J", "♥"], ["J", "♦"]],
  low: [["7", "♣"], ["8", "♦"]],
  four: [["10", "♠"], ["10", "♥"], ["10", "♣"], ["10", "♦"]],
};

/** Strategie: Schlüsselkarten (specials) – je Eintrag in strategy.cards die Karten seiner Art. */
export const keyCards = (t) => t.strategy.cards.map((sp) => ({ cards: KINDS[sp.kind], h: sp.h, p: sp.p, list: sp.items }));
