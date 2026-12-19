// The game page of Jule: the sheets, the die, your rolls and the bots' turns.
// The rules live in engine.js. Bots have nothing to decide in Jule – they just roll.
// Settings, names, statistics and "game over" come from the core frame (components/BotGame.astro,
// assets/core/play.js); the frame's "level" is the way to play (classic, three, streak).

import * as E from "./engine.js";
import { startPlay, fill, textItem } from "../core/play.js";

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Bots: a short pause before they roll, the die tumbling, then a moment to read the result.
const BOT_THINK = REDUCED_MOTION ? 80 : 280;
const TUMBLE = REDUCED_MOTION ? 0 : 420;
const SHOW = REDUCED_MOTION ? 120 : 520;
const LOG_LENGTH = 4;

const HUMAN = 0;

let state = null;
let gameId = 0;
let busy = false; // the die is tumbling or a bot is on: no input
let log = [];

const play = startPlay({
  stats: [{ key: "wins", text: "statsWins" }],
  start: newGame,
  stop: stopGame,
});
const T = play.texts;

// ---------- Die ----------

/** Pips 1–9 in the 3 × 3 grid, row by row (as DiceFace.astro / lib/view.js diePips in the core). */
const PIPS = [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

function showDie(n) {
  const die = $("die");
  die.dataset.n = n;
  die.replaceChildren(
    ...Array.from({ length: 9 }, (_, i) => {
      const pip = document.createElement("i");
      if (PIPS[n].includes(i + 1)) pip.className = "p";
      return pip;
    }),
  );
}

/** The die tumbles through a few random faces and lands on n. */
async function tumble(n, id) {
  const die = $("die");
  die.classList.remove("hit", "miss");
  if (TUMBLE) {
    die.classList.add("rolling");
    const end = performance.now() + TUMBLE;
    while (performance.now() < end) {
      showDie(E.roll());
      await sleep(70);
      if (id !== gameId) return false;
    }
    die.classList.remove("rolling");
  }
  showDie(n);
  return id === gameId;
}

// ---------- Sheets ----------

const isYou = (index) => index === HUMAN;

/** One row of a sheet: arrow, then six numbers (written down / struck off / the next one needed). */
function rowItems(step, back) {
  const numbers = back ? [6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6];
  const { there, back: struck } = E.progress(step);
  return numbers.map((n, i) => {
    const li = document.createElement("li");
    li.textContent = n;
    const done = back ? i < struck : i < there;
    const next = !done && E.need(step) === n && E.isBack(step) === back && step < E.STEPS;
    li.className = done ? (back ? "struck" : "done") : next ? "next" : "";
    return li;
  });
}

function sheetItem(player, index) {
  const li = document.createElement("li");
  li.className = ["sheet", isYou(index) && "you", state.current === index && state.winner === null && "turn", state.winner === index && "won"]
    .filter(Boolean)
    .join(" ");
  const { there, back } = E.progress(player.step);
  li.setAttribute("aria-label", fill(T.sheetAlt, { name: player.name, there, back }));

  const head = document.createElement("p");
  head.className = "sheet-head";
  const name = document.createElement("span");
  name.className = "sheet-name";
  name.textContent = player.name;
  const need = document.createElement("span");
  need.className = "sheet-need";
  need.textContent = player.step === E.STEPS ? "✓" : fill(T.needs, { n: E.need(player.step) });
  head.append(name, need);

  const rows = [false, true].map((back) => {
    const row = document.createElement("div");
    row.className = "sheet-row" + (back ? " back" : "");
    const arrow = document.createElement("span");
    arrow.className = "sheet-dir";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = back ? "←" : "→";
    const nums = document.createElement("ol");
    nums.className = "sheet-nums";
    nums.setAttribute("aria-hidden", "true");
    nums.append(...rowItems(player.step, back));
    row.append(arrow, nums);
    return row;
  });
  li.append(head, ...rows);
  return li;
}

function renderSheets() {
  const sheets = $("sheets");
  sheets.dataset.n = state.players.length;
  sheets.replaceChildren(...state.players.map(sheetItem));
}

// ---------- Status and log ----------

function setStatus(text) {
  $("status").textContent = text;
}

function addLog(text) {
  log = [text, ...log].slice(0, LOG_LENGTH);
  $("log").replaceChildren(...log.map((entry) => textItem(entry)));
}

/** What to tell you when it's your turn. */
function yourTurnText() {
  const n = E.need(state.players[HUMAN].step);
  return fill(state.variant === "three" ? T.yourTurnThree : T.yourTurn, { n, max: E.triesPerTurn(state.variant) });
}

/** The line for one roll: hit or miss, turnaround, roll again. */
function rollText(event) {
  const name = state.players[event.player].name;
  const you = isYou(event.player);
  const values = { name, d: event.die, n: event.needed };
  let text = fill(event.hit ? (you ? T.youHit : T.hit) : you ? T.youMiss : T.miss, values);
  if (event.turnaround) text += " " + fill(you ? T.youTurnaround : T.turnaround, values);
  else if (event.again && event.hit) text += " " + (you ? T.youAgain : fill(T.rollsAgain, values));
  return text;
}

// ---------- Flow ----------

function setControls() {
  const yours = state && state.winner === null && state.current === HUMAN && !busy;
  $("btn-roll").disabled = !yours;
  $("die").disabled = !yours;
  $("table").classList.toggle("yours", yours);
}

function newGame({ level, names }) {
  gameId++;
  busy = false;
  log = [];
  state = E.newGame(names, level);
  $("log").replaceChildren();
  $("die").classList.remove("hit", "miss");
  showDie(0);
  renderSheets();
  const starter = state.players[state.current].name;
  addLog(isYou(state.current) ? T.youStart : fill(T.starts, { name: starter }));
  next();
}

function stopGame() {
  gameId++;
  busy = false;
  state = null;
}

/** Whose turn is it: you get the button, a bot rolls by itself. */
function next() {
  renderSheets();
  if (state.winner !== null) return finish();
  if (state.current === HUMAN) {
    setStatus(yourTurnText());
    setControls();
    $("btn-roll").focus({ preventScroll: true });
    return;
  }
  botTurn(gameId);
}

/** One roll of the current player, with the tumbling die and the result. */
async function rollOnce(id) {
  busy = true;
  setControls();
  const die = E.roll();
  if (!(await tumble(die, id))) return null;
  const event = E.apply(state, die);
  $("die").classList.add(event.hit ? "hit" : "miss");
  const text = rollText(event);
  setStatus(text);
  addLog(text);
  renderSheets();
  return event;
}

async function botTurn(id) {
  const name = state.players[state.current].name;
  $("die").classList.remove("hit", "miss");
  setStatus(fill(T.botTurn, { name, n: E.need(state.players[state.current].step) }));
  setControls();
  await sleep(BOT_THINK);
  if (id !== gameId) return;
  const event = await rollOnce(id);
  if (!event) return;
  await sleep(SHOW);
  if (id !== gameId) return;
  busy = false;
  next();
}

async function yourRoll() {
  if (!state || busy || state.winner !== null || state.current !== HUMAN) return;
  const id = gameId;
  const event = await rollOnce(id);
  if (!event) return;
  // Your result stays a moment before the bots go on (or the game ends).
  if (!event.again) await sleep(SHOW);
  if (id !== gameId) return;
  busy = false;
  if (event.again) {
    setControls();
    $("btn-roll").focus({ preventScroll: true });
    if (event.triesLeft) setStatus(rollText(event) + " " + fill(T.triesLeft, { n: event.triesLeft }));
    return;
  }
  next();
}

function finish() {
  setControls();
  const ranking = E.ranking(state);
  const winner = state.players[state.winner];
  const youWon = state.winner === HUMAN;
  play.over({
    text: youWon ? T.youWin : fill(T.win, { name: winner.name }),
    ranking: ranking.map((p) => ({
      name: p.name,
      you: isYou(p.index),
      note: p.index === state.winner ? fill(T.rollsNote, { n: p.rolls }) : fill(T.penaltyNote, { n: p.penalty }),
    })),
    result: { wins: youWon },
  });
}

$("btn-roll").addEventListener("click", yourRoll);
$("die").addEventListener("click", yourRoll);
