// President's practice quiz "Can I play this?": what lies on top and what you want to play.
// Buttons, feedback, score and the card pictures come from the core (/assets/core/quiz.js).

import { startQuiz, cardsHTML, pick, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const RANKS = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"]; // low to high
const value = (rank) => RANKS.indexOf(rank);

/** n cards of one rank, in different suits that are not in `taken`. */
function set(rank, n, taken = []) {
  const suits = SUITS.filter((suit) => !taken.includes(suit)).sort(() => Math.random() - 0.5);
  return { rank, n, suits: suits.slice(0, n) };
}

/** Returns [allowed, explanation] for playing `mine` on `top`. */
function judge({ top, mine }, text) {
  if (mine.n !== top.n) return [false, text.count];
  if (top.rank === RANKS.at(-1)) return [false, text.topHighest];
  if (mine.rank === top.rank) return [false, text.equal];
  if (value(mine.rank) < value(top.rank)) return [false, text.lower];
  return mine.rank === RANKS.at(-1) ? [true, text.highest] : [true, text.higher];
}

function deal() {
  const n = pick([1, 1, 2, 2, 3]);
  const top = set(pick(RANKS), n);
  // Mostly the same number of cards, so the rank decides.
  const count = Math.random() < 0.8 ? n : pick([1, 2, 3].filter((c) => c !== n));
  // The same rank only if there are enough suits left for both.
  const ranks = RANKS.filter((rank) => rank !== top.rank || n + count <= 4);
  // With the same number of cards, about half the time a higher rank.
  const higher = ranks.filter((rank) => value(rank) > value(top.rank));
  const rank = count === n && higher.length && Math.random() < 0.5 ? pick(higher) : pick(ranks);
  const mine = set(rank, count, rank === top.rank ? top.suits : []);
  $("topCard").innerHTML = cardsHTML(top.suits.map((suit) => [top.rank, suit]));
  $("myCard").innerHTML = cardsHTML(mine.suits.map((suit) => [mine.rank, suit]));
  return { top, mine };
}

startQuiz({ deal, judge });
