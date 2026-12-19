// Families of games for scripts/new-game/index.js (--family): which sections the rules page gets, the
// building blocks in them (card order, example trick, special cards, point values, dice …), the
// first texts (de + en, open ones start with "TODO"), example quiz questions and the facts for
// game.json. A family is only a start: the new game's files are its own afterwards.
//
//   SECTIONS  one building block each: anchor (id) of the section, the section as it goes into "sections"
//             of game.json (packages/core/lib/content.js: h, lead, content), its special parts (figures: the
//             markup of the part with the core components it uses, written to figures/rules.astro as
//             {name === "<name>" && …}; its data in figures.js) and its texts in en and de.
//             Several blocks can share an anchor (setup and setup-ranks are both #setup).
//   FAMILIES  per family: category, sections (blocks, in the order of the page), game.json facts,
//             header picture, quiz questions and extra files (scripts/new-game/families/<family>/, copied
//             over the game, e.g. the score sheet of golf).
//
// variants, faq and the quiz (practice) end every rules page; every family has them.

const T = { en: "TODO", de: "TODO" };
const todo = (en, de) => ({ en: `TODO: ${en}`, de: `TODO: ${de}` });

/** Texts of a block: { key: { en, de } | value for both } → { en: {…}, de: {…} } (lists too). */
function texts(spec) {
  const pick = (value, code) =>
    Array.isArray(value) ? value.map((item) => pick(item, code))
    : value && typeof value === "object" && "en" in value && "de" in value ? value[code]
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, code)]))
    : value;
  return { en: pick(spec, "en"), de: pick(spec, "de") };
}

const step = (h, p) => ({ h, p });

export const SECTIONS = {
  setup: {
    id: "setup",
    section: { id: "setup", h: "setupH", lead: "setupLead", content: [{ list: "setupList" }] },
    texts: texts({
      setupLead: todo("what you need and how the game starts.", "was man braucht und wie das Spiel beginnt."),
      setupList: [todo("material (cards, dice, paper …)", "Material (Karten, Würfel, Papier …)"), todo("who starts", "wer anfängt")],
    }),
  },

  "setup-ranks": {
    id: "setup",
    section: { id: "setup", h: "setupH", lead: "setupLead", content: [{ figure: "ranks" }, { sub: "dealH" }, { list: "setupList" }] },
    figures: {
      ranks: { note: "Card order, lowest left. Adjust to the pack of the game (e.g. 32 cards: 7 to ace).", use: ["CardRow"], astro: `<>
<div class="ranks" role="img" aria-label={r.rankAlt}>
  <CardRow cards={[["2", "♠"], ["3", "♥"], ["4", "♣"], ["5", "♦"], ["6", "♠"], ["7", "♥"], ["8", "♣"], ["9", "♦"], ["10", "♠"], ["J", "♥"], ["Q", "♣"], ["K", "♦"], ["A", "♠"]]} />
</div>
<div class="rankscale" aria-hidden="true"><span>{r.rankLow}</span><span>{r.rankHigh}</span></div>
</>` },
    },
    texts: texts({
      setupLead: todo("which pack, how many players.", "welches Blatt, wie viele Spieler."),
      rankAlt: { en: "Card order from 2 (lowest) to ace (highest)", de: "Kartenreihenfolge von 2 (niedrigste) bis Ass (höchste)" },
      rankLow: { en: "low", de: "niedrig" },
      rankHigh: { en: "high", de: "hoch" },
      setupList: [todo("how many cards each player gets", "wie viele Karten jeder bekommt"), todo("what happens to the rest of the pack", "was mit dem Rest des Stapels passiert"), todo("who starts", "wer anfängt")],
    }),
  },

  "how-to-play": {
    id: "how-to-play",
    section: { id: "how-to-play", h: "playH", lead: "playLead", content: [{ steps: "playS" }] },
    texts: texts({
      nav: { "how-to-play": { en: "How to play", de: "Spielablauf" } },
      playH: { en: "How to play", de: "Spielablauf" },
      playLead: todo("a turn in one sentence.", "ein Zug in einem Satz."),
      playS: [step(T, T), step(T, T), step(T, T)],
    }),
  },

  "how-to-play-trick": {
    id: "how-to-play",
    section: { id: "how-to-play", h: "playH", lead: "playLead", content: [{ steps: "playS" }, { sub: "trickH" }, { figure: "trick" }] },
    figures: {
      trick: { note: "Example trick: four players, the last card wins (class tr-win). Cards: adjust to the game.", use: ["Card"], astro: `<>
<ol class="trick" aria-label={r.trickAlt}>
  {[["9", "♥"], ["K", "♥"], ["7", "♥"], ["2", "♦"]].map((c, i, all) => (
  <li class={i === all.length - 1 ? "tr-win" : ""}>
    <span class="tr-who">{r.trick[i].who}</span>
    <span class="tr-cards" aria-hidden="true"><Card rank={c[0]} suit={c[1]} size="xs" pip={false} /></span>
    <span class="tr-say">{r.trick[i].say}</span>
  </li>
  ))}
</ol>
<p class="tr-note"><Fragment set:html={r.trickNote} /></p>
</>` },
    },
    texts: texts({
      nav: { "how-to-play": { en: "How to play", de: "Spielablauf" } },
      playH: { en: "How to play", de: "Spielablauf" },
      playLead: { en: "The game is played in tricks: everyone plays one card, the highest card takes the trick.", de: "Gespielt wird in Stichen: Jeder legt eine Karte, die höchste Karte gewinnt den Stich." },
      playS: [
        step({ en: "Lead", de: "Ausspielen" }, todo("who leads the first trick, who leads the next ones.", "wer den ersten Stich ausspielt, wer die nächsten.")),
        step({ en: "Follow suit", de: "Farbe bekennen" }, { en: "Everyone else plays one card in turn. If you have the suit that was led, you must play it.", de: "Reihum legt jeder eine Karte. Wer die ausgespielte Farbe hat, muss sie bedienen." }),
        step({ en: "Take the trick", de: "Stich nehmen" }, todo("which card wins (highest of the suit led, trumps beat everything).", "welche Karte gewinnt (höchste der ausgespielten Farbe, Trumpf sticht alles).")),
      ],
      trickH: { en: "Example trick", de: "Beispiel-Stich" },
      trickAlt: { en: "Example trick with four cards", de: "Beispiel-Stich mit vier Karten" },
      trick: [
        { who: "Anna", say: { en: "leads ♥9", de: "spielt ♥9 aus" } },
        { who: "Ben", say: { en: "follows suit", de: "bedient" } },
        { who: "Chris", say: { en: "follows suit", de: "bedient" } },
        { who: "Dana", say: todo("has no heart – trumps", "hat kein Herz – sticht mit Trumpf") },
      ],
      trickNote: todo("who wins this trick and why.", "wer diesen Stich gewinnt und warum."),
    }),
  },

  "how-to-play-dice": {
    id: "how-to-play",
    section: { id: "how-to-play", h: "playH", lead: "playLead", content: [{ steps: "playS" }, { figure: "throw" }, { p: "throwP" }] },
    figures: {
      throw: { note: "Example throw: adjust the dice to the example in the texts.", use: ["DiceFace"], astro: `<div class="throw" role="img" aria-label={r.throwAlt}>{[2, 5, 5, 3, 6].map((n) => <DiceFace n={n} />)}</div>` },
    },
    texts: texts({
      nav: { "how-to-play": { en: "How to play", de: "Spielablauf" } },
      playH: { en: "How to play", de: "Spielablauf" },
      playLead: todo("a turn in one sentence.", "ein Zug in einem Satz."),
      playS: [
        step({ en: "Roll", de: "Würfeln" }, todo("how many dice, how often.", "wie viele Würfel, wie oft.")),
        step(T, T),
        step({ en: "Score", de: "Aufschreiben" }, todo("what you write down after your turn.", "was nach dem Zug aufgeschrieben wird.")),
      ],
      throwAlt: { en: "Example throw: 2, 5, 5, 3 and 6", de: "Beispielwurf: 2, 5, 5, 3 und 6" },
      throwP: todo("what this throw is worth.", "was dieser Wurf wert ist."),
    }),
  },

  trumps: {
    id: "trumps",
    section: { id: "trumps", h: "trumpsH", lead: "trumpsLead", content: [{ figure: "trumps" }, { p: "trumpsP" }] },
    figures: {
      trumps: { note: "Trumps, highest first. Adjust to the game.", use: ["CardRow"], astro: `<div class="ranks" role="img" aria-label={r.trumpsAlt}>
  <CardRow cards={[["A", "♦"], ["K", "♦"], ["Q", "♦"], ["J", "♦"], ["10", "♦"], ["9", "♦"]]} />
</div>` },
    },
    texts: texts({
      nav: { trumps: { en: "Trumps", de: "Trümpfe" } },
      trumpsH: { en: "Trumps", de: "Trümpfe" },
      trumpsLead: todo("which cards are trumps and who decides.", "welche Karten Trumpf sind und wer das bestimmt."),
      trumpsAlt: { en: "Trumps from highest to lowest", de: "Trümpfe von hoch nach niedrig" },
      trumpsP: { en: "A trump beats every card of another suit. Trumps count as a suit of their own: if trumps are led, you must play a trump.", de: "Ein Trumpf sticht jede Karte einer anderen Farbe. Trümpfe sind eine eigene Farbe: Wird Trumpf ausgespielt, musst du Trumpf bedienen." },
    }),
  },

  "special-cards": {
    id: "special-cards",
    section: { id: "special-cards", h: "specialH", lead: "specialLead", content: [{ figure: "specials" }] },
    figures: {
      specials: {
        use: ["SpecialCards"],
        astro: `<SpecialCards items={figures.specials(t)} />`,
        js: `/** Special cards: one card per special card, texts in rules.specials (same order). Adjust to the game. */
export const specials = (t) => [["2", "♣"], ["8", "♥"], ["J", "♠"]].map((card, i) => ({ cards: [card], h: t.rules.specials[i].h, p: t.rules.specials[i].p }));`,
      },
    },
    texts: texts({
      nav: { "special-cards": { en: "Special cards", de: "Sonderkarten" } },
      specialH: { en: "Special cards", de: "Sonderkarten" },
      specialLead: todo("which cards have a special rule.", "welche Karten eine Sonderregel haben."),
      specials: [step(T, T), step(T, T), step(T, T)],
    }),
  },

  swap: {
    id: "swap",
    section: { id: "swap", h: "swapH", lead: "swapLead", content: [{ steps: "swapS" }] },
    texts: texts({
      nav: { swap: { en: "Swapping", de: "Tauschen" } },
      swapH: { en: "Swapping cards after the round", de: "Karten tauschen nach der Runde" },
      swapLead: todo("who swaps with whom, before the next round.", "wer mit wem tauscht, vor der nächsten Runde."),
      swapS: [
        step({ en: "Hand over the best cards", de: "Beste Karten abgeben" }, T),
        step({ en: "Give back any cards", de: "Beliebige Karten zurückgeben" }, T),
      ],
    }),
  },

  values: {
    id: "values",
    section: { id: "values", h: "valuesH", lead: "valuesLead", content: [{ figure: "values" }, { p: "valuesP" }] },
    figures: {
      values: {
        use: ["CardPoints"],
        astro: `<CardPoints items={figures.values()} size="xs" pip={false} />`,
        uses: ["cardValues"],
        js: `/** Card values: points of each card, the best one (0) highlighted. Adjust to the game. */
export const values = () => cardValues([["A", "♠", "1"], ["2", "♥", "2"], ["10", "♣", "10"], ["J", "♦", "11"], ["Q", "♠", "12"], ["K", "♥", "0"]], { best: "0" });`,
      },
    },
    texts: texts({
      nav: { values: { en: "Card values", de: "Kartenwerte" } },
      valuesH: { en: "Card values", de: "Kartenwerte" },
      valuesLead: { en: "At the end of a round you count the points of your cards. Fewer points are better.", de: "Am Ende einer Runde zählst du die Punkte deiner Karten. Weniger Punkte sind besser." },
      valuesP: todo("which card is the best and which the worst.", "welche Karte die beste und welche die schlechteste ist."),
    }),
  },

  powers: {
    id: "powers",
    section: { id: "powers", h: "powersH", lead: "powersLead", content: [{ figure: "powers" }] },
    figures: {
      powers: {
        use: ["SpecialCards"],
        astro: `<SpecialCards items={figures.powers(t)} />`,
        js: `/** Powers: one card per power, texts in rules.powers (same order). Adjust to the game. */
export const powers = (t) => [["7", "♥"], ["9", "♠"], ["J", "♦"]].map((card, i) => ({ cards: [card], h: t.rules.powers[i].h, p: t.rules.powers[i].p }));`,
      },
    },
    texts: texts({
      nav: { powers: { en: "Powers", de: "Fähigkeiten" } },
      powersH: { en: "Cards with powers", de: "Karten mit Fähigkeiten" },
      powersLead: { en: "Some cards have a power – but only if you drew them from the draw pile and discard them right away.", de: "Manche Karten haben eine Fähigkeit – aber nur, wenn du sie vom Nachziehstapel gezogen hast und gleich ablegst." },
      powers: [
        step({ en: "Peek", de: "Anschauen" }, todo("look at one of your own cards.", "eine eigene Karte anschauen.")),
        step({ en: "Spy", de: "Spionieren" }, todo("look at a card of another player.", "eine Karte eines Mitspielers anschauen.")),
        step({ en: "Swap", de: "Tauschen" }, todo("swap two cards without looking.", "zwei Karten blind tauschen.")),
      ],
    }),
  },

  call: {
    id: "call",
    section: { id: "call", h: "callH", lead: "callLead", content: [{ steps: "callS" }] },
    texts: texts({
      nav: { call: { en: "End of round", de: "Rundenende" } },
      callH: { en: "Ending the round", de: "Die Runde beenden" },
      callLead: todo("what you say to end the round and when you may.", "was man sagt, um die Runde zu beenden, und wann man darf."),
      callS: [
        step({ en: "Call", de: "Ansagen" }, T),
        step({ en: "One last turn", de: "Eine letzte Runde" }, T),
        step({ en: "Reveal", de: "Aufdecken" }, T),
      ],
    }),
  },

  cards: {
    id: "cards",
    section: { id: "cards", h: "cardsH", lead: "cardsLead", content: [{ figure: "cards" }] },
    figures: {
      cards: {
        use: ["RuleCards"],
        astro: `<RuleCards items={figures.cards(t)} />`,
        js: `/** The cards: one card per rule, texts in rules.cards (same order). Adjust to the game. */
export const cards = (t) => [["A", "♠"], ["2", "♥"], ["3", "♣"], ["K", "♦"]].map((card, i) => ({ card, h: t.rules.cards[i].h, p: t.rules.cards[i].p }));`,
      },
    },
    texts: texts({
      nav: { cards: { en: "The cards", de: "Die Karten" } },
      cardsH: { en: "What each card means", de: "Was jede Karte bedeutet" },
      cardsLead: todo("the rule of each card.", "die Regel jeder Karte."),
      cards: [step(T, T), step(T, T), step(T, T), step(T, T)],
    }),
  },

  safe: {
    id: "safe",
    section: { id: "safe", h: "safeH", lead: "safeLead", content: [{ figure: "safe" }] },
    figures: {
      safe: { astro: `<ul class="rules safe">
  {r.safe.map((item) => (
  <li><Fragment set:html={item} /></li>
  ))}
</ul>` },
    },
    texts: texts({
      nav: { safe: { en: "Play safe", de: "Sicher spielen" } },
      safeH: { en: "Play responsibly", de: "Verantwortungsvoll spielen" },
      safeLead: { en: "The game should be fun for everyone – including the next morning.", de: "Das Spiel soll allen Spaß machen – auch am nächsten Morgen." },
      safe: [
        { en: "<strong>Only for adults</strong> of legal drinking age in your country.", de: "<strong>Nur für Erwachsene</strong>, die im jeweiligen Land Alkohol trinken dürfen." },
        { en: "<strong>Always sips, never shots.</strong> Agree on small sips before you start.", de: "<strong>Immer Schlucke, nie Shots.</strong> Einigt euch vor dem Start auf kleine Schlucke." },
        { en: "<strong>No one has to drink alcohol.</strong> Water, soft drinks and alcohol-free beer count just as much.", de: "<strong>Niemand muss Alkohol trinken.</strong> Wasser, Softdrinks und alkoholfreies Bier zählen genauso." },
        { en: "<strong>Have water on the table</strong>, take breaks, and never drive after playing. If someone has had enough, they’re out – no discussion.", de: "<strong>Wasser auf den Tisch</strong>, Pausen machen und nach dem Spiel nie Auto fahren. Wer genug hat, steigt aus – ohne Diskussion." },
      ],
    }),
  },

  scoring: {
    id: "scoring",
    section: { id: "scoring", h: "scoringH", lead: "scoringLead", content: [{ p: "scoringP" }] },
    texts: texts({
      nav: { scoring: { en: "Scoring", de: "Wertung" } },
      scoringH: { en: "End of the game and scoring", de: "Spielende und Wertung" },
      scoringLead: todo("when the game ends.", "wann das Spiel endet."),
      scoringP: todo("how points are counted, who wins.", "wie gezählt wird, wer gewinnt."),
    }),
  },

  "scoring-sheet": {
    id: "scoring",
    section: { id: "scoring", h: "scoringH", lead: "scoringLead", content: [{ p: "scoringP" }, { figure: "sheetCta" }] },
    figures: {
      sheetCta: { note: "Hinweis auf den Online-Block (scoresheet/)", use: ["ScoreSheetCta"], astro: `<ScoreSheetCta href={lang.path + "scoresheet/"} text={r.sheetCta} btn={r.sheetCtaBtn} />` },
    },
    texts: texts({
      nav: { scoring: { en: "Scoring", de: "Wertung" } },
      scoringH: { en: "Scoring and end of the game", de: "Wertung und Spielende" },
      scoringLead: { en: "Everyone writes down the points of their cards after each round.", de: "Nach jeder Runde schreibt jeder die Punkte seiner Karten auf." },
      scoringP: todo("penalty for the caller, when the game ends (e.g. at 100 points), who wins.", "Strafe für den Ansager, wann das Spiel endet (z. B. bei 100 Punkten), wer gewinnt."),
      sheetCta: { en: "Keep score with the free online score sheet: it adds up the rounds for you.", de: "Punkte mit dem kostenlosen Online-Block aufschreiben: Er rechnet die Runden für dich zusammen." },
    }),
  },
};

// Example quiz questions (quiz.questions, components/Quiz.astro): marked TODO until they are checked
// against the rules of the game. a = answer (true = yes); cards / dice = the picture.
const q = (en, de, a, picture = {}) => ({ q: { en: `TODO: ${en[0]}`, de: `TODO: ${de[0]}` }, a, why: { en: en[1], de: de[1] }, ...picture });

const QUIZ = {
  generic: [
    q(["Question about a rule – yes or no?", "Explanation."], ["Frage zu einer Regel – ja oder nein?", "Erklärung."], true),
    q(["Another question?", "Explanation."], ["Noch eine Frage?", "Erklärung."], false),
  ],
  trick: [
    q(["♥9 was led and you still have a heart. May you play the ♠K?", "You must follow suit while you can."], ["♥9 wurde ausgespielt und du hast noch Herz. Darfst du ♠K legen?", "Du musst Farbe bekennen, solange du kannst."], false, { cards: ["9♥", "K♠"] }),
    q(["You have no heart left. May you trump the ♥9?", "Without the suit led you may play any card – also a trump."], ["Du hast kein Herz mehr. Darfst du die ♥9 stechen?", "Ohne die ausgespielte Farbe darfst du jede Karte legen – auch Trumpf."], true, { cards: ["9♥", "2♦"] }),
    q(["Does the ♥K beat the ♥9?", "Higher card of the suit led."], ["Sticht der ♥K die ♥9?", "Höhere Karte der ausgespielten Farbe."], true, { cards: ["9♥", "K♥"] }),
  ],
  shedding: [
    q(["The ♥7 is on top. May you play the ♥Q?", "Same suit."], ["Oben liegt ♥7. Darfst du die ♥Q legen?", "Gleiche Farbe."], true, { cards: ["7♥", "Q♥"] }),
    q(["The ♥7 is on top. May you play the ♠9?", "Neither the same suit nor the same rank."], ["Oben liegt ♥7. Darfst du die ♠9 legen?", "Weder gleiche Farbe noch gleicher Wert."], false, { cards: ["7♥", "9♠"] }),
    q(["The ♥7 is on top. May you play the ♣7?", "Same rank."], ["Oben liegt ♥7. Darfst du die ♣7 legen?", "Gleicher Wert."], true, { cards: ["7♥", "7♣"] }),
  ],
  climbing: [
    q(["A pair of 8s is on the table. May you play a pair of jacks?", "Same number of cards, higher rank."], ["Auf dem Tisch liegt ein Paar Achten. Darfst du ein Paar Buben legen?", "Gleich viele Karten, höherer Wert."], true, { cards: ["8♠", "8♥", "J♣", "J♦"] }),
    q(["A pair of 8s is on the table. May you play a single ace?", "You must play as many cards as the player before."], ["Auf dem Tisch liegt ein Paar Achten. Darfst du ein einzelnes Ass legen?", "Du musst so viele Karten legen wie der Spieler vor dir."], false, { cards: ["8♠", "8♥", "A♣"] }),
    q(["A 10 is on the table. May you play a 9?", "Only higher cards beat it."], ["Auf dem Tisch liegt eine 10. Darfst du eine 9 legen?", "Nur höhere Karten gehen drauf."], false, { cards: ["10♦", "9♠"] }),
  ],
  golf: [
    q(["Is the ♥K worth 0 points?", "Check the card values of the game."], ["Ist der ♥K 0 Punkte wert?", "Kartenwerte des Spiels prüfen."], true, { cards: ["K♥"], claim: { en: "0 points", de: "0 Punkte" } }),
    q(["Does this card have a power if you took it from the discard pile?", "Powers only count from the draw pile."], ["Hat diese Karte eine Fähigkeit, wenn du sie vom Ablagestapel nimmst?", "Fähigkeiten zählen nur vom Nachziehstapel."], false, { cards: ["7♠"] }),
    q(["Is the ace worth 1 point?", "Check the card values of the game."], ["Ist das Ass 1 Punkt wert?", "Kartenwerte des Spiels prüfen."], true, { cards: ["A♣"], claim: { en: "1 point", de: "1 Punkt" } }),
  ],
  dice: [
    q(["Is this a full house?", "Three of a kind and a pair."], ["Ist das ein Full House?", "Drei gleiche und ein Paar."], true, { dice: [3, 3, 3, 5, 5] }),
    q(["Is this a large straight?", "A large straight needs five dice in a row."], ["Ist das eine große Straße?", "Eine große Straße braucht fünf Würfel in Folge."], false, { dice: [1, 2, 3, 4, 6] }),
    q(["Is this three of a kind?", "Three dice show the same number."], ["Ist das ein Dreierpasch?", "Drei Würfel zeigen dieselbe Zahl."], true, { dice: [6, 6, 2, 6, 1] }),
  ],
  drinking: [
    q(["Do you have to drink alcohol?", "Water and soft drinks count just as much."], ["Musst du Alkohol trinken?", "Wasser und Softdrinks zählen genauso."], false),
    q(["You drew a king. Does a rule apply?", "Check the card rules of the game."], ["Du ziehst einen König. Gilt eine Regel?", "Kartenregeln des Spiels prüfen."], true, { cards: ["K♦"] }),
  ],
};

const fan = `---
// Picture in the big header (core components/HeadHero.astro), between the intro and the goal.
import { Card } from "@hostelgames/core/components";
---
<div class="fan" aria-hidden="true">
  <Card rank="A" suit="♠" />
  <Card rank="K" suit="♥" />
  <Card rank="Q" suit="♣" />
  <Card rank="J" suit="♦" />
</div>
`;
const throwArt = `---
// Picture in the big header (core components/HeadHero.astro), between the intro and the goal.
import { DiceFace } from "@hostelgames/core/components";
---
<div class="throw" aria-hidden="true">{[3, 5, 1, 6, 4].map((n) => <DiceFace n={n} />)}</div>
`;
const cardsGear = `---
// Picture in the fact sheet box "What you need" (core components/FactsheetGear.astro).
import { Card } from "@hostelgames/core/components";
---
<span class="fs-cards"><Card rank="A" suit="♠" size="xs" /><Card rank="K" suit="♥" size="xs" /></span>
`;
const diceGear = `---
// Picture in the fact sheet box "What you need" (core components/FactsheetGear.astro).
import { DiceFace } from "@hostelgames/core/components";
---
<span class="fs-dice"><DiceFace n={5} size="fs" /></span>
`;

const base = (category) => ({
  category,
  sections: ["setup", category === "dice" ? "how-to-play-dice" : "how-to-play", "scoring"],
  players: { min: 2, max: 6 },
  duration: "20–30 min",
  factsheet: { scales: [["luck", "skill", 50], ["easy", "complex", 30], ["kids", "adults", 30]], people: [2, 3] },
  heroArt: category === "dice" ? throwArt : fan,
  factsheetArt: category === "dice" ? diceGear : cardsGear,
  quiz: QUIZ[category === "dice" ? "dice" : category === "drinking" ? "drinking" : "generic"],
});

/** Families: what --family gives a new game. "generic" is the default (category from --category). */
export const FAMILIES = {
  generic: { about: "any game: setup, how to play, scoring", ...base("cards"), byCategory: true },
  trick: {
    about: "trick-taking card games (Schafkopf, Doppelkopf, Bridge): card order, trumps, example trick",
    ...base("cards"),
    sections: ["setup-ranks", "trumps", "how-to-play-trick", "scoring"],
    players: { min: 4, max: 4 },
    duration: "30–60 min",
    factsheet: { scales: [["luck", "skill", 70], ["easy", "complex", 70], ["kids", "adults", 60]], people: [3, 3] },
    quiz: QUIZ.trick,
  },
  shedding: {
    about: "get rid of your cards (Mau-Mau, Shithead): card order, special cards",
    ...base("cards"),
    sections: ["setup-ranks", "how-to-play", "special-cards", "scoring"],
    duration: "10–20 min",
    factsheet: { scales: [["luck", "skill", 40], ["easy", "complex", 20], ["kids", "adults", 20]], people: [2, 3] },
    quiz: QUIZ.shedding,
  },
  climbing: {
    about: "beat the cards on the table, ranks after each round (Arschloch, President): card order, swapping",
    ...base("cards"),
    sections: ["setup-ranks", "how-to-play", "scoring", "swap"],
    players: { min: 3, max: 8 },
    factsheet: { scales: [["luck", "skill", 50], ["easy", "complex", 30], ["kids", "adults", 40]], people: [2, 3] },
    quiz: QUIZ.climbing,
  },
  golf: {
    about: "fewest points wins, cards with powers (Cabo, Cambio): card values, powers, end of round, online score sheet",
    ...base("cards"),
    sections: ["setup", "values", "how-to-play", "powers", "call", "scoring-sheet"],
    pages: ["rules", "strategy", "quickstart", "scoresheet"],
    // Files in scripts/new-game/families/golf/ (score sheet page, its rules, its texts), copied over the game.
    files: "golf",
    common: texts({
      seo: {
        sheetT: { en: "__NAME__ Score Sheet Online – Free, Round by Round", de: "__NAME__ Punktezettel online – kostenlos, Runde für Runde" },
        sheetD: todo("the __NAME__ score sheet in your browser, no sign-up, saved on your device.", "der __NAME__-Block im Browser, ohne Anmeldung, gespeichert auf deinem Gerät."),
      },
    }),
    factsheet: { scales: [["luck", "skill", 50], ["easy", "complex", 40], ["kids", "adults", 30]], people: [2, 3] },
    quiz: QUIZ.golf,
  },
  dice: { about: "dice games (Kniffel, Jule): example throw, dice quiz", ...base("dice") },
  drinking: {
    about: "drinking games (King’s Cup): card rules, play responsibly",
    ...base("drinking"),
    sections: ["setup", "how-to-play", "cards", "safe"],
    players: { min: 3, max: 10 },
    factsheet: { scales: [["luck", "skill", 20], ["easy", "complex", 15], ["kids", "adults", 100]], people: [3, 3] },
  },
};

/** Section texts of the blocks in one language: { …rules } – nav merged. */
export function rulesTexts(blocks, code) {
  const out = {};
  for (const block of blocks) {
    for (const [key, value] of Object.entries(SECTIONS[block].texts[code])) {
      out[key] = key === "nav" ? { ...out[key], ...value } : value;
    }
  }
  return out;
}

/** Quiz questions of a family in one language. */
export const quizQuestions = (family, code) => texts(family.quiz)[code];
