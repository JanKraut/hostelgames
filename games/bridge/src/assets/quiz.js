// Bridge's practice quiz "May you bid this?": the last bid of the auction and the bid you want to make.
// The No Trump sign (NT / SA) comes from the rules page (_includes/quiz-data.njk).
// Buttons, feedback, score and flow come from the core (/assets/core/quiz.js).

import { startQuiz, quizData, pick, fill } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const { nt } = quizData();
const STRAINS = ["♣", "♦", "♥", "♠", "NT"]; // low to high

function bidHTML({ level, strain }) {
  const red = strain === "♦" || strain === "♥" ? " r" : "";
  return `<div class="quiz-bid${red}">${level}<span>${strain === "NT" ? nt : strain}</span></div>`;
}

/** Returns [allowed, explanation] for bidding `mine` after `top`. */
function judge({ top, mine }, text) {
  const order = { nt };
  if (mine.level > top.level) return [true, text.higherLevel];
  if (mine.level < top.level) return [false, text.lowerLevel];
  const diff = STRAINS.indexOf(mine.strain) - STRAINS.indexOf(top.strain);
  if (diff === 0) return [false, text.same];
  return diff > 0 ? [true, fill(text.higherStrain, order)] : [false, fill(text.lowerStrain, order)];
}

function deal() {
  const top = { level: pick([1, 2, 3, 4, 5, 6]), strain: pick(STRAINS) };
  // Mostly the same level, so the order of the strains decides.
  const mine = { level: top.level + pick([-1, 0, 0, 0, 1]), strain: pick(STRAINS) };
  if (mine.level < 1) mine.level = 1;
  $("topCard").innerHTML = bidHTML(top);
  $("myCard").innerHTML = bidHTML(mine);
  return { top, mine };
}

startQuiz({ deal, judge });
