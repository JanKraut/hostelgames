// Practice quiz from a list of questions in the texts (published as /assets/core/quiz-list.js).
// A game without its own src/assets/quiz.js only writes the questions into quiz.json – no JavaScript:
//
//   "questions": [
//     { "q": "May you play the 8♥ on the 7♥?", "a": true, "why": "Same suit.", "cards": ["7♥", "8♥"] },
//     { "q": "Is that a full house?", "a": false, "why": "…", "dice": [2, 2, 5, 5, 6] },
//     { "q": "Is that right?", "a": true, "why": "…", "cards": ["K♥"], "claim": "0 points" }
//   ]
//
// q question, a answer (true = yes), why explanation after the answer (optional), and as picture
// (optional) cards (rank + ♠ ♥ ♦ ♣), dice (1–6) and/or claim (text below the picture).
// The questions come in random order; each one once before any comes again.
// a, cards and dice are the same in every language (npm run check).
import { startQuiz, cardHTML, cardsHTML, claim, dieHTML } from "./quiz.js";

const $ = (id) => document.getElementById(id);
const parse = (card) => [card.slice(0, -1), card.slice(-1)];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

let queue = [];
let last = -1;

/** Next question: each once in random order, never the same twice in a row. */
function nextIndex(count) {
  if (!queue.length) {
    queue = shuffle([...Array(count).keys()]);
    if (count > 1 && queue[queue.length - 1] === last) queue.unshift(queue.pop());
  }
  return (last = queue.pop());
}

function deal(text) {
  const question = text.questions[nextIndex(text.questions.length)];
  document.querySelector("#practice .q").innerHTML = question.q;
  const cards = question.cards ?? [];
  let picture = cards.length === 1 ? cardHTML(...parse(cards[0])) : cards.length ? cardsHTML(cards.map(parse)) : "";
  if (question.dice?.length) picture += `<div class="quiz-dice">${question.dice.map(dieHTML).join("")}</div>`;
  $("quizCard").innerHTML = picture;
  claim(question.claim);
  $("quizStage").hidden = !picture && !question.claim;
  return question;
}

startQuiz({ deal, judge: (question) => [question.a, question.why ?? ""] });
