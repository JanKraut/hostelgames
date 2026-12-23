// Daten der Sonderfälle von „White Elephant“ (Schrottwichteln): was die Werkzeuge der Seiten bekommen und in welcher
// Reihenfolge die beiden Spielweisen stehen. Aufruf als figures.<name>(t, …).

/** Zimmer der Geschenkideen (Keys in junk.json); „backpack“ steht nur auf der Seite Rucksack-Wichteln. */
export const ROOMS = ["kitchen", "cellar", "bathroom", "office", "kids"];

/** Was ein Ereignis des Spielleiters zusätzlich tut, in der Reihenfolge von tools.master.events und
 *  tools.backpack.events: dark = Bildschirm zehn Sekunden schwarz, shop = 30 Sekunden mit Aufgabe, bomb = tickende Bombe. */
export const EVENT_KINDS = ["dark", "shop", "", "", "", "", "bomb"];

/** Der Spielleiter: auf „Spielen“ mit Schrott, auf „Rucksack-Wichteln“ mit eigenen Fragen und Ereignissen. */
export const master = (t, page = "rules") => {
  const theme = page === "backpack" ? "backpack" : "junk";
  return { theme, kinds: EVENT_KINDS, names: t.tools.names, bomb: t.tools.bomb, t: theme === "backpack" ? { ...t.tools.master, ...t.tools.backpack } : t.tools.master };
};

/** Die beiden Spielweisen für die Regeln: Welche vorn steht, sagt tools.master.way der Sprache („dice“ auf Deutsch, „steal“
 *  auf Englisch) – dieselbe, mit der auch der Spielleiter anfängt. */
export const ways = (t) => {
  const r = t.rules;
  const dice = { id: "with-dice", h: r.diceH, p: r.diceP, steps: r.diceS, numbersH: r.numbersH, numbers: r.numbers.map((text, i) => ({ n: i + 1, text })) };
  const steal = { id: "with-stealing", h: r.stealH, p: r.stealP, steps: r.stealS };
  return t.tools.master.way === "steal" ? [steal, dice] : [dice, steal];
};

/** Der Ideen-Generator: alle Zimmer mit ihren Ideen. */
export const generator = (t) => ROOMS.map((id) => ({ id, name: t.junk[id].name, list: t.junk[id].list }));

/** Texte der Extras für assets/extras.js. */
export const extras = (t) => {
  const { names, story, missions, bomb, bingo, award } = t.tools;
  return { names, story, missions, bomb, bingo, award };
};
