// Rechnungen zu Geboten bei Liar’s Dice, für figures.js und die Tests. Ein Gebot ist [Anzahl, Zahl].

/** Mehr Würfel mit beliebiger Zahl oder gleich viele mit höherer Zahl. */
export const isHigher = ([count, face], [lastCount, lastFace]) => count > lastCount || (count === lastCount && face > lastFace);

/** Passt ein Würfel zur gebotenen Zahl? Einsen sind Joker. */
export const matches = (die, face) => die === face || die === 1;

/** Chance, dass von `dice` fremden Würfeln mindestens `need` passen: gebotene Zahl oder Eins, also je 2 von 6. */
export function chance(need, dice, p = 1 / 3) {
  let sum = 0;
  let ways = 1; // dice über k
  for (let k = 0; k <= dice; k++) {
    if (k >= need) sum += ways * p ** k * (1 - p) ** (dice - k);
    ways = (ways * (dice - k)) / (k + 1);
  }
  return sum;
}
