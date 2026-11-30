// The game page: settings, table, your moves and the bots' turns, results of a series.
// All game rules live in engine.js, the computer players in bots.js.

import * as E from "./engine.js";
import { chooseReserve, chooseAnnounce, chooseCard, knownSide } from "./bots.js";

const T = JSON.parse(document.getElementById("game-text").textContent);
const $ = (id) => document.getElementById(id);
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Bots wait a moment so you can follow their moves; a full trick stays on the table briefly.
const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BOT_DELAY = REDUCED_MOTION ? 40 : 750;
const TRICK_PAUSE = REDUCED_MOTION ? 60 : 1100;
const COLLECT = REDUCED_MOTION ? 0 : 350;

const HUMAN = 0;
const SEATS = ["bottom", "left", "top", "right"]; // clockwise: you, then the three bots
const SETTINGS_KEY = "doppelkopf-settings";
const STATS_KEY = "doppelkopf-stats";
// "Lukas/Jonas, …": a typical first name per bot and an alternative for when you have the same name.
const BOT_NAMES = T.botNames.split(/\s*,\s*/).map((pair) => pair.split("/").map((name) => name.trim()));
const sameName = (a, b) => a.localeCompare(b, document.documentElement.lang, { sensitivity: "base" }) === 0;

let series = null; // { games, level, played, scores, dealer }
let state = null;
let names = [];
let selected = null; // id of the card you lifted
let hint = "";
let log = [];
let said = [null, null, null, null]; // "gesund" / "Vorbehalt" bubbles during the Vorbehalt
let busy = false; // no input while bots play or a trick is shown
let showTrick = null; // the last complete trick, shown for a moment
let collecting = null; // seat the shown trick slides to
let gameId = 0;

// ---------- Texts ----------

const SOLO_NAME = { queens: T.soloQueens, jacks: T.soloJacks, "♣": T.soloClubs, "♠": T.soloSpades, "♥": T.soloHearts, "♦": T.soloDiamonds, none: T.soloNone };
const ANN_NAME = (side, level) => (level === 0 ? (side === "re" ? T.re : T.kontra) : T["ann" + level]);
const sideName = (side) => (side === "re" ? T.re : T.kontra);
const label = (card) => `${card.rank}${card.suit}`;

/** What everyone can see of the game type (a silent solo looks like a normal game). */
function contractText() {
  const c = state?.contract;
  if (!c) return "";
  if (c.type === "solo") return fill(T.cSolo, { name: names[c.player], solo: SOLO_NAME[c.solo] });
  if (c.type === "wedding") return fill(T.cWedding, { name: names[c.player] });
  if (c.type === "silent" && c.player === HUMAN) return T.cSilentYou;
  return T.cNormal;
}

// ---------- Rendering ----------

function listItem(text, className = "") {
  const li = document.createElement("li");
  li.textContent = text;
  if (className) li.className = className;
  return li;
}

function cardHTML(card, { tag = "div", classes = "", attrs = "" } = {}) {
  return (
    `<${tag} class="card tc${E.isRed(card) ? " r" : ""} ${classes}" ${attrs} aria-label="${label(card)}">` +
    `<span class="c">${card.rank}<span>${card.suit}</span></span><span class="pip">${card.suit}</span></${tag}>`
  );
}

/** Your hand: trumps from high to low, then the plain suits. */
function sortHand(hand) {
  const s = state.contract ? state : { contract: { solo: null } };
  const suitRank = (c) => (E.isTrump(s, c) ? -1 : E.SUITS.indexOf(c.suit));
  return [...hand].sort((a, b) => suitRank(a) - suitRank(b) || E.power(s, b) - E.power(s, a) || a.id.localeCompare(b.id));
}

/** Badges a player can see: their side (if known to you) and what they announced. */
function badges(p) {
  const out = [];
  const playing = state.phase !== "reserve";
  const side = playing ? knownSide(state, HUMAN, p) : null;
  const announced = state.announcements.filter((a) => a.player === p);
  if (announced.length) {
    const top = announced[announced.length - 1];
    out.push(`<span class="badge ${top.side}">${ANN_NAME(top.side, top.level)}</span>`);
  } else if (side) {
    out.push(`<span class="badge ${side}">${sideName(side)}</span>`);
  }
  if (state.contract?.type === "solo" && state.contract.player === p) out.push(`<span class="badge solo">${T.solo}</span>`);
  return out.join("");
}

function render() {
  if (!state) return;
  const reserveTurn = E.reserveTurn(state);
  const myTurn = !busy && state.phase === "play" && state.turn === HUMAN;
  const legal = new Set(myTurn ? E.legalCards(state, HUMAN).map((c) => c.id) : []);

  $("gameno").textContent = fill(T.gameNo, { n: series.played + 1, total: series.games });

  // The three bots
  $("opponents").innerHTML = [1, 2, 3]
    .map((p) => {
      const n = state.players[p].hand.length;
      const active = (state.phase === "play" && state.turn === p && !showTrick) || reserveTurn === p;
      const bubble = said[p] === null ? "" : `<span class="bubble">${said[p] ? T.reserve : T.healthy}</span>`;
      return (
        `<div class="opp${active ? " active" : ""}" data-player="${p}">` +
        `<div class="opphead"><span class="oppname">${escapeHTML(names[p])}</span><span class="score">${series.scores[p]}</span></div>` +
        `<div class="oppline"><span class="badges">${badges(p)}${bubble}</span>` +
        `<span class="oppfan" role="img" aria-label="${fill(T.handCount, { n })}" style="--n:${n}">${'<span class="fanback"></span>'.repeat(n)}</span></div>` +
        `</div>`
      );
    })
    .join("");

  // Middle: game type, the trick (or the Vorbehalt)
  $("contract").textContent = contractText();
  const plays = showTrick ?? state.trick;
  $("trick").innerHTML = plays
    .map((t) => cardHTML(t.card, { classes: `seat-${SEATS[t.player]}${collecting ? " to-" + collecting : ""}` }))
    .join("");
  $("trick").classList.toggle("done", Boolean(showTrick));
  const choosing = reserveTurn === HUMAN && !busy;
  $("reserve").hidden = !choosing;
  if (choosing) {
    const choices = E.reserveChoices(state, HUMAN);
    for (const button of $("reserve").querySelectorAll("[data-choice]")) button.hidden = !choices.includes(button.dataset.choice);
  }

  // You
  $("myname").textContent = names[HUMAN];
  $("mybadge").innerHTML = state.phase === "reserve" ? "" : badges(HUMAN);
  $("myscore").textContent = series.scores[HUMAN];
  $("me").classList.toggle("active", myTurn || choosing);
  const hand = sortHand(state.players[HUMAN].hand);
  $("my-hand").style.setProperty("--n", hand.length);
  $("my-hand").innerHTML = hand
    .map((card) => {
      const classes = [myTurn && legal.has(card.id) ? "playable" : "", myTurn && !legal.has(card.id) ? "dim" : "", selected === card.id ? "selected" : ""].join(" ");
      return cardHTML(card, { tag: "button", classes, attrs: `data-id="${card.id}"` });
    })
    .join("");

  // Buttons stay in place: hidden ones keep their space.
  const next = state.phase === "play" && !busy ? E.nextAnnouncement(state, HUMAN) : null;
  $("btn-announce").textContent = next ? ANN_NAME(next.side, next.level) + "!" : T.announce;
  $("btn-announce").disabled = !next;
  $("btn-announce").classList.toggle("off", state.phase === "reserve");
  $("btn-play").classList.toggle("off", state.phase === "reserve");
  $("btn-play").disabled = !(myTurn && selected);

  $("status").textContent = hint || statusText(myTurn, choosing);
  $("log").replaceChildren(...log.map((line) => listItem(line)));
}

function statusText(myTurn, choosing) {
  if (choosing) return E.reserveChoices(state, HUMAN).includes("wedding") ? T.reserveWedding : T.reserveHint;
  if (!myTurn) return "";
  if (!state.trick.length) return T.yourLead;
  const led = E.suitOf(state, state.trick[0].card);
  const follows = E.legalCards(state, HUMAN).some((c) => E.suitOf(state, c) === led);
  if (!follows) return T.yourTurnFree;
  return led === "T" ? T.yourTurnTrump : fill(T.yourTurnSuit, { suit: led });
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ---------- Events → messages ----------

function describe(event) {
  const you = event.player === HUMAN;
  const name = names[event.player];
  switch (event.type) {
    case "declare":
      return fill(event.reserve ? T.saysReserve : T.saysHealthy, { name });
    case "contract":
      return contractText();
    case "announce":
      return fill(T.announced, { name, what: ANN_NAME(event.side, event.level) });
    case "trick":
      return fill(you ? T.youTrick : T.tookTrick, { name, eyes: event.eyes });
    case "partner":
      return you ? T.youPartner : fill(T.partner, { name, bride: names[state.contract.player] });
    case "alone":
      return fill(T.alone, { name });
    default:
      return "";
  }
}

function logEvents(events) {
  for (const event of events) {
    const line = describe(event);
    if (line) log = [line, ...log].slice(0, 3);
  }
}

// ---------- The flow of a game ----------

/** Applies one move (yours or a bot's), shows it, and waits for a complete trick to be seen. */
async function apply(events, id) {
  logEvents(events);
  if (events.some((e) => e.type === "contract")) said = [null, null, null, null];
  const trick = events.find((e) => e.type === "trick");
  if (trick) {
    showTrick = state.tricks[state.tricks.length - 1].plays;
    busy = true;
    render();
    await sleep(TRICK_PAUSE);
    if (id !== gameId) return false;
    if (COLLECT) {
      collecting = SEATS[trick.player];
      render();
      await sleep(COLLECT);
      if (id !== gameId) return false;
    }
    showTrick = null;
    collecting = null;
  }
  return true;
}

/** Lets the bots speak and play until it's your turn or the game is over. */
async function runBots() {
  if (busy) return;
  busy = true;
  const id = gameId;
  const level = series.level;
  while (state.phase !== "over") {
    if (state.phase === "reserve") {
      const p = E.reserveTurn(state);
      if (p === HUMAN) break;
      render();
      await sleep(BOT_DELAY / 2);
      if (id !== gameId) return;
      const choice = chooseReserve(state, p, level);
      said[p] = choice !== "healthy";
      if (!(await apply(E.declare(state, p, choice), id))) return;
      continue;
    }
    const p = state.turn;
    if (p === HUMAN) break;
    render();
    await sleep(BOT_DELAY);
    if (id !== gameId) return;
    const events = [];
    if (chooseAnnounce(state, p, level)) events.push(...E.announce(state, p));
    events.push(...E.playCard(state, p, chooseCard(state, p, level)));
    if (!(await apply(events, id))) return;
  }
  busy = false;
  render();
  if (state.phase === "over") showResult();
}

async function you(events) {
  selected = null;
  hint = "";
  const id = gameId;
  busy = true;
  const ok = await apply(events, id);
  busy = false;
  if (!ok) return;
  render();
  if (state.phase === "over") showResult();
  else runBots();
}

// ---------- Your moves ----------

$("my-hand").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button || !state || busy || state.phase !== "play" || state.turn !== HUMAN) return;
  const id = button.dataset.id;
  const legal = E.legalCards(state, HUMAN);
  if (!legal.some((c) => c.id === id)) {
    const led = E.suitOf(state, state.trick[0].card);
    hint = led === "T" ? T.mustTrump : fill(T.mustSuit, { suit: led });
    selected = null;
    render();
    return;
  }
  // Tapping a lifted card again plays it.
  if (selected === id) return you(E.playCard(state, HUMAN, id));
  selected = id;
  hint = "";
  render();
});

$("btn-play").addEventListener("click", () => {
  if (selected && !busy) you(E.playCard(state, HUMAN, selected));
});

$("btn-announce").addEventListener("click", () => {
  if (busy || !E.nextAnnouncement(state, HUMAN)) return;
  logEvents(E.announce(state, HUMAN));
  render();
});

$("reserve").addEventListener("click", (event) => {
  const button = event.target.closest("[data-choice]");
  if (!button || busy || E.reserveTurn(state) !== HUMAN) return;
  you(E.declare(state, HUMAN, button.dataset.choice));
});

// ---------- Result of a game ----------

const LINE_NAME = (line) => {
  if (line.what.startsWith("ann") && line.side) return fill(T.lineAnn, { side: sideName(line.side), what: T[line.what] });
  return T["line_" + line.what];
};

function showResult() {
  const r = state.result;
  r.points.forEach((pts, p) => (series.scores[p] += pts));
  series.played++;
  recordGame(r);
  const mySide = E.sideOf(state, HUMAN);
  const partners = [0, 1, 2, 3].filter((p) => p !== HUMAN && E.sideOf(state, p) === mySide).map((p) => names[p]);

  $("result-h").textContent = r.winner ? fill(T.sideWins, { side: sideName(r.winner) }) : T.nobodyWins;
  const who = r.solo && mySide === "re" ? T.youSolo : partners.length === 1 ? fill(T.youWith, { side: sideName(mySide), name: partners[0] }) : fill(T.youAgainst, { side: sideName(mySide) });
  $("result-text").textContent = who + " " + (r.winner === mySide ? T.youWon : r.winner ? T.youLost : "");
  $("result-eyes").textContent = fill(T.eyesLine, { re: r.eyes.re, kontra: r.eyes.kontra });

  // Everything from the point of view of the winners (Re when nobody won).
  const view = r.winner ?? "re";
  const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
  const rows = r.lines.map((line) => [LINE_NAME(line), signed(line.points)]);
  for (const side of ["re", "kontra"]) {
    for (const x of r.extra[side]) rows.push([fill(T.lineExtra, { what: T["x_" + x.what], name: names[x.player] }), signed(side === view ? 1 : -1)]);
  }
  rows.push([fill(T.lineValue, { side: sideName(view) }), signed(view === "re" ? r.value : -r.value)]);
  if (r.solo) rows.push([T.lineSolo, "×3"]);
  $("result-lines").replaceChildren(
    ...rows.map(([what, pts], i) => {
      const tr = document.createElement("tr");
      if (what === fill(T.lineValue, { side: sideName(view) })) tr.className = "total";
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = what;
      const td = document.createElement("td");
      td.textContent = pts;
      tr.append(th, td);
      return tr;
    }),
  );
  $("result-scores").replaceChildren(
    ...[0, 1, 2, 3].map((p) => {
      const tr = document.createElement("tr");
      if (p === HUMAN) tr.className = "you";
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = `${names[p]} (${sideName(E.sideOf(state, p))})`;
      const a = document.createElement("td");
      a.textContent = (r.points[p] > 0 ? "+" : "") + r.points[p];
      const b = document.createElement("td");
      b.textContent = series.scores[p];
      tr.append(th, a, b);
      return tr;
    }),
  );
  $("btn-next").textContent = series.played < series.games ? fill(T.nextGame, { n: series.played + 1, total: series.games }) : T.finalScore;
  $("result").hidden = false;
  $("result").querySelector(".overbox").scrollTop = 0;
  render();
  $("btn-next").focus({ preventScroll: true });
}

$("btn-next").addEventListener("click", () => {
  $("result").hidden = true;
  if (series.played < series.games) deal();
  else showOver();
});

// ---------- Series ----------

function deal() {
  gameId++;
  busy = false;
  showTrick = null;
  collecting = null;
  series.dealer = (series.dealer + 1) % 4;
  state = E.createGame({ dealer: series.dealer });
  selected = null;
  hint = "";
  log = [fill(T.dealt, { name: names[series.dealer] })];
  said = [null, null, null, null];
  render();
  runBots();
}

function newSeries({ games, level, player = "" }) {
  const me = player.trim() || T.you;
  const shuffled = [...BOT_NAMES].sort(() => Math.random() - 0.5);
  names = [me, ...shuffled.slice(0, 3).map(([name, alternative]) => (sameName(name, me) ? alternative : name))];
  // The dealer moves one seat each game; in the first game you announce and lead first.
  series = { games, level, played: 0, scores: [0, 0, 0, 0], dealer: 2 };
  $("setup").hidden = true;
  $("over").hidden = true;
  $("result").hidden = true;
  $("table").hidden = false;
  document.documentElement.classList.add("playing"); // the table takes the whole screen
  window.scrollTo(0, 0);
  deal();
}

function showOver() {
  const order = [0, 1, 2, 3].sort((a, b) => series.scores[b] - series.scores[a] || a - b);
  const best = series.scores[order[0]];
  const place = 1 + order.filter((p) => series.scores[p] > series.scores[HUMAN]).length;
  recordSeries(series.scores[HUMAN] === best);
  renderStats();
  $("over-text").textContent = place === 1 ? T.seriesWon : fill(T.seriesPlace, { place });
  $("ranking").replaceChildren(...order.map((p) => listItem(`${names[p]}: ${series.scores[p]}`, p === HUMAN ? "you" : "")));
  $("over").hidden = false;
  $("over").querySelector(".overbox").scrollTop = 0;
  $("btn-again").focus({ preventScroll: true });
}

// ---------- Statistics (only in this browser) ----------

const LEVELS = ["easy", "normal"];
const emptyStats = () => Object.fromEntries(LEVELS.map((level) => [level, { series: 0, seriesWon: 0, games: 0, gamesWon: 0 }]));

function loadStats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATS_KEY));
    const stats = emptyStats();
    for (const level of LEVELS) Object.assign(stats[level], saved?.[level]);
    return stats;
  } catch {
    return emptyStats();
  }
}

function saveStats(stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
}

function recordGame(r) {
  const stats = loadStats();
  const row = stats[series.level];
  row.games++;
  if (r.winner && r.winner === E.sideOf(state, HUMAN)) row.gamesWon++;
  saveStats(stats);
}

function recordSeries(won) {
  const stats = loadStats();
  stats[series.level].series++;
  if (won) stats[series.level].seriesWon++;
  saveStats(stats);
}

function renderStats() {
  const stats = loadStats();
  const total = { series: 0, seriesWon: 0, games: 0, gamesWon: 0 };
  for (const level of LEVELS) for (const k in total) total[k] += stats[level][k];
  const row = (name, r, cls = "") => `<tr class="${cls}"><th scope="row">${name}</th><td>${r.series}</td><td>${r.seriesWon}</td><td>${r.games}</td><td>${r.gamesWon}</td></tr>`;
  const html = total.games
    ? `<h3>${T.statsH}</h3><table class="stats"><thead><tr><th></th><th scope="col">${T.statsSeries}</th><th scope="col">${T.statsSeriesWon}</th><th scope="col">${T.statsGames}</th><th scope="col">${T.statsGamesWon}</th></tr></thead><tbody>` +
      row(T.easy, stats.easy) +
      row(T.normal, stats.normal) +
      row(T.statsTotal, total, "total") +
      `</tbody></table><p class="statsnote">${T.statsNote} <button type="button" class="linkbtn" data-reset-stats>${T.statsReset}</button></p>`
    : "";
  for (const box of document.querySelectorAll("[data-stats]")) box.innerHTML = html;
}

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-reset-stats]")) return;
  if (!confirm(T.statsConfirm)) return;
  try {
    localStorage.removeItem(STATS_KEY);
  } catch {}
  renderStats();
});

// ---------- Settings ----------

function readSettings() {
  const form = $("setup-form");
  return { games: Number(form.games.value), level: form.level.value, player: form.player.value.trim() };
}

$("setup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const settings = readSettings();
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
  newSeries(settings);
});

$("btn-again").addEventListener("click", () => newSeries(readSettings()));

$("btn-settings").addEventListener("click", () => {
  gameId++;
  state = null;
  $("over").hidden = true;
  $("table").hidden = true;
  $("setup").hidden = false;
  document.documentElement.classList.remove("playing");
  renderStats();
});

// Restore the last settings.
try {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
  if (saved) {
    const form = $("setup-form");
    if ([4, 8, 12].includes(saved.games)) form.games.value = String(saved.games);
    if (LEVELS.includes(saved.level)) form.level.value = saved.level;
    form.player.value = saved.player ?? "";
  }
} catch {}

renderStats();
