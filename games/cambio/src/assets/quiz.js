// Cambio's practice quiz "Is that right?": one card and a claim about its points or its power.
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, claim, pick, fill, RANKS, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const red = (suit) => suit === "♥" || suit === "♦";

/** Points of a card: red king −1, ace 1, jack, queen and black king 10, otherwise its number. */
function value(rank, suit) {
  if (rank === "A") return 1;
  if (rank === "J" || rank === "Q") return 10;
  if (rank === "K") return red(suit) ? -1 : 10;
  return Number(rank);
}

const POWERS = ["peek", "spy", "blind", "look", "none"];

/** Power of a card: 7/8 peek, 9/10 spy, jack/queen blind swap, black king look and swap. */
function powerOf(rank, suit) {
  if (rank === "7" || rank === "8") return "peek";
  if (rank === "9" || rank === "10") return "spy";
  if (rank === "J" || rank === "Q") return "blind";
  if (rank === "K") return red(suit) ? "none" : "look";
  return "none";
}

/** Returns [true if the claim is right, explanation]. */
function judge({ rank, suit, kind, n, power }, text) {
  if (kind === "points") {
    const real = value(rank, suit);
    return [n === real, rank === "K" ? (red(suit) ? text.redKing : text.blackKing)
      : rank === "A" ? text.ace : rank === "J" || rank === "Q" ? text.face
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
