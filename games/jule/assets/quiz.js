// Jule's practice quiz "Does this roll count?": your sheet so far and the number you just rolled.
// Buttons, feedback, score and the die come from the core (/assets/core/quiz.js).

import { startQuiz, dieHTML, claim, pick, fill } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const list = (from, to) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => (from < to ? from + i : from - i));

/** Returns [true if the roll counts, explanation]. */
function judge({ phase, need, roll }, text) {
  if (phase === "turn") return roll === 6 ? [true, text.turnOk] : [false, text.turnNo];
  if (roll === need) return [true, fill(phase === "there" ? text.write : text.strike, { need })];
  return [false, fill(text.miss, { need })];
}

function deal(text) {
  // Where you are: on the way there (0–5 written), at the turn (1–6 written) or on the way back.
  const step = pick(list(0, 11));
  let question;
  if (step < 6) {
    question = { phase: "there", need: step + 1 };
    claim(step === 0 ? text.sheetEmpty : fill(text.sheetThere, { list: list(1, step).join(" ") }));
  } else if (step === 6) {
    question = { phase: "turn", need: 6 };
    claim(text.sheetTurn);
  } else {
    const struck = step - 6; // 6, 5 … already struck off
    question = { phase: "back", need: 6 - struck };
    claim(fill(text.sheetBack, { list: list(6, 7 - struck).join(" ") }));
  }
  // Half the rolls are the number you need.
  question.roll = Math.random() < 0.5 ? question.need : pick(list(1, 6).filter((n) => n !== question.need));
  $("quizCard").innerHTML = dieHTML(question.roll);
  return question;
}

startQuiz({ deal, judge });
