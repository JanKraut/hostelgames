// Daten der Sonderfälle von Mäxchen Trinkspiel (aufgerufen als figures.<name>(t) in figures/*.astro). Gleiche Rangfolge wie games/maexchen.
// Rangfolge der Würfe von niedrig nach hoch; die höhere Zahl steht immer vorne (5 und 2 = 52).

/** Normale Würfe, Pasche und das Mäxchen, je als [Name, Würfel]. */
export const NORMAL = ["31", "32", "41", "42", "43", "51", "52", "53", "54", "61", "62", "63", "64", "65"];
export const DOUBLES = ["11", "22", "33", "44", "55", "66"];
export const MAEXCHEN = "21";

const dice = (value) => [Number(value[0]), Number(value[1])];

/** Beispielwürfe für DiceRolls: { n, dice }. */
const rolls = (values) => values.map((value) => ({ n: value, dice: dice(value) }));

export const normal = () => rolls(NORMAL);
export const doubles = () => rolls(DOUBLES);
export const maexchen = (t) => [{ n: t.rules.maexchenName, dice: dice(MAEXCHEN) }];

/** Kurzanleitung: niedrigster Wurf, Grenze zu den Paschen, höchster Pasch, Mäxchen. */
export const order = (t) => [
  { n: "31", dice: [3, 1] },
  { n: "65", dice: [6, 5] },
  { n: "11", dice: [1, 1] },
  { n: "66", dice: [6, 6] },
  { n: t.quick.maexchenName, dice: [2, 1] },
];

/** Chance, mit einem neuen Wurf eine Ansage zu überbieten (36 mögliche Würfe, Pasch 1-mal, sonst 2-mal). */
const ORDER = [...NORMAL, ...DOUBLES, MAEXCHEN];
const ways = (value) => (value[0] === value[1] ? 1 : 2);
export const chanceToBeat = (value) =>
  ORDER.slice(ORDER.indexOf(value) + 1).reduce((sum, v) => sum + ways(v), 0) / 36;

/** Strategie: Chancen für einige Ansagen. Text mit {value}, Prozent gerundet. */
export const odds = (t) =>
  ["31", "43", "54", "61", "65", "33", "66"].map((value) => ({
    dice: dice(value),
    goal: t.strategy.oddsGoal.replace("{value}", value),
    pct: `${Math.round(chanceToBeat(value) * 100)} %`,
  }));
