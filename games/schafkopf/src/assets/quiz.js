// Schafkopf's practice quiz "Trump or not?": one card, is it a trump in the Sauspiel?
// Rank letters come from the rules page (_includes/quiz-data.njk: de O/U, en Q/J).
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, claim, quizData, pick, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const LETTERS = quizData(); // { O, U, K, A } in the language of the page
const RANKS = ["7", "8", "9", "10", "U", "O", "K", "A"];

/** Sauspiel: all Ober, all Unter and all hearts are trumps. */
function judge({ rank, suit }, text) {
  if (rank === "O") return [true, text.ober];
  if (rank === "U") return [true, text.unter];
  if (suit === "♥") return [true, text.heart];
  return [false, text.plain];
}

function deal() {
  const card = { rank: pick(RANKS), suit: pick(SUITS) };
  $("quizCard").innerHTML = cardHTML(LETTERS[card.rank] ?? card.rank, card.suit);
  claim("");
  return card;
}

startQuiz({ deal, judge });
