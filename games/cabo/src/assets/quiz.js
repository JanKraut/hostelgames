// Cabo's practice quiz "Is that right?": one card and a claim about its points or its power.
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, claim, pick, fill, RANKS, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const red = (suit) => suit === "♥" || suit === "♦";

/** Points of a card: ace 1, jack 11, queen 12, red king 0, black king 13, otherwise its number. */
function value(rank, suit) {
  if (rank === "A") return 1;
  if (rank === "J") return 11;
  if (rank === "Q") return 12;
  if (rank === "K") return red(suit) ? 0 : 13;
  return Number(rank);
}

const POWERS = ["peek", "spy", "swap", "none"];

/** Power of a card: 7/8 peek, 9/10 spy, jack/queen swap, all others none. */
function powerOf(rank) {
  if (rank === "7" || rank === "8") return "peek";
  if (rank === "9" || rank === "10") return "spy";
  if (rank === "J" || rank === "Q") return "swap";
  return "none";
}

/** Returns [true if the claim is right, explanation]. */
function judge({ rank, suit, kind, n, power }, text) {
  if (kind === "points") {
    const real = value(rank, suit);
    return [n === real, rank === "K" ? (red(suit) ? text.redKing : text.blackKing)
      : rank === "A" ? text.ace : rank === "J" ? text.jack : rank === "Q" ? text.queen
      : fill(text.number, { n: real })];
  }
  const real = powerOf(rank, suit);
  return [power === real, text["why_" + real]];
}

function deal(text) {
  const rank = pick(RANKS);
  const suit = pick(SUITS);
  const question = { rank, suit, kind: pick(["points", "power"]) };
  if (question.kind === "points") {
    const real = value(rank, suit);
    // Half the claims are right, the others are close – or the other king.
    const wrong = rank === "K" ? value("K", red(suit) ? "♠" : "♥") : real + pick([-2, -1, 1, 2]);
    question.n = Math.random() < 0.5 ? real : wrong;
    claim(fill(text.claimPoints, { n: String(question.n).replace("-", "−") }));
  } else {
    const real = powerOf(rank, suit);
    question.power = Math.random() < 0.5 ? real : pick(POWERS.filter((p) => p !== real));
    claim(text["claim_" + question.power]);
  }
  $("quizCard").innerHTML = cardHTML(rank, suit);
  return question;
}

startQuiz({ deal, judge });
