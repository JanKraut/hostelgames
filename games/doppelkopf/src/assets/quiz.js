// Doppelkopf's practice quiz "Trump or not?": one card, is it a trump in a normal game?
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, claim, pick, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const RANKS = ["9", "10", "J", "Q", "K", "A"];

/** Normal game: 10 of hearts (Dulle), all queens, all jacks and all diamonds are trumps. */
function judge({ rank, suit }, text) {
  if (rank === "10" && suit === "♥") return [true, text.dulle];
  if (rank === "Q") return [true, text.queen];
  if (rank === "J") return [true, text.jack];
  if (suit === "♦") return [true, text.diamond];
  return [false, text.plain];
}

function deal() {
  const card = { rank: pick(RANKS), suit: pick(SUITS) };
  $("quizCard").innerHTML = cardHTML(card.rank, card.suit);
  claim("");
  return card;
}

startQuiz({ deal, judge });
