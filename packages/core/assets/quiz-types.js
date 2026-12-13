// Ready-made kinds of quiz questions for several games (published as /assets/core/quiz-types.js).
// The game's own assets/quiz.js only says which cards and rules it has:
//
//   import { beatQuiz } from "./core/quiz-types.js";
//   beatQuiz({ ranks: ["7", "8", "9", "10", "J", "Q", "K", "A"] });
//
//   beatQuiz   "Can you play them?": cards on top and your cards (Asshole, President)
//   claimQuiz  "Is that right?": one card and a claim about its points or its power (Cabo, Cambio)
//   trumpQuiz  "Is it a trump?": one card (Doppelkopf, Schafkopf)
//
// Each one needs the texts listed above it in the game's quiz.json. A different kind of question:
// startQuiz() in quiz.js.
import { startQuiz, cardHTML, cardsHTML, claim, fill, pick, RANKS, SUITS } from "./quiz.js";

const $ = (id) => document.getElementById(id);

/** Hearts or diamonds? */
export const isRed = (suit) => suit === "♥" || suit === "♦";

// ---------- Beat: cards on top, your cards ----------

/** Judge of beatQuiz: same number of cards and a higher rank. */
export const beatJudge = (ranks) => ({ top, mine }, text) => {
  const highest = ranks.at(-1);
  if (mine.n !== top.n) return [false, text.count];
  if (top.rank === highest) return [false, text.topHighest];
  if (mine.rank === top.rank) return [false, text.equal];
  if (ranks.indexOf(mine.rank) < ranks.indexOf(top.rank)) return [false, text.lower];
  return [true, mine.rank === highest ? text.highest : text.higher];
};

/** Question of beatQuiz: { top, mine }, each { rank, n, suits } – no card twice. */
export function beatDeal(ranks) {
  const set = (rank, n, taken = []) => {
    const suits = SUITS.filter((suit) => !taken.includes(suit)).sort(() => Math.random() - 0.5);
    return { rank, n, suits: suits.slice(0, n) };
  };
  const n = pick([1, 1, 2, 2, 3]);
  const top = set(pick(ranks), n);
  // Mostly the same number of cards, so the rank decides.
  const count = Math.random() < 0.8 ? n : pick([1, 2, 3].filter((c) => c !== n));
  // The same rank only if there are enough suits left for both.
  const possible = ranks.filter((rank) => rank !== top.rank || n + count <= 4);
  // With the same number of cards, about half the time a higher rank.
  const higher = possible.filter((rank) => ranks.indexOf(rank) > ranks.indexOf(top.rank));
  const rank = count === n && higher.length && Math.random() < 0.5 ? pick(higher) : pick(possible);
  return { top, mine: set(rank, count, rank === top.rank ? top.suits : []) };
}

/**
 * Cards of one rank beat the same number of cards of a lower rank.
 * Texts: top, mine; count, topHighest, equal, lower, higher, highest.
 * @param {{ ranks: string[] }} rules  ranks from low to high
 */
export function beatQuiz({ ranks }) {
  startQuiz({
    judge: beatJudge(ranks),
    deal() {
      const question = beatDeal(ranks);
      const show = ({ rank, suits }) => cardsHTML(suits.map((suit) => [rank, suit]));
      $("topCard").innerHTML = show(question.top);
      $("myCard").innerHTML = show(question.mine);
      return question;
    },
  });
}

// ---------- Claim: one card and a claim about it ----------

/** Judge of claimQuiz: is the claimed number of points / the claimed power the card's own? */
export const claimJudge = ({ points, power, pointsText }) => ({ rank, suit, kind, n, power: claimed }, text) => {
  if (kind === "points") {
    const real = points(rank, suit);
    return [n === real, fill(text[pointsText(rank, suit)], { n: real })];
  }
  const real = power(rank, suit);
  return [claimed === real, text[`why_${real}`]];
};

/** Question of claimQuiz: { rank, suit, kind: "points", n } or { rank, suit, kind: "power", power }. */
export function claimDeal({ points, power, powers }) {
  const rank = pick(RANKS);
  const suit = pick(SUITS);
  const honest = Math.random() < 0.5; // half the claims are right
  if (pick(["points", "power"]) === "points") {
    const real = points(rank, suit);
    // Wrong claims are close – or, if red and black count differently, the points of the other colour.
    const other = points(rank, isRed(suit) ? "♠" : "♥");
    return { rank, suit, kind: "points", n: honest ? real : other !== real ? other : real + pick([-2, -1, 1, 2]) };
  }
  const real = power(rank, suit);
  return { rank, suit, kind: "power", power: honest ? real : pick(powers.filter((p) => p !== real)) };
}

/**
 * Points and powers of the cards.
 * Texts: card; claimPoints ("worth {n} points"), claim_<power>, why_<power> and the texts pointsText names.
 * @param {object} rules
 * @param {(rank: string, suit: string) => number} rules.points      points of a card
 * @param {(rank: string, suit: string) => string} rules.pointsText  key of the explanation, may use {n}
 * @param {(rank: string, suit: string) => string} rules.power       power of a card
 * @param {string[]} rules.powers                                    all powers ("none" included)
 */
export function claimQuiz(rules) {
  startQuiz({
    judge: claimJudge(rules),
    deal(text) {
      const question = claimDeal(rules);
      claim(question.kind === "points"
        ? fill(text.claimPoints, { n: String(question.n).replace("-", "−") })
        : text[`claim_${question.power}`]);
      $("quizCard").innerHTML = cardHTML(question.rank, question.suit);
      return question;
    },
  });
}

// ---------- Trump: one card ----------

/** Judge of trumpQuiz: trump() names the text that explains why, or null for a plain card. */
export const trumpJudge = (trump) => ({ rank, suit }, text) => {
  const why = trump(rank, suit);
  return why ? [true, text[why]] : [false, text.plain];
};

/**
 * Is the card a trump?
 * Texts: card; plain (no trump) and the texts trump() names.
 * @param {object} rules
 * @param {string[]} rules.ranks                                       ranks of the deck
 * @param {(rank: string, suit: string) => string|null} rules.trump    key of the explanation, null = no trump
 * @param {Record<string, string>} [rules.letters]                     letter on the card per rank (Schafkopf: O, U …)
 * @param {string[]} [rules.suits]                                     suits of the deck (default ♠ ♥ ♦ ♣; Schafkopf: BAVARIAN_SUITS)
 */
export function trumpQuiz({ ranks, trump, letters = {}, suits = SUITS }) {
  startQuiz({
    judge: trumpJudge(trump),
    deal() {
      const card = { rank: pick(ranks), suit: pick(suits) };
      $("quizCard").innerHTML = cardHTML(letters[card.rank] ?? card.rank, card.suit);
      claim("");
      return card;
    },
  });
}
