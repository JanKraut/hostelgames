// Daten der Sonderfälle von Blackjack: welche Karten und Werte eine Grafik zeigt. Das Markup steht in
// figures/rules.astro, dort aufgerufen als figures.<name>(t).

/** Regeln: Kartenwerte – 2 bis 10 nach Augen, Bildkarten 10, Ass 1 oder 11 (hervorgehoben). */
export const values = (t) => [
  { cards: [["2", "♠"], ["9", "♥"]], value: "2–9", label: t.rules.valPips },
  { cards: [["10", "♣"], ["K", "♦"]], value: "10", label: t.rules.valFaces },
  { cards: [["A", "♠"]], value: "1 / 11", label: t.rules.valAce, best: true },
];

/** Regeln: Beispielhände – Blackjack, weiche 17, überkauft. */
export const hands = (t) =>
  t.rules.handsEx.map((hand, i) => ({ ...hand, cards: [[["A", "♠"], ["K", "♥"]], [["A", "♦"], ["6", "♣"]], [["10", "♠"], ["7", "♥"], ["8", "♦"]]][i] }));
