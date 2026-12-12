// Mau-Mau's practice quiz "Can I play this?": one card on the discard pile, one in your hand.
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, pick, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];
// A 7 (cards still to draw) or a jack (wished suit) on top would need more than the picture shows.
const TOPS = RANKS.filter((rank) => rank !== "7" && rank !== "J");

/** Returns [allowed, explanation] for playing `mine` on `top`. */
function judge({ top, mine }, text) {
  if (mine.rank === "J") return [true, text.jack];
  if (mine.suit === top.suit) return [true, text.suit];
  if (mine.rank === top.rank) return [true, text.rank];
  return [false, text.none];
}

function deal() {
  const top = { rank: pick(TOPS), suit: pick(SUITS) };
  let mine;
  do {
    // About half the questions fit: same suit, same rank, anything or nothing that fits.
    const kind = pick(["suit", "rank", "any", "no", "no"]);
    const no = kind === "no";
    mine = {
      rank: kind === "rank" ? top.rank : pick(no ? RANKS.filter((r) => r !== top.rank && r !== "J") : RANKS),
      suit: kind === "suit" ? top.suit : pick(no ? SUITS.filter((s) => s !== top.suit) : SUITS),
    };
  } while (mine.rank === top.rank && mine.suit === top.suit); // every card exists only once
  $("topCard").innerHTML = cardHTML(top.rank, top.suit);
  $("myCard").innerHTML = cardHTML(mine.rank, mine.suit);
  return { top, mine };
}

startQuiz({ deal, judge });
