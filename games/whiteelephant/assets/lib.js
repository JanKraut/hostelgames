// What the tools of White Elephant share (assets/master.js, generator.js, extras.js, alarm.js): storage on this device, building
// elements (names are only ever written as text), the list of names, sounds and the ticking bomb.
import { readJson, writeJson } from "./core/browser.js";
import { randomInt } from "./core/dice.js";

const STORE = "hg-whiteelephant";
export const PLAYERS_MIN = 3;
export const PLAYERS_MAX = 20;

/** Everything kept on this device: { names, mood, clock, way, limit, games, missions, bingo, award }. */
export function load() {
  const saved = readJson(STORE, {});
  return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
}
export const save = (change) => writeJson(STORE, { ...load(), ...change });

/** The names entered, [] without any. */
export const savedNames = () => {
  const { names } = load();
  return Array.isArray(names) ? names.filter((name) => typeof name === "string" && name).slice(0, PLAYERS_MAX) : [];
};

/** The round of a game host, one each for "junk" (Play) and "backpack" (Backpack Swap): neither overwrites the other. */
export const savedGame = (theme) => load().games?.[theme] ?? null;
export const saveGame = (theme, game) => save({ games: { ...load().games, [theme]: game } });

export const STALE = 3 * 60 * 60 * 1000; // an alarm that rang hours ago: the evening is over

/** The round of a game host if its secret alarm is still to come (or was missed not long ago), else null. */
export function alarmOf(theme) {
  const game = savedGame(theme);
  return game?.way === "dice" && game.step === "swap" && Date.now() - game.end < STALE ? game : null;
}

export const pick = (list) => list[randomInt(list.length)];

/** Another one than `last`, if there is another one. */
export function pickOther(list, last) {
  const others = list.filter((item) => item !== last);
  return pick(others.length ? others : list);
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Text with {placeholders} filled in. */
export const fill = (text, values = {}) => text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? String(values[key]) : all));

/** An element: el("button", { class: "x", onclick: f, "aria-label": "…" }, "text", child …). Strings become text.
 *  html: markup of our own texts, never anything players typed. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false || value === null) continue;
    if (key === "html") node.innerHTML = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

export const button = (text, onclick, extra = "", props = {}) => el("button", { type: "button", class: `gm-btn ${extra}`.trim(), onclick, ...props }, text);

/** Buttons to choose one of several values: [[value, text], …]. */
export function choices(legend, name, options, value, onchange) {
  return el(
    "fieldset",
    {},
    el("legend", {}, legend),
    el(
      "div",
      { class: "choices" },
      options.map(([key, text]) => el("label", {}, el("input", { type: "radio", name, value: key, checked: key === value, onchange: () => onchange(key) }), el("span", {}, text))),
    ),
  );
}

// ---------- Sounds: made in the browser, no files. Browsers only allow them after a tap (unlock). ----------

let audio = null;
export function unlock() {
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    audio.resume();
  } catch {
    /* no sound */
  }
}

function tone(frequency, delay, length, volume, type = "sine") {
  if (!audio) return;
  const start = audio.currentTime + delay;
  const source = audio.createOscillator();
  const gain = audio.createGain();
  source.type = type;
  source.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(gain).connect(audio.destination);
  source.start(start);
  source.stop(start + length + 0.05);
}

const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};

/** Whether sounds can be heard now, i.e. there was a tap on this page. */
export const audible = () => audio?.state === "running";

/** The alarm: two notes, `times` times. */
export function ring(times = 4) {
  audio?.resume(); // a phone may have paused it in the meantime
  for (let i = 0; i < times; i++) {
    tone(880, i * 0.5, 0.4, 0.35);
    tone(1175, i * 0.5 + 0.2, 0.4, 0.35);
  }
  buzz(Array.from({ length: times }, () => [250, 120]).flat());
}

const tick = (high) => tone(high ? 1250 : 950, 0, 0.06, 0.25, "square");

function boom() {
  if (audio) {
    // A burst of noise that fades and gets duller.
    const length = Math.floor(audio.sampleRate * 1.2);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1800, audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(90, audio.currentTime + 1);
    gain.gain.value = 0.7;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  }
  buzz([600]);
}

// ---------- Countdown and bomb ----------

/** Counts down from `seconds`: each(n) every second, done() at zero. Returns a function that stops it. */
export function countdown(seconds, each, done) {
  const end = Date.now() + seconds * 1000;
  let shown = seconds;
  each(seconds);
  const timer = setInterval(() => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    if (left !== shown) each((shown = left));
    if (left > 0) return;
    clearInterval(timer);
    done();
  }, 100);
  return () => clearInterval(timer);
}

const FUSE_MIN = 15000;
const FUSE_MORE = 30001; // up to 45 seconds

/** The ticking bomb: starts by tap, ticks faster and faster, goes off after 15 to 45 seconds nobody knows.
 *  onChange(true) while it ticks. stop() on the element puts it out: whoever takes it off the page has to call it. */
export function bomb(t, { onChange = () => {} } = {}) {
  const word = el("p", { class: "bomb-word", role: "status" }, t.ready);
  const ball = el("div", { class: "bomb-ball", "aria-hidden": "true" });
  const note = el("p", { class: "hint" }, t.note);
  const main = button(t.start, () => (timer ? stop() : light()));
  const box = el("div", { class: "bomb" }, ball, word, main, note);
  let timer = 0;

  function stop() {
    clearTimeout(timer);
    timer = 0;
    box.className = "bomb";
    word.textContent = t.ready;
    main.textContent = t.start;
    onChange(false);
  }

  function light() {
    unlock();
    const start = Date.now();
    const fuse = FUSE_MIN + randomInt(FUSE_MORE);
    let odd = false;
    box.className = "bomb is-lit";
    word.textContent = t.tick;
    main.textContent = t.stop;
    note.textContent = t.note;
    onChange(true);
    const step = () => {
      const gone = (Date.now() - start) / fuse;
      if (gone >= 1) {
        timer = 0;
        boom();
        box.className = "bomb is-boom";
        word.textContent = t.boom;
        note.textContent = t.boomP;
        main.textContent = t.again;
        onChange(false);
        return;
      }
      odd = !odd;
      ball.classList.toggle("beat", odd);
      tick(odd);
      timer = setTimeout(step, 130 + 720 * (1 - gone));
    };
    step();
  }
  box.stop = stop;
  return box;
}

// ---------- Names ----------

/** The list of players: chips to remove, a field to add, or a number of people without names. Kept on this device.
 *  onChange() after every change. */
export function namesEditor(t, onChange = () => {}) {
  const chips = el("ul", { class: "names", role: "list" });
  const input = el("input", { type: "text", maxlength: "16", placeholder: t.ph, "aria-label": t.ph, autocomplete: "off", enterkeyhint: "done" });
  const message = el("p", { class: "gm-msg", role: "status" });
  const form = el("form", { class: "addname" }, input, el("button", { type: "submit", class: "gm-btn second" }, t.add));
  const links = el("p", { class: "gm-links" });
  const stepper = el("div", { class: "stepper" });
  stepper.hidden = true;
  let count = 6;

  const store = (names) => {
    save({ names });
    show();
    onChange();
  };

  function show() {
    const names = savedNames();
    chips.replaceChildren(
      ...names.map((name, i) =>
        el("li", {}, el("button", { type: "button", class: "name", "aria-label": fill(t.remove, { name }), onclick: () => store(names.filter((_, k) => k !== i)) }, name, el("span", { "aria-hidden": "true" }, "×"))),
      ),
    );
    links.replaceChildren(
      el("button", { type: "button", class: "gm-link", onclick: openStepper }, t.without),
      ...(names.length ? [el("button", { type: "button", class: "gm-link", onclick: () => store([]) }, t.clear)] : []),
    );
  }

  function openStepper() {
    const number = el("output", {}, String(count));
    const change = (by) => {
      count = Math.min(PLAYERS_MAX, Math.max(PLAYERS_MIN, count + by));
      number.textContent = String(count);
    };
    stepper.replaceChildren(
      el("span", {}, t.how),
      el("button", { type: "button", "aria-label": t.less, onclick: () => change(-1) }, "−"),
      number,
      el("button", { type: "button", "aria-label": t.more, onclick: () => change(1) }, "+"),
      button(t.ok, () => {
        stepper.hidden = true;
        message.textContent = "";
        store(Array.from({ length: count }, (_, i) => fill(t.person, { n: i + 1 })));
      }),
    );
    stepper.hidden = false;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    const names = savedNames();
    message.textContent = names.length < PLAYERS_MAX ? "" : t.full;
    if (names.length < PLAYERS_MAX) {
      input.value = "";
      store([...names, name]);
    }
    input.focus();
  });

  show();
  const box = el("div", { class: "namesbox" }, chips, form, message, links, stepper);
  /** Whether there are enough players; says so if not. */
  box.ready = () => {
    const enough = savedNames().length >= PLAYERS_MIN;
    message.textContent = enough ? "" : t.few;
    if (!enough) input.focus();
    return enough;
  };
  return box;
}
