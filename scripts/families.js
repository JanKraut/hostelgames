// Families of games for scripts/new-game.js (--family): which sections the rules page gets, the
// building blocks in them (card order, example trick, special cards, point values, dice …), the
// first texts (de + en, open ones start with "TODO"), example quiz questions and the facts for
// game.json. A family is only a start: the new game's files are its own afterwards.
//
//   SECTIONS  one building block each: anchor (id) of the section, Nunjucks of the section
//             (r = t.rules, card() / cardRow() / die() / steps() are imported), its texts in en and de.
//             Several blocks can share an anchor (setup and setup-ranks are both #setup).
//   FAMILIES  per family: category, sections (blocks, in the order of the page), game.json facts,
//             header picture, quiz questions and extra files (scripts/families/<family>/, copied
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
    njk: `  <section id="setup">
    <h2>{{ r.setupH }}</h2>
    <p class="lead">{{ r.setupLead | safe }}</p>
    <ul class="rules">
      {%- for item in r.setupList %}
      <li>{{ item | safe }}</li>
      {%- endfor %}
    </ul>
  </section>`,
    texts: texts({
      setupLead: todo("what you need and how the game starts.", "was man braucht und wie das Spiel beginnt."),
      setupList: [todo("material (cards, dice, paper …)", "Material (Karten, Würfel, Papier …)"), todo("who starts", "wer anfängt")],
    }),
  },

  "setup-ranks": {
    id: "setup",
    njk: `  <section id="setup">
    <h2>{{ r.setupH }}</h2>
    <p class="lead">{{ r.setupLead | safe }}</p>
    {#- Card order, lowest left. Adjust to the pack of the game (e.g. 32 cards: 7 to ace). -#}
    <div class="ranks" role="img" aria-label="{{ r.rankAlt }}">
      {{ cardRow([["2","♠"],["3","♥"],["4","♣"],["5","♦"],["6","♠"],["7","♥"],["8","♣"],["9","♦"],["10","♠"],["J","♥"],["Q","♣"],["K","♦"],["A","♠"]]) }}
    </div>
    <div class="rankscale" aria-hidden="true"><span>{{ r.rankLow }}</span><span>{{ r.rankHigh }}</span></div>

    <h3 class="sub">{{ r.dealH }}</h3>
    <ul class="rules">
      {%- for item in r.setupList %}
      <li>{{ item | safe }}</li>
      {%- endfor %}
    </ul>
  </section>`,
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
    njk: `  <section id="how-to-play">
    <h2>{{ r.playH }}</h2>
    <p class="lead">{{ r.playLead | safe }}</p>
    {{ steps(r.playS) }}
  </section>`,
    texts: texts({
      nav: { "how-to-play": { en: "How to play", de: "Spielablauf" } },
      playH: { en: "How to play", de: "Spielablauf" },
      playLead: todo("a turn in one sentence.", "ein Zug in einem Satz."),
      playS: [step(T, T), step(T, T), step(T, T)],
    }),
  },

  "how-to-play-trick": {
    id: "how-to-play",
    njk: `  <section id="how-to-play">
    <h2>{{ r.playH }}</h2>
    <p class="lead">{{ r.playLead | safe }}</p>
    {{ steps(r.playS) }}

    {#- Example trick: four players, the last card wins (class tr-win). Cards: adjust to the game. -#}
    <h3 class="sub">{{ r.trickH }}</h3>
    <ol class="trick" aria-label="{{ r.trickAlt }}">
      {%- for c in [["9", "♥"], ["K", "♥"], ["7", "♥"], ["2", "♦"]] %}
      <li class="{{ 'tr-win' if loop.last }}">
        <span class="tr-who">{{ r.trick[loop.index0].who }}</span>
        <span class="tr-cards" aria-hidden="true">{{ card(c[0], c[1], "xs", pip=false) }}</span>
        <span class="tr-say">{{ r.trick[loop.index0].say }}</span>
      </li>
      {%- endfor %}
    </ol>
    <p class="tr-note">{{ r.trickNote | safe }}</p>
  </section>`,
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
    njk: `  <section id="how-to-play">
    <h2>{{ r.playH }}</h2>
    <p class="lead">{{ r.playLead | safe }}</p>
    {{ steps(r.playS) }}
    {#- Example throw: adjust the dice to the example in the texts. -#}
    <div class="throw" role="img" aria-label="{{ r.throwAlt }}">{% for n in [2, 5, 5, 3, 6] %}{{ die(n) }}{% endfor %}</div>
    <p>{{ r.throwP | safe }}</p>
  </section>`,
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
    njk: `  <section id="trumps">
    <h2>{{ r.trumpsH }}</h2>
    <p class="lead">{{ r.trumpsLead | safe }}</p>
    {#- Trumps, highest first. Adjust to the game. -#}
    <div class="ranks" role="img" aria-label="{{ r.trumpsAlt }}">
      {{ cardRow([["A","♦"],["K","♦"],["Q","♦"],["J","♦"],["10","♦"],["9","♦"]]) }}
    </div>
    <p>{{ r.trumpsP | safe }}</p>
  </section>`,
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
    njk: `  <section id="special-cards">
    <h2>{{ r.specialH }}</h2>
    <p class="lead">{{ r.specialLead | safe }}</p>
    {#- One card per special card, texts in rules.specials (same order). -#}
    <div class="rulecards">
      {%- for c in [["2", "♣"], ["8", "♥"], ["J", "♠"]] %}
      <div class="rulecard">
        {{ card(c[0], c[1], "sm") }}
        <div>
          <h3>{{ r.specials[loop.index0].h }}</h3>
          <p>{{ r.specials[loop.index0].p | safe }}</p>
        </div>
      </div>
      {%- endfor %}
    </div>
  </section>`,
    texts: texts({
      nav: { "special-cards": { en: "Special cards", de: "Sonderkarten" } },
      specialH: { en: "Special cards", de: "Sonderkarten" },
      specialLead: todo("which cards have a special rule.", "welche Karten eine Sonderregel haben."),
      specials: [step(T, T), step(T, T), step(T, T)],
    }),
  },

  swap: {
    id: "swap",
    njk: `  <section id="swap">
    <h2>{{ r.swapH }}</h2>
    <p class="lead">{{ r.swapLead | safe }}</p>
    {{ steps(r.swapS) }}
  </section>`,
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
    njk: `  <section id="values">
    <h2>{{ r.valuesH }}</h2>
    <p class="lead">{{ r.valuesLead | safe }}</p>
    {#- Points of each card. Adjust to the game. -#}
    <ul class="points">
      {%- for p in [["A", "♠", "1"], ["2", "♥", "2"], ["10", "♣", "10"], ["J", "♦", "11"], ["Q", "♠", "12"], ["K", "♥", "0"]] %}
      <li>{{ card(p[0], p[1], "xs", pip=false) }}<b>{{ p[2] }}</b></li>
      {%- endfor %}
    </ul>
    <p>{{ r.valuesP | safe }}</p>
  </section>`,
    texts: texts({
      nav: { values: { en: "Card values", de: "Kartenwerte" } },
      valuesH: { en: "Card values", de: "Kartenwerte" },
      valuesLead: { en: "At the end of a round you count the points of your cards. Fewer points are better.", de: "Am Ende einer Runde zählst du die Punkte deiner Karten. Weniger Punkte sind besser." },
      valuesP: todo("which card is the best and which the worst.", "welche Karte die beste und welche die schlechteste ist."),
    }),
  },

  powers: {
    id: "powers",
    njk: `  <section id="powers">
    <h2>{{ r.powersH }}</h2>
    <p class="lead">{{ r.powersLead | safe }}</p>
    {#- One card per power, texts in rules.powers (same order). -#}
    <div class="rulecards">
      {%- for c in [["7", "♥"], ["9", "♠"], ["J", "♦"]] %}
      <div class="rulecard">
        {{ card(c[0], c[1], "sm") }}
        <div>
          <h3>{{ r.powers[loop.index0].h }}</h3>
          <p>{{ r.powers[loop.index0].p | safe }}</p>
        </div>
      </div>
      {%- endfor %}
    </div>
  </section>`,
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
    njk: `  <section id="call">
    <h2>{{ r.callH }}</h2>
    <p class="lead">{{ r.callLead | safe }}</p>
    {{ steps(r.callS) }}
  </section>`,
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
    njk: `  <section id="cards">
    <h2>{{ r.cardsH }}</h2>
    <p class="lead">{{ r.cardsLead | safe }}</p>
    {#- One card per rule, texts in rules.cards (same order). -#}
    <div class="rulecards">
      {%- for c in [["A", "♠"], ["2", "♥"], ["3", "♣"], ["K", "♦"]] %}
      <div class="rulecard">
        {{ card(c[0], c[1], "sm") }}
        <div>
          <h3>{{ r.cards[loop.index0].h }}</h3>
          <p>{{ r.cards[loop.index0].p | safe }}</p>
        </div>
      </div>
      {%- endfor %}
    </div>
  </section>`,
    texts: texts({
      nav: { cards: { en: "The cards", de: "Die Karten" } },
      cardsH: { en: "What each card means", de: "Was jede Karte bedeutet" },
      cardsLead: todo("the rule of each card.", "die Regel jeder Karte."),
      cards: [step(T, T), step(T, T), step(T, T), step(T, T)],
    }),
  },

  safe: {
    id: "safe",
    njk: `  <section id="safe">
    <h2>{{ r.safeH }}</h2>
    <p class="lead">{{ r.safeLead | safe }}</p>
    <ul class="rules safe">
      {%- for item in r.safe %}
      <li>{{ item | safe }}</li>
      {%- endfor %}
    </ul>
  </section>`,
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
    njk: `  <section id="scoring">
    <h2>{{ r.scoringH }}</h2>
    <p class="lead">{{ r.scoringLead | safe }}</p>
    <p>{{ r.scoringP | safe }}</p>
  </section>`,
    texts: texts({
      nav: { scoring: { en: "Scoring", de: "Wertung" } },
      scoringH: { en: "End of the game and scoring", de: "Spielende und Wertung" },
      scoringLead: todo("when the game ends.", "wann das Spiel endet."),
      scoringP: todo("how points are counted, who wins.", "wie gezählt wird, wer gewinnt."),
    }),
  },

  "scoring-sheet": {
    id: "scoring",
    njk: `  <section id="scoring">
    <h2>{{ r.scoringH }}</h2>
    <p class="lead">{{ r.scoringLead | safe }}</p>
    <p>{{ r.scoringP | safe }}</p>
    {{ sheetCta(lang.path + "scoresheet/", r.sheetCta, r.sheetCtaBtn) }}
  </section>`,
    texts: texts({
      nav: { scoring: { en: "Scoring", de: "Wertung" } },
      scoringH: { en: "Scoring and end of the game", de: "Wertung und Spielende" },
      scoringLead: { en: "Everyone writes down the points of their cards after each round.", de: "Nach jeder Runde schreibt jeder die Punkte seiner Karten auf." },
      scoringP: todo("penalty for the caller, when the game ends (e.g. at 100 points), who wins.", "Strafe für den Ansager, wann das Spiel endet (z. B. bei 100 Punkten), wer gewinnt."),
      sheetCta: { en: "Keep score with the free online score sheet: it adds up the rounds for you.", de: "Punkte mit dem kostenlosen Online-Block aufschreiben: Er rechnet die Runden für dich zusammen." },
    }),
  },
};

// Example quiz questions (quiz.questions, includes/quiz.njk): marked TODO until they are checked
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

const fan = `{#- Picture in the big header (core includes/hero.njk), between the intro and the goal. -#}
{%- from "card.njk" import card -%}
<div class="fan" aria-hidden="true">
  {{ card("A", "♠") }}
  {{ card("K", "♥") }}
  {{ card("Q", "♣") }}
  {{ card("J", "♦") }}
</div>
`;
const throwArt = `{#- Picture in the big header (core includes/hero.njk), between the intro and the goal. -#}
{%- from "dice.njk" import die -%}
<div class="throw" aria-hidden="true">{% for n in [3, 5, 1, 6, 4] %}{{ die(n) }}{% endfor %}</div>
`;
const cardsGear = `{#- Picture in the fact sheet box "What you need" (core includes/factsheet-gear.njk). -#}
{%- from "card.njk" import card -%}
<span class="fs-cards">{{ card("A", "♠", "xs") }}{{ card("K", "♥", "xs") }}</span>
`;
const diceGear = `{#- Picture in the fact sheet box "What you need" (core includes/factsheet-gear.njk). -#}
{%- from "dice.njk" import die -%}
<span class="fs-dice">{{ die(5, "fs") }}</span>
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
    // Files in scripts/families/golf/ (score sheet page, its rules, its texts), copied over the game.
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
