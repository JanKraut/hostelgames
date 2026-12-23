// The game host of White Elephant (art/master.astro), on "Play" and on "Backpack Swap". Two ways to play:
//   dice    everyone takes and unwraps a present, then they take turns rolling; a secret alarm ends the game.
//           Instead of a number an event can come up (blackout, shopping channel, ticking bomb …).
//   steal   White Elephant: unwrap or steal. The host keeps count and locks a present after 2 or 3 steals; whoever
//           was robbed goes on, but not for the same present; the first player may swap once at the end.
// The whole game is one plain object (state). Every step makes a new one, so "one step back" is the state before, and
// a reload or a locked phone goes on where it was (localStorage). Texts and event kinds: figures.js master.
import { createWakeLock } from "./core/browser.js";
import { animateDice, makeDie, randomInt, reducedMotion, rollDie } from "./core/dice.js";
import { PLAYERS_MIN, STALE, bomb, button, choices, countdown, el, fill, load, namesEditor, pick, pickOther, ring, save, saveGame, savedGame, savedNames, unlock } from "./lib.js";

const EVENT_ODDS = { nice: 8, normal: 4, mean: 3 }; // one roll in …
const CLOCK = { short: [5, 8], long: [10, 15] }; // minutes
const MANY = 15; // from here on a present is safe after two steals
const STEPS = { dice: ["first", "take", "open", "swap", "end"], steal: ["first", "choose", "what", "final", "end"] };

const root = document.getElementById("master");
if (root) init(root, JSON.parse(document.getElementById("master-data").textContent));

function init(root, { theme, kinds, names: namesT, bomb: bombT, t }) {
  const screen = root.querySelector(".gm-screen");
  const wakeLock = createWakeLock();
  let history = [];
  let busy = false; // blackout, sale or bomb is running: the alarm waits
  let stopCount = null;
  let state = resume() ?? { step: "start" };

  function resume() {
    const game = savedGame(theme);
    return usable(game) && Date.now() - (game.end || game.saved || 0) <= STALE ? game : null;
  }

  /** Whether a stored round can be shown. What an older version of the page or a cut-off save left behind can't: better a new
   *  round than an empty screen. */
  function usable(game) {
    const within = (n, list) => Number.isInteger(n) && n >= 0 && n < list.length;
    if (!STEPS[game?.way]?.includes(game.step) || !(game.mood in EVENT_ODDS) || !(game.clock in CLOCK) || ![2, 3].includes(game.limit)) return false;
    const { names, gifts, roll } = game;
    if (!Array.isArray(names) || names.length < PLAYERS_MIN || !names.every((name) => typeof name === "string")) return false;
    if (!within(game.at, names) || !within(game.chooser, names) || !within(game.question, t.first) || !Number.isFinite(game.end)) return false;
    if (roll !== null && !(within(roll?.n - 1, t.normal) && (roll.event === undefined || within(roll.event, t.events)))) return false;
    if (!Array.isArray(gifts) || !gifts.every((gift) => typeof gift?.what === "string" && within(gift.owner, names) && Number.isInteger(gift.steals))) return false;
    return (game.blocked === null || within(game.blocked, gifts)) && (game.step !== "final" || gifts.length === names.length);
  }

  /** The next step. `change`: what is different from the state before. */
  function go(change) {
    history.push(state);
    if (history.length > 200) history.shift();
    set({ ...state, ...change });
  }

  function set(next) {
    stopCount?.();
    stopCount = null;
    busy = false;
    state = next;
    saveGame(theme, state.step === "start" ? null : { ...state, saved: Date.now() });
    render();
    // Screen readers and keyboards go on at the new step.
    const heading = screen.querySelector("h2");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }

  const back = () => set(history.pop());

  // ---------- Parts of a screen ----------

  const PHASES = { first: 1, take: 1, open: 2, swap: 3, choose: 2, what: 2, final: 3, end: 4 };
  const phases = () => el("div", { class: "gm-phases", "aria-hidden": "true" }, [1, 2, 3, 4].map((n) => el("i", { class: n <= PHASES[state.step] ? "on" : false })));
  const who = (text) => el("p", { class: "gm-who" }, text);
  const say = (name, heading, ...more) => el("div", { class: "gm-say" }, name && who(name), el("h2", {}, heading), ...more);
  const p = (text) => el("p", {}, text);
  const nameButtons = (onclick, props = () => ({})) => el("ul", { class: "names", role: "list" }, state.names.map((name, i) => el("li", {}, el("button", { type: "button", class: "name", onclick: () => onclick(i), ...props(i) }, name))));
  // After the alarm there is no way back into the round: it would ring again at once.
  const canGoBack = () => history.length > 0 && !(state.step === "end" && state.way === "dice" && Date.now() >= state.end);
  const foot = () =>
    el("p", { class: "gm-links" }, canGoBack() && el("button", { type: "button", class: "gm-link", onclick: back }, t.back), state.step !== "start" && el("button", { type: "button", class: "gm-link", onclick: () => go({ step: "start" }) }, t.restart));

  function render() {
    const playing = ["swap", "choose", "what", "final"].includes(state.step);
    if (playing) wakeLock.acquire();
    else wakeLock.release();
    root.dataset.step = state.step;
    screen.replaceChildren(...[state.step !== "start" && phases(), ...SCREENS[state.step](), foot()].filter(Boolean));
  }

  // ---------- Screens ----------

  const SCREENS = {
    start() {
      const saved = load();
      let way = ["dice", "steal"].includes(saved.way) ? saved.way : t.way;
      let mood = saved.mood in EVENT_ODDS ? saved.mood : "normal";
      let clock = saved.clock in CLOCK ? saved.clock : "long";
      let limit = [2, 3].includes(saved.limit) ? saved.limit : null; // null: by the number of players
      const names = namesEditor(namesT, () => options());
      const more = el("div");
      const about = el("p", { class: "hint" });
      const options = () => {
        about.textContent = way === "dice" ? t.wayDiceP : t.wayStealP;
        const current = limit ?? (savedNames().length >= MANY ? 2 : 3);
        more.replaceChildren(
          ...(way === "dice"
            ? [
                choices(t.moodH, "gm-mood", [["nice", t.moodNice], ["normal", t.moodNormal], ["mean", t.moodMean]], mood, (v) => save({ mood: (mood = v) })),
                choices(t.clockH, "gm-clock", [["short", t.clockShort], ["long", t.clockLong]], clock, (v) => save({ clock: (clock = v) })),
              ]
            : [choices(t.limitH, "gm-limit", [["2", t.limit2], ["3", t.limit3]], String(current), (v) => save({ limit: (limit = Number(v)) }))]),
        );
      };
      const ways = choices(t.wayH, "gm-way", t.way === "steal" ? [["steal", t.waySteal], ["dice", t.wayDice]] : [["dice", t.wayDice], ["steal", t.waySteal]], way, (v) => {
        save({ way: (way = v) });
        options();
      });
      options();
      const start = button(t.go, () => {
        unlock();
        if (!names.ready()) return;
        const list = savedNames();
        go({ way, mood, clock, limit: limit ?? (list.length >= MANY ? 2 : 3), names: list, step: "first", question: randomInt(t.first.length), at: 0, end: 0, roll: null, gifts: [], chooser: 0, blocked: null });
      });
      return [say(null, namesT.label, p(t.startP)), names, ways, about, more, start];
    },

    first() {
      const choose = (i) => {
        const names = [...state.names.slice(i), ...state.names.slice(0, i)];
        go(state.way === "dice" ? { names, step: "take" } : { names, step: "choose", at: 0, chooser: 0, blocked: null });
      };
      const list = nameButtons(choose);
      const draw = button(t.firstDraw, () => {
        const buttons = [...list.querySelectorAll("button")];
        const chosen = randomInt(buttons.length);
        const all = [...screen.querySelectorAll("button")];
        all.forEach((b) => (b.disabled = true));
        const light = (i) => buttons.forEach((b, k) => b.classList.toggle("hot", k === i));
        const steps = reducedMotion() ? 1 : buttons.length * 2 + chosen + 1;
        let i = 0;
        const run = () => {
          if (!list.isConnected) return;
          light(reducedMotion() ? chosen : i % buttons.length);
          i += 1;
          if (i < steps) setTimeout(run, 70 + i * (160 / steps));
          else setTimeout(() => list.isConnected && choose(chosen), 800);
        };
        run();
      });
      // Another question is no step of its own: "back" leads to the settings.
      const other = button(t.firstNew, () => set({ ...state, question: pickOther(t.first.map((_, i) => i), state.question) }), "second");
      return [say(null, t.firstH, p(fill(t.firstP, { who: t.first[state.question] }))), list, el("div", { class: "gm-row" }, other, draw)];
    },

    take: () => [say(null, t.takeH, p(t.takeP)), el("ol", { class: "order" }, state.names.map((name) => el("li", {}, name))), button(t.takeBtn, () => go({ step: "open", at: 0 }))],

    open() {
      const last = state.at === state.names.length - 1;
      const next = () => {
        if (!last) return go({ at: state.at + 1 });
        unlock();
        const [from, to] = CLOCK[state.clock];
        // The end is known to the second only by the phone.
        go({ step: "swap", at: 0, roll: null, end: Date.now() + (from * 60 + randomInt((to - from) * 60 + 1)) * 1000 });
      };
      return [say(fill(t.openWho, { name: state.names[state.at] }), t.open[(state.at + state.question) % t.open.length]), button(last ? t.swapBtn : fill(t.nextName, { name: state.names[state.at + 1] }), next)];
    },

    swap() {
      const name = state.names[state.at];
      const clock = el("p", { class: "gm-clock" }, t.clockP);
      const stop = el("p", { class: "gm-links" }, el("button", { type: "button", class: "gm-link", onclick: () => finish() }, t.stop));
      if (!state.roll) {
        const die = makeDie(6);
        const roll = button(t.roll, async () => {
          unlock();
          roll.disabled = true;
          const result = throwDie();
          busy = true;
          await animateDice([die], [result.n]);
          if (die.isConnected) go({ roll: result, event: result.event ?? state.event });
        });
        return [clock, el("div", { class: "gm-die" }, die), say(name, t.turnH), roll, stop];
      }
      const { n, event, task } = state.roll;
      const action = event === undefined ? t[state.mood][n - 1] : t.events[event];
      const kind = event === undefined ? "" : kinds[event];
      const following = (state.at + 1) % state.names.length;
      return [
        clock,
        el("div", { class: "gm-die" }, event === undefined ? makeDie(n) : el("span", { class: "gm-event" }, t.event)),
        say(name, action.h, p(fill(action.p, { task: task ?? "" }).replace(/\s+/g, " "))),
        kind === "dark" && button(t.dark, blackout, "second"),
        kind === "shop" && saleButton(),
        kind === "bomb" && bombBox(),
        button(fill(t.nextName, { name: state.names[following] }), () => go({ at: following, roll: null })),
        stop,
      ];
    },

    // Steal: `chooser` unwraps or steals; `blocked` = the present just taken from them.
    choose() {
      const name = state.names[state.chooser];
      const unwrap = () => go({ step: "what" });
      if (!state.gifts.length) return [say(name, t.stealFirstH, p(t.stealFirstP)), button(t.unwrapped, unwrap)];
      const left = state.names.length - state.gifts.length;
      const robbed = state.blocked !== null;
      return [
        say(robbed ? null : name, robbed ? fill(t.robbedH, { name }) : t.stealH, robbed && p(t.robbedP), p(fill(t.stealP, { n: left }))),
        button(t.unwrap, unwrap),
        el("h3", {}, t.stealFrom),
        giftList((i) => steal(i), (i) => (i === state.blocked ? t.justNow : null)),
      ];
    },

    what() {
      const input = el("input", { type: "text", maxlength: "32", placeholder: t.whatPh, "aria-label": t.whatH, autocomplete: "off", enterkeyhint: "next" });
      const form = el(
        "form",
        {
          onsubmit: (event) => {
            event.preventDefault();
            const what = input.value.trim() || fill(t.gift, { n: state.gifts.length + 1 });
            unwrapped({ what, owner: state.chooser, steals: 0 });
          },
        },
        input,
        el("button", { type: "submit", class: "gm-btn" }, t.whatBtn),
      );
      return [say(state.names[state.chooser], t.whatH, p(t.whatP)), form];
    },

    final() {
      const swap = (i) => {
        const mine = state.gifts.findIndex((gift) => gift.owner === 0);
        const gifts = state.gifts.map((gift, k) => (k === i ? { ...gift, owner: 0 } : k === mine ? { ...gift, owner: state.gifts[i].owner } : gift));
        go({ gifts, step: "end" });
      };
      return [say(state.names[0], t.finalH, p(fill(t.finalP, { name: state.names[0] }))), button(t.keep, () => go({ step: "end" })), giftList(swap, () => null, 0)];
    },

    end() {
      const award = (i) => {
        const gift = state.way === "steal" ? state.gifts.find((g) => g.owner === i)?.what : "";
        save({ award: { who: state.names[i], what: gift ?? "", prize: theme === "backpack" ? "pack" : "bag" } });
        location.href = root.dataset.award;
      };
      return [
        say(state.way === "dice" ? t.endWho : t.endStealWho, t.endH, el("p", { html: t.endP })),
        nameButtons(award),
        state.way === "steal" && el("h3", {}, t.listH),
        state.way === "steal" && el("ul", { class: "loot", role: "list" }, state.names.map((name, i) => el("li", {}, el("b", {}, name), " ", el("span", {}, state.gifts.find((g) => g.owner === i)?.what ?? "–")))),
        button(t.again, () => {
          history = [];
          set({ step: "start" });
        }, "second"),
      ];
    },
  };

  // ---------- Dice ----------

  /** { n } or, now and then, { n, event, task }: an event instead of the number, never the same twice in a row. */
  function throwDie() {
    const n = rollDie();
    if (randomInt(EVENT_ODDS[state.mood]) > 0) return { n };
    const event = pickOther(t.events.map((_, i) => i), state.event);
    return { n, event, ...(kinds[event] === "shop" ? { task: pick(t.shop) } : {}) };
  }

  function blackout() {
    const number = el("b", {}, "10");
    const cover = el("div", { class: "blackout", role: "dialog", "aria-modal": "true", "aria-label": t.dark, tabindex: "-1" }, number, el("span", {}, t.darkP));
    const close = () => {
      stopCount?.();
      stopCount = null;
      busy = false;
      cover.remove();
    };
    busy = true;
    document.body.append(cover);
    cover.focus();
    cover.addEventListener("click", close);
    cover.addEventListener("keydown", (event) => ["Escape", "Enter", " "].includes(event.key) && close());
    const stop = countdown(10, (n) => (number.textContent = n), () => {
      close();
      ring(1);
    });
    stopCount = () => {
      stop();
      cover.remove();
    };
  }

  function saleButton() {
    const start = button(t.shopBtn, () => {
      unlock();
      start.disabled = true;
      busy = true;
      stopCount = countdown(30, (n) => (start.textContent = fill(t.left, { n })), () => {
        start.textContent = t.timeUp;
        busy = false;
        ring(1);
      });
    }, "second");
    return start;
  }

  /** The bomb goes out with its screen (stopCount), it must not tick on or go off in the next turn. */
  function bombBox() {
    const box = bomb(bombT, {
      onChange(on) {
        busy = on;
        stopCount = on ? box.stop : null;
      },
    });
    return box;
  }

  /** The alarm (or "stop now"): the round is over, everyone keeps what they have. Silent if it rang on another page (alarm.js). */
  function finish() {
    if (savedGame(theme)?.step !== "end") ring();
    go({ step: "end" });
  }
  const alarm = () => state.step === "swap" && !busy && Date.now() >= state.end && finish();
  setInterval(alarm, 400);
  document.addEventListener("visibilitychange", alarm);
  // After a reload any tap makes the alarm audible again.
  root.addEventListener("click", () => state.step === "swap" && unlock());

  // ---------- Steal ----------

  const locked = (gift) => gift.steals >= state.limit;

  /** The unwrapped presents as buttons; locked ones and those with a reason (why) can't be taken. `skip`: whose stay out. */
  function giftList(onclick, why, skip = state.chooser) {
    const count = (n) => (n === 0 ? t.stolen0 : n === 1 ? t.stolen1 : fill(t.stolenN, { n }));
    const rows = state.gifts.map((gift, i) => {
      if (gift.owner === skip) return null;
      const reason = locked(gift) ? t.safe : why(i);
      const about = [fill(t.owner, { name: state.names[gift.owner] }), reason ?? count(gift.steals)].join(", ");
      return el("li", {}, el("button", { type: "button", class: "gift", disabled: Boolean(reason), onclick: () => onclick(i) }, el("b", {}, gift.what), el("small", {}, about)));
    });
    return el("ul", { class: "gifts", role: "list" }, rows);
  }

  function steal(i) {
    const victim = state.gifts[i].owner;
    const gifts = state.gifts.map((gift, k) => (k === i ? { ...gift, owner: state.chooser, steals: gift.steals + 1 } : gift));
    go({ gifts, chooser: victim, blocked: i });
  }

  /** Something new is unwrapped: the turn is over. After the last present the first player may swap. */
  function unwrapped(gift) {
    const gifts = [...state.gifts, gift];
    if (gifts.length < state.names.length) return go({ gifts, step: "choose", at: state.at + 1, chooser: state.at + 1, blocked: null });
    const free = gifts.some((g) => g.owner !== 0 && !locked(g));
    return go({ gifts, blocked: null, chooser: 0, step: free ? "final" : "end" });
  }

  render();
  alarm();
}
