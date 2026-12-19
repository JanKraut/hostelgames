// Frame of the game against bots (published as /assets/core/play.js, page body: components/BotGame.astro).
// The game brings the rules, the bots and the table (its own assets/game/ui.js); the core does the rest:
// settings (name, bots, level; remembered on this device), bot names, switching between the
// settings, the table and "game over", the ranking and the statistics (only on this device).
//
// Contract (in the game's ui.js):
//   import { startPlay } from "../core/play.js";
//   const play = startPlay({
//     stats: [{ key: "wins", text: "statsWins" }, …],    // columns after "games": key + its text in `game`
//     start({ bots, level, player, names }) { … },       // new game: names[0] = you, then the bots
//     stop() { … },                                      // back to the settings: stop running bots
//   });
//   play.over({ text, ranking: [{ name, you, note }], result: { wins: 1 } });  // game over
//   play.texts   all texts of `game` (game's own, standard texts underneath)
// Storage: localStorage "game-settings" ({ bots, level, player }) and "game-stats"
// ({ <level>: { games, <key>… } }), both per site.

const $ = (id) => document.getElementById(id);
const SETTINGS_KEY = "game-settings";
const STATS_KEY = "game-stats";

/** "{name} is out" + { name: "Anna" } → "Anna is out". */
export const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

/** A list item with plain text: names you type in are never read as HTML. */
export function textItem(text, className = "") {
  const li = document.createElement("li");
  li.textContent = text;
  if (className) li.className = className;
  return li;
}

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export function startPlay({ stats: columns = [], start, stop = () => {} }) {
  const T = JSON.parse($("game-text").textContent);
  const LEVELS = JSON.parse($("play-levels").textContent);
  const keys = ["games", ...columns.map((column) => column.key)];
  const form = $("setup-form");

  // "Lukas/Jonas, Anna/Marie, …": a typical first name of the page language per bot and an
  // alternative for when you have the same name.
  const botNames = (T.botNames || "").split(/\s*,\s*/).filter(Boolean).map((pair) => pair.split("/").map((name) => name.trim()));
  const sameName = (a, b) => a.localeCompare(b, document.documentElement.lang, { sensitivity: "base" }) === 0;

  function names(bots, player) {
    const me = player || T.you;
    const shuffled = [...botNames].sort(() => Math.random() - 0.5);
    return [me, ...shuffled.slice(0, bots).map(([name, alternative = name]) => (sameName(name, me) ? alternative : name))];
  }

  // ---------- Statistics (only in this browser) ----------
  const emptyRow = () => Object.fromEntries(keys.map((key) => [key, 0]));

  function loadStats() {
    const saved = read(STATS_KEY);
    return Object.fromEntries(LEVELS.map((level) => [level, Object.assign(emptyRow(), saved?.[level])]));
  }

  function renderStats() {
    const stats = loadStats();
    const total = emptyRow();
    for (const level of LEVELS) for (const key of keys) total[key] += stats[level][key];
    const row = (name, values, cls = "") => `<tr class="${cls}"><th scope="row">${name}</th>${keys.map((key) => `<td>${values[key]}</td>`).join("")}</tr>`;
    const head = [T.statsGames, ...columns.map((column) => T[column.text] ?? column.key)].map((label) => `<th scope="col">${label}</th>`).join("");
    const html = total.games
      ? `<h3>${T.statsH}</h3><table class="stats"><thead><tr><th></th>${head}</tr></thead><tbody>` +
        LEVELS.map((level) => row(T[level] ?? level, stats[level])).join("") +
        (LEVELS.length > 1 ? row(T.statsTotal, total, "total") : "") +
        `</tbody></table><p class="statsnote">${T.statsNote} <button type="button" class="linkbtn" data-reset-stats>${T.statsReset}</button></p>`
      : "";
    for (const box of document.querySelectorAll("[data-stats]")) box.innerHTML = html;
  }

  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-reset-stats]")) return;
    if (!confirm(T.statsConfirm)) return;
    write(STATS_KEY, null);
    renderStats();
  });

  // ---------- Views ----------
  let current = null; // settings of the running game, null on the settings screen
  let recorded = false;

  function readSettings() {
    return { bots: Number(form.bots.value), level: form.level.value, player: form.player.value.trim() };
  }

  function newGame(settings) {
    current = settings;
    recorded = false;
    $("setup").hidden = true;
    $("over").hidden = true;
    $("table").hidden = false;
    document.documentElement.classList.add("playing"); // the table takes the whole screen
    window.scrollTo(0, 0);
    start({ ...settings, names: names(settings.bots, settings.player) });
  }

  function showSettings() {
    current = null;
    stop();
    $("over").hidden = true;
    $("table").hidden = true;
    $("setup").hidden = false;
    document.documentElement.classList.remove("playing");
    renderStats();
  }

  /** Game over: text, ranking [{ name, you, note }] and what counts for the statistics (once per game). */
  function over({ text, ranking = [], result = {} }) {
    if (current && !recorded) {
      recorded = true;
      const stats = loadStats();
      const row = stats[current.level];
      if (row) {
        row.games++;
        for (const key of keys.slice(1)) row[key] += result[key] ? 1 : 0;
        write(STATS_KEY, stats);
      }
    }
    renderStats();
    $("over-text").textContent = text;
    $("ranking").replaceChildren(...ranking.map(({ name, you, note }) => textItem(note ? `${name} – ${note}` : name, you ? "you" : "")));
    $("over").hidden = false;
    $("over").querySelector(".overbox").scrollTop = 0;
    $("btn-again").focus({ preventScroll: true });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const settings = readSettings();
    write(SETTINGS_KEY, settings);
    newGame(settings);
  });
  $("btn-again").addEventListener("click", () => newGame(readSettings()));
  $("btn-settings").addEventListener("click", showSettings);

  // Restore the last settings (only values the form offers).
  const saved = read(SETTINGS_KEY);
  if (saved) {
    if (form.querySelector(`input[name="bots"][value="${saved.bots}"]`)) form.bots.value = String(saved.bots);
    if (LEVELS.includes(saved.level)) form.level.value = saved.level;
    form.player.value = saved.player ?? "";
  }
  renderStats();

  return { texts: T, over, fill };
}
