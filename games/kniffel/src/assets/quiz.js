// Kniffel's practice quiz "Does this roll count?": five rolled dice and one box from the lower section.
// Buttons, feedback, score and flow come from the core (/assets/core/quiz.js).

import { startQuiz, pick } from "./core/quiz.js";

const $ = (id) => document.getElementById(id);
const BOXES = JSON.parse($("quiz-boxes").textContent);

// Pip positions 1–9 in the 3 × 3 grid, matching packages/core/includes/dice.njk.
const PIPS = [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

function dieHTML(n) {
  const pips = PIPS[n];
  let cells = "";
  for (let i = 1; i <= 9; i++) cells += pips.includes(i) ? '<i class="p"></i>' : "<i></i>";
  return `<span class="die" data-n="${n}">${cells}</span>`;
}

function counts(dice) {
  const map = new Map();
  for (const d of dice) map.set(d, (map.get(d) ?? 0) + 1);
  return [...map.values()].sort((a, b) => a - b);
}

function maxRun(dice) {
  const uniq = [...new Set(dice)].sort((a, b) => a - b);
  let best = 1;
  let run = 1;
  for (let i = 1; i < uniq.length; i++) {
    run = uniq[i] === uniq[i - 1] + 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

/** Returns [allowed, explanation] for entering `dice` into `box`. */
function judge({ dice, box }, text) {
  const freq = counts(dice);
  const top = freq[freq.length - 1];
  const run = maxRun(dice);

  if (box === "three") {
    if (top >= 4) return [true, text.threeMore];
    return top >= 3 ? [true, text.threeOk] : [false, text.threeNo];
  }
  if (box === "four") {
    return top >= 4 ? [true, text.fourOk] : [false, text.fourNo];
  }
  if (box === "full") {
    if (top === 5) return [false, text.fullKniffel];
    return freq.length === 2 && freq[0] === 2 && freq[1] === 3 ? [true, text.fullOk] : [false, text.fullNo];
  }
  if (box === "small") {
    if (run === 5) return [true, text.smallLarge];
    return run >= 4 ? [true, text.smallOk] : [false, text.smallNo];
  }
  if (box === "large") {
    return run === 5 ? [true, text.largeOk] : [false, text.largeNo];
  }
  return top === 5 ? [true, text.kniffelOk] : [false, text.kniffelNo];
}

const d6 = () => Math.floor(Math.random() * 6) + 1;

function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function twoDifferent() {
  const a = d6();
  let b = d6();
  while (b === a) b = d6();
  return [a, b];
}

function dealFor(box, valid) {
  const [a, b] = twoDifferent();
  const third = () => pick([1, 2, 3, 4, 5, 6].filter((n) => n !== a && n !== b));

  if (box === "three") {
    if (valid) return Math.random() < 0.35 ? [a, a, a, a, b] : [a, a, a, b, d6()];
    return [a, a, b, b, third()];
  }
  if (box === "four") {
    if (valid) return Math.random() < 0.25 ? [a, a, a, a, a] : [a, a, a, a, b];
    return [a, a, a, b, b];
  }
  if (box === "full") {
    if (valid) return [a, a, a, b, b];
    return Math.random() < 0.45 ? [a, a, a, a, a] : [a, a, b, b, third()];
  }
  if (box === "small") {
    if (valid) {
      if (Math.random() < 0.35) return pick([[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]]);
      const base = pick([[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]);
      return [...base, pick(base)];
    }
    return pick([[1, 2, 3, 5, 6], [1, 2, 4, 5, 6], [1, 2, 3, 3, 5], [2, 3, 4, 6, 6]]);
  }
  if (box === "large") {
    if (valid) return pick([[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]]);
    return pick([[1, 2, 3, 4, 4], [2, 3, 4, 5, 5], [3, 4, 5, 6, 6], [1, 2, 3, 5, 6]]);
  }
  // kniffel
  return valid ? [a, a, a, a, a] : [a, a, a, a, b];
}

function deal() {
  const box = pick(Object.keys(BOXES));
  const valid = Math.random() < 0.5;
  const dice = shuffle(dealFor(box, valid));
  $("quizDice").innerHTML = dice.map(dieHTML).join("");
  const badge = $("quizBox");
  badge.textContent = BOXES[box];
  badge.dataset.box = box;
  return { dice, box };
}

startQuiz({ deal, judge });
