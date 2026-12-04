// King's Cup's practice quiz "What does this card mean?": one card and the name of a card rule.
// The names come from the rules page (_includes/quiz-data.njk), so they always match it.
// Buttons, feedback, score and the card picture come from the core (/assets/core/quiz.js).

import { startQuiz, cardHTML, claim, quizData, pick, fill, RANKS, SUITS } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const NAMES = quizData(); // rank → name of its rule

/** Returns [true if the name is right, explanation]. */
function judge({ rank, name }, text) {
  return [NAMES[rank] === name, fill(text.why, { name: NAMES[rank] })];
}

function deal() {
  const rank = pick(RANKS);
  const name = Math.random() < 0.5 ? NAMES[rank] : NAMES[pick(RANKS.filter((r) => r !== rank))];
  $("quizCard").innerHTML = cardHTML(rank, pick(SUITS));
  claim(name);
  return { rank, name };
}

startQuiz({ deal, judge });
