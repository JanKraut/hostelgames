// Online dice tool (HubFigures.astro diceOnlineTool, styles .dice-* in dice-online.css).
//
// Features (Stufe 1 + 2 + history from Stufe 3):
//   - 1–6 W6 dice rolled via crypto.getRandomValues (./core/dice.js), with reduced-motion support
//   - Roll via main button or tapping the dice / tray, optional sum display, aria-live announcements
//   - Screen Wake Lock + localStorage persistence of settings, last throw and last 10 rolls (./core/browser.js)
//   - Hold dice (tap die to lock/unlock), roll limit counter ("Roll 2 of 3") + Next player reset
//   - Cup mode (hidden throw under a cup; hold "Hold to peek" to peek privately, or "Show all" to reveal)
//   - Game presets from game.json + ?game=<slug> deep link (preserving an active roll across reloads)
//   - History of the last 10 rolls (secret cup throws stay out of history until publicly revealed)

import { createWakeLock, readJson, writeJson } from "./core/browser.js";
import { animateDice, makeDie, reducedMotion, rollDie, setDie } from "./core/dice.js";

const STORE_KEY = "hostelgames:dice-online";
const STORE_VERSION = 1;
const MIN_DICE = 1;
const MAX_DICE = 6;
const MAX_ROLLS = 10; // same limit as "dice.rolls" in packages/core/lib/games.js
const MAX_HISTORY = 10;

const fill = (text, values) => String(text ?? "").replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
const sumOf = (values) => values.reduce((acc, n) => acc + n, 0);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function defaultState() {
  return {
    version: STORE_VERSION,
    count: 1,
    hold: false,
    maxRolls: 0,
    hidden: false,
    showSum: true,
    preset: null,
    rolled: false,
    values: [0],
    held: [false],
    rollsUsed: 0,
    covered: false,
    loggedCurrent: false,
    history: [],
  };
}

/** Validates and normalizes saved state from localStorage so corrupted data can never break the tool. */
function sanitizeState(raw, knownGames) {
  if (!raw || typeof raw !== "object" || raw.version !== STORE_VERSION) return null;
  const count = Number.isInteger(raw.count) ? clamp(raw.count, MIN_DICE, MAX_DICE) : 1;
  const hidden = Boolean(raw.hidden);
  const hold = hidden ? false : Boolean(raw.hold);
  const maxRolls = Number.isInteger(raw.maxRolls) ? clamp(raw.maxRolls, 0, MAX_ROLLS) : 0;
  const showSum = typeof raw.showSum === "boolean" ? raw.showSum : true;
  const preset = typeof raw.preset === "string" && raw.preset in knownGames ? raw.preset : null;

  const validValues =
    Array.isArray(raw.values) &&
    raw.values.length === count &&
    raw.values.every((n) => Number.isInteger(n) && n >= 1 && n <= 6);
  const rolled = Boolean(raw.rolled) && validValues;
  const values = rolled ? [...raw.values] : Array(count).fill(0);
  const held =
    rolled && hold && Array.isArray(raw.held) && raw.held.length === count
      ? raw.held.map(Boolean)
      : Array(count).fill(false);
  const rollsUsed = rolled && Number.isInteger(raw.rollsUsed) && raw.rollsUsed >= 1
    ? (maxRolls > 0 ? Math.min(raw.rollsUsed, maxRolls) : raw.rollsUsed)
    : 0;
  const covered = rolled && hidden ? Boolean(raw.covered) : false;
  const loggedCurrent = rolled ? Boolean(raw.loggedCurrent) : false;

  const history = Array.isArray(raw.history)
    ? raw.history
        .filter((entry) => entry && Array.isArray(entry.values) && entry.values.length >= MIN_DICE && entry.values.length <= MAX_DICE && entry.values.every((n) => Number.isInteger(n) && n >= 1 && n <= 6))
        .slice(0, MAX_HISTORY)
        .map((entry) => ({ values: [...entry.values], sum: sumOf(entry.values) }))
    : [];

  return {
    version: STORE_VERSION,
    count,
    hold,
    maxRolls,
    hidden,
    showSum,
    preset,
    rolled,
    values,
    held,
    rollsUsed,
    covered,
    loggedCurrent,
    history,
  };
}

function init(root) {
  const configEl = root.querySelector("#dice-config");
  if (!configEl) return;
  const { games = {}, t = {} } = JSON.parse(configEl.textContent);

  const counterEl = root.querySelector('[data-role="counter"]');
  const hintEl = root.querySelector('[data-role="hint"]');
  const trayEl = root.querySelector('[data-role="tray"]');
  const slotsEl = root.querySelector('[data-role="slots"]');
  const cupEl = root.querySelector('[data-role="cup"]');
  const cupLabelEl = root.querySelector('[data-role="cup-label"]');
  const sumEl = root.querySelector('[data-role="sum"]');
  const liveEl = root.querySelector('[data-role="live"]');

  const rollBtn = root.querySelector('[data-action="roll"]');
  const peekBtn = root.querySelector('[data-action="peek"]');
  const revealBtn = root.querySelector('[data-action="reveal"]');
  const nextBtn = root.querySelector('[data-action="next"]');

  const countDecBtn = root.querySelector('[data-action="count-dec"]');
  const countIncBtn = root.querySelector('[data-action="count-inc"]');
  const countValEl = root.querySelector('[data-role="count-val"]');
  const rollsDecBtn = root.querySelector('[data-action="rolls-dec"]');
  const rollsIncBtn = root.querySelector('[data-action="rolls-inc"]');
  const rollsValEl = root.querySelector('[data-role="rolls-val"]');

  const toggleHoldBtn = root.querySelector('[data-toggle="hold"]');
  const toggleHiddenBtn = root.querySelector('[data-toggle="hidden"]');
  const toggleSumBtn = root.querySelector('[data-toggle="showSum"]');
  const presetBtns = [...root.querySelectorAll("[data-preset]")];

  const historyListEl = root.querySelector('[data-role="history"]');
  const historyEmptyEl = root.querySelector('[data-role="history-empty"]');
  const clearHistoryBtn = root.querySelector('[data-action="clear-history"]');

  const wakeLock = createWakeLock();
  let rolling = false;
  let peeking = false;
  let liveTick = 0;

  // ---------- Load initial state (+ ?game=<slug> deep link) ----------
  const saved = sanitizeState(readJson(STORE_KEY), games);
  const urlGame = new URLSearchParams(location.search).get("game");
  let state;

  if (urlGame && urlGame in games) {
    if (saved && saved.preset === urlGame) {
      state = saved;
    } else {
      state = defaultState();
      if (saved) {
        state.showSum = saved.showSum;
        state.history = saved.history;
      }
      applyPresetToState(state, urlGame, games[urlGame]);
    }
  } else {
    state = saved ?? defaultState();
  }

  function applyPresetToState(target, slug, preset) {
    target.count = clamp(preset.count, MIN_DICE, MAX_DICE);
    target.hidden = Boolean(preset.hidden);
    target.hold = target.hidden ? false : Boolean(preset.hold);
    target.maxRolls = preset.rolls ?? 0;
    target.showSum = preset.sum !== false;
    target.preset = slug;
    resetTurnOn(target);
  }

  function resetTurnOn(target) {
    target.rolled = false;
    target.values = Array(target.count).fill(0);
    target.held = Array(target.count).fill(false);
    target.rollsUsed = 0;
    target.covered = false;
    target.loggedCurrent = false;
  }

  function save() {
    writeJson(STORE_KEY, state);
  }

  function syncUrl() {
    try {
      const url = new URL(location.href);
      if (state.preset) url.searchParams.set("game", state.preset);
      else url.searchParams.delete("game");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch {
      /* ignore if replaceState is restricted */
    }
  }

  function matchesPreset(slug) {
    const p = games[slug];
    if (!p) return false;
    const pHidden = Boolean(p.hidden);
    const pHold = pHidden ? false : Boolean(p.hold);
    return state.count === p.count && state.hidden === pHidden && state.hold === pHold && state.maxRolls === (p.rolls ?? 0);
  }

  function syncPreset() {
    if (state.preset && matchesPreset(state.preset)) return;
    // If manual settings match a visible game preset, keep it clear unless the user chose the preset,
    // or clear stale preset so a reload never resets customized settings.
    state.preset = null;
    syncUrl();
  }

  function announce(message) {
    if (!message) return;
    // Flip a zero-width suffix when the exact same throw happens twice in a row so screen readers still announce it.
    liveTick ^= 1;
    liveEl.textContent = liveTick ? message : `${message}\u200b`;
  }

  function formatRollAnnouncement(values) {
    const list = values.join(", ");
    return state.showSum && values.length > 1
      ? fill(t.announceSum, { values: list, sum: sumOf(values) })
      : fill(t.announce, { values: list });
  }

  /** Puts the current throw into the history once. */
  function logCurrent() {
    if (state.loggedCurrent) return;
    pushHistory(state.values);
    state.loggedCurrent = true;
  }

  function pushHistory(values) {
    state.history.unshift({ values: [...values], sum: sumOf(values) });
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
  }

  // ---------- Rendering ----------

  const diceVisible = () => !(state.hidden && state.rolled && state.covered && !peeking);
  const turnsExhausted = () => state.maxRolls > 0 && state.rollsUsed >= state.maxRolls;
  const allDiceHeld = () => state.hold && state.rolled && !state.hidden && state.held.every(Boolean);

  function renderSlots() {
    const visible = diceVisible();
    const canHold = state.hold && state.rolled && !state.hidden;

    // Rebuild slots whenever count changes; otherwise update in place so animations and focus stay smooth.
    if (slotsEl.children.length !== state.count) {
      slotsEl.replaceChildren(
        ...Array.from({ length: state.count }, (_, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dice-slot";
          btn.dataset.index = String(i);
          const die = makeDie(0);
          const tag = document.createElement("span");
          tag.className = "dice-tag";
          tag.textContent = t.heldBadge;
          tag.hidden = true;
          btn.append(die, tag);
          return btn;
        }),
      );
    }

    slotsEl.hidden = !visible;
    trayEl.classList.toggle("is-covered", !visible);
    trayEl.classList.toggle("is-peeking", peeking);
    trayEl.classList.toggle("is-tappable", visible && !canHold && !state.hidden && !turnsExhausted());

    [...slotsEl.children].forEach((btn, i) => {
      const value = state.values[i] ?? 0;
      const held = canHold && Boolean(state.held[i]);
      const die = btn.querySelector(".die");
      const tag = btn.querySelector(".dice-tag");

      if (!rolling || held || !state.rolled) setDie(die, value);
      die.classList.toggle("held", held);
      btn.classList.toggle("is-held", held);
      tag.hidden = !held;

      if (canHold) {
        btn.setAttribute("aria-pressed", String(held));
        btn.setAttribute("aria-label", fill(held ? t.dieAriaHeld : t.dieAriaHold, { i: i + 1, n: value }));
      } else {
        btn.removeAttribute("aria-pressed");
        btn.setAttribute("aria-label", value ? fill(t.dieAria, { i: i + 1, n: value }) : fill(t.dieAriaOpen, { i: i + 1 }));
      }
      btn.disabled = rolling || (!canHold && (state.hidden || turnsExhausted()));
    });

    cupEl.hidden = visible;
    cupLabelEl.textContent = t.cupCovered;
  }

  function renderStatus() {
    // Counter pill (roll limit)
    if (state.maxRolls > 0) {
      counterEl.hidden = false;
      if (!state.rolled) counterEl.textContent = fill(t.rollsReady, { max: state.maxRolls });
      else if (turnsExhausted()) counterEl.textContent = fill(t.rollsDone, { max: state.maxRolls });
      else counterEl.textContent = fill(t.rollOf, { n: state.rollsUsed, max: state.maxRolls });
      counterEl.classList.toggle("is-done", turnsExhausted());
    } else {
      counterEl.hidden = true;
      counterEl.classList.remove("is-done");
    }

    // Helper hint line
    let hint = "";
    if (state.hidden) {
      if (!state.rolled) hint = t.cupReady;
      else if (peeking) hint = t.cupPeeking;
      else if (state.covered) hint = t.cupPass;
      else hint = t.cupRevealed;
    } else if (!state.rolled) {
      hint = t.tapToRoll;
    } else if (state.hold) {
      const heldN = state.held.filter(Boolean).length;
      if (allDiceHeld()) hint = t.allHeld;
      else if (heldN > 0) hint = fill(t.heldCount, { n: heldN });
      else hint = t.tapToHold;
    }
    hintEl.textContent = hint;
    hintEl.hidden = !hint;
  }

  function renderActionsAndSum() {
    const exhausted = turnsExhausted();
    const allHeld = allDiceHeld();

    rollBtn.textContent = state.hidden ? t.rollCupBtn : t.rollBtn;
    rollBtn.disabled = rolling || exhausted || allHeld;
    const cupHasThrow = state.hidden && state.rolled;
    // Cup mode with a covered throw: "Peek" is the main button, rolling again the second one.
    rollBtn.classList.toggle("wgf-btn-2", ((exhausted || allHeld) && !state.hidden) || (cupHasThrow && state.covered));

    peekBtn.hidden = !(cupHasThrow && state.covered);
    peekBtn.disabled = rolling;
    peekBtn.classList.toggle("is-active", peeking);

    revealBtn.hidden = !cupHasThrow;
    revealBtn.disabled = rolling;
    revealBtn.textContent = state.covered ? t.revealBtn : t.coverBtn;

    const showNext = (state.maxRolls > 0 && state.rollsUsed > 0) || (state.hold && state.rolled && state.held.some(Boolean)) || cupHasThrow;
    nextBtn.hidden = !showNext;
    nextBtn.disabled = rolling;
    nextBtn.classList.toggle("wgf-btn-2", !(exhausted || allHeld));

    const showSumNow = state.showSum && state.rolled && diceVisible();
    sumEl.hidden = !showSumNow;
    if (showSumNow) {
      sumEl.replaceChildren(`${t.sumLabel}: `, Object.assign(document.createElement("strong"), { textContent: String(sumOf(state.values)) }));
    }
  }

  function renderSettings() {
    countValEl.textContent = String(state.count);
    countDecBtn.disabled = rolling || state.count <= MIN_DICE;
    countIncBtn.disabled = rolling || state.count >= MAX_DICE;

    if (state.maxRolls === 0) {
      rollsValEl.textContent = "∞";
      rollsValEl.setAttribute("aria-label", t.rollsUnlimited);
    } else {
      rollsValEl.textContent = String(state.maxRolls);
      rollsValEl.removeAttribute("aria-label");
    }
    rollsDecBtn.disabled = rolling || state.maxRolls <= 0;
    rollsIncBtn.disabled = rolling || state.maxRolls >= MAX_ROLLS;

    toggleHoldBtn.setAttribute("aria-pressed", String(state.hold));
    toggleHiddenBtn.setAttribute("aria-pressed", String(state.hidden));
    toggleSumBtn.setAttribute("aria-pressed", String(state.showSum));

    for (const btn of presetBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.preset === state.preset));
    }
  }

  function renderHistory() {
    const empty = state.history.length === 0;
    historyEmptyEl.hidden = !empty;
    historyListEl.hidden = empty;
    clearHistoryBtn.hidden = empty;
    if (empty) {
      historyListEl.replaceChildren();
      return;
    }
    historyListEl.replaceChildren(
      ...state.history.map((entry) => {
        const li = document.createElement("li");
        const row = document.createElement("span");
        row.className = "dice-hist-dice";
        for (const n of entry.values) row.append(makeDie(n, { size: "xs" }));
        li.append(row);
        if (state.showSum) {
          const sum = document.createElement("span");
          sum.className = "dice-hist-sum";
          sum.textContent = String(entry.sum);
          sum.setAttribute("aria-label", fill(t.historySum, { sum: entry.sum }));
          li.append(sum);
        }
        return li;
      }),
    );
  }

  function render() {
    renderSlots();
    renderStatus();
    renderActionsAndSum();
    renderSettings();
    renderHistory();
  }

  // ---------- Actions ----------

  async function roll() {
    if (rolling || turnsExhausted() || allDiceHeld()) return;
    wakeLock.acquire();

    const keepHeld = state.hold && state.rolled && !state.hidden;
    const indices = [];
    for (let i = 0; i < state.count; i++) {
      if (!keepHeld || !state.held[i]) indices.push(i);
    }
    if (!indices.length) return;

    const rolledValues = indices.map(() => rollDie(6));
    rolling = true;
    peeking = false;

    if (state.hidden) {
      state.covered = true;
      state.loggedCurrent = false;
      state.held = Array(state.count).fill(false);
      state.values = rolledValues;
      state.rolled = true;
      render();
      if (!reducedMotion()) {
        cupEl.classList.add("is-shaking");
        await wait(380);
        cupEl.classList.remove("is-shaking");
      }
      state.rollsUsed += 1;
      rolling = false;
      save();
      render();
      announce(t.announceCovered);
      return;
    }

    render();
    const slotButtons = [...slotsEl.children];
    const rollingSlots = indices.map((i) => slotButtons[i]);
    const rollingDice = rollingSlots.map((btn) => btn.querySelector(".die"));

    await animateDice(rollingDice, rolledValues, {
      steps: 7,
      baseMs: 45,
      stepMs: 12,
      onStart: () => rollingSlots.forEach((btn) => btn.classList.add("is-rolling")),
      onDone: () => rollingSlots.forEach((btn) => btn.classList.remove("is-rolling")),
    });

    const nextValues = keepHeld ? [...state.values] : Array(state.count).fill(0);
    indices.forEach((idx, k) => (nextValues[idx] = rolledValues[k]));
    state.values = nextValues;
    state.rolled = true;
    state.rollsUsed += 1;
    rolling = false;
    // Hold mode: only the final throw of a turn goes to the history (last allowed throw or "Next player").
    state.loggedCurrent = false;
    if (!state.hold || turnsExhausted()) logCurrent();
    save();
    render();
    announce(formatRollAnnouncement(state.values));
  }

  function nextPlayer() {
    if (rolling) return;
    peeking = false;
    if (state.rolled && !state.hidden) logCurrent();
    resetTurnOn(state);
    save();
    render();
  }

  function startPeek() {
    if (rolling || !state.hidden || !state.rolled || !state.covered || peeking) return;
    peeking = true;
    render();
    announce(formatRollAnnouncement(state.values));
  }

  function stopPeek() {
    if (!peeking) return;
    peeking = false;
    render();
    announce(t.announceHidden);
  }

  function toggleReveal() {
    if (rolling || !state.hidden || !state.rolled) return;
    peeking = false;
    state.covered = !state.covered;
    if (!state.covered) {
      logCurrent();
      save();
      render();
      announce(formatRollAnnouncement(state.values));
    } else {
      save();
      render();
      announce(t.announceHidden);
    }
  }

  // ---------- Event wiring ----------

  rollBtn.addEventListener("click", roll);
  nextBtn.addEventListener("click", nextPlayer);
  revealBtn.addEventListener("click", toggleReveal);

  // Hold-to-peek: pointer press & release + keyboard Space/Enter + blur safety.
  peekBtn.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    peekBtn.setPointerCapture?.(event.pointerId);
    startPeek();
  });
  peekBtn.addEventListener("pointerup", stopPeek);
  peekBtn.addEventListener("pointercancel", stopPeek);
  peekBtn.addEventListener("lostpointercapture", stopPeek);
  peekBtn.addEventListener("contextmenu", (event) => event.preventDefault());
  peekBtn.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      startPeek();
    }
  });
  peekBtn.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") stopPeek();
  });
  peekBtn.addEventListener("blur", stopPeek);
  window.addEventListener("blur", stopPeek);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") stopPeek();
  });

  // Tapping a die holds it in hold mode (after first roll); otherwise tapping a die or empty tray space rolls.
  trayEl.addEventListener("click", (event) => {
    if (rolling || state.hidden) return;
    const btn = event.target.closest(".dice-slot");
    if (btn) {
      const index = Number(btn.dataset.index);
      if (state.hold && state.rolled) {
        state.held[index] = !state.held[index];
        save();
        render();
      } else {
        roll();
      }
      return;
    }
    if (state.hold && state.rolled) return;
    roll();
  });

  // Dice count stepper (1–6)
  function setCount(next) {
    if (rolling) return;
    const clamped = clamp(next, MIN_DICE, MAX_DICE);
    if (clamped === state.count) return;
    peeking = false;
    state.count = clamped;
    resetTurnOn(state);
    syncPreset();
    save();
    render();
  }
  countDecBtn.addEventListener("click", () => setCount(state.count - 1));
  countIncBtn.addEventListener("click", () => setCount(state.count + 1));

  // Roll limit stepper (0 = unlimited, 1..10)
  function setMaxRolls(next) {
    if (rolling) return;
    const clamped = clamp(next, 0, MAX_ROLLS);
    if (clamped === state.maxRolls) return;
    state.maxRolls = clamped;
    if (state.maxRolls > 0 && state.rollsUsed > state.maxRolls) state.rollsUsed = state.maxRolls;
    syncPreset();
    save();
    render();
  }
  rollsDecBtn.addEventListener("click", () => setMaxRolls(state.maxRolls - 1));
  rollsIncBtn.addEventListener("click", () => setMaxRolls(state.maxRolls + 1));

  // Mode & sum toggles
  toggleHoldBtn.addEventListener("click", () => {
    if (rolling) return;
    peeking = false;
    state.hold = !state.hold;
    if (state.hold && state.hidden) {
      state.hidden = false;
      if (state.covered) resetTurnOn(state);
    }
    if (!state.hold) state.held = Array(state.count).fill(false);
    syncPreset();
    save();
    render();
  });

  toggleHiddenBtn.addEventListener("click", () => {
    if (rolling) return;
    peeking = false;
    state.hidden = !state.hidden;
    if (state.hidden) {
      state.hold = false;
      resetTurnOn(state);
    } else if (state.covered) {
      resetTurnOn(state);
    }
    syncPreset();
    save();
    render();
  });

  toggleSumBtn.addEventListener("click", () => {
    state.showSum = !state.showSum;
    save();
    render();
  });

  // Game presets
  for (const btn of presetBtns) {
    btn.addEventListener("click", () => {
      if (rolling) return;
      const slug = btn.dataset.preset;
      if (!(slug in games)) return;
      peeking = false;
      applyPresetToState(state, slug, games[slug]);
      syncUrl();
      save();
      render();
    });
  }

  // Clear history
  clearHistoryBtn.addEventListener("click", () => {
    state.history = [];
    save();
    render();
  });

  // Initial render; the screen stays on from the first roll (roll() acquires the wake lock)
  save();
  render();
}

const root = document.querySelector(".dice-tool");
if (root) init(root);
