// Daten der Sonderfälle von „Never Have I Ever“: welche Themen auf welcher Seite stehen und was der Kartenstapel
// (art/hero-art.astro, assets/deck.js) davon bekommt. Aufruf als figures.<name>(t, page).

/** Themen (Keys in questions.json) in der Reihenfolge der Seite; die für Erwachsene stehen nur auf „Ab 18“. */
export const TOPICS = {
  rules: ["mild", "travel", "hostel", "epic", "party", "awkward", "food", "work", "love", "crazy"],
  adults: ["nights", "adults"],
};

/** So viele Fragen eines Themas sind sofort zu sehen, der Rest hinter „Alle … zeigen“. */
const SHOWN = 10;

/** Alle Fragen einer Seite nach Thema, für die Listen (art/topics.astro). */
export const topics = (t, page = "rules") =>
  TOPICS[page].map((id) => {
    const { name, lead, list } = t.questions[id];
    return {
      id: `q-${id}`,
      topic: id,
      name,
      lead,
      count: t.deck.questions.replace("{n}", list.length),
      first: list.slice(0, SHOWN),
      rest: list.slice(SHOWN),
      showAll: t.deck.showAll.replace("{n}", list.length),
      draw: t.deck.draw.replace("{name}", name),
    };
  });

/** Der Kartenstapel einer Seite, null auf Seiten ohne Stapel. Auf „Ab 18“ lassen sich die übrigen Themen dazuschalten,
 *  umgekehrt kommen Fragen für Erwachsene nie auf die Seite für alle. */
export function deck(t, page = "rules") {
  if (!TOPICS[page]) return null;
  const ids = page === "adults" ? [...TOPICS.adults, ...TOPICS.rules] : TOPICS.rules;
  const first = t.questions[ids[0]];
  return {
    first: { topic: first.name, text: first.list[0] },
    data: { page, on: TOPICS[page], topics: ids.map((id) => ({ id, name: t.questions[id].name, list: t.questions[id].list })), t: t.deck },
  };
}
