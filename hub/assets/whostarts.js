// "Who goes first?" (HubFigures.astro whoStartsTool). Two ways to pick:
//   Finger: everyone puts a finger on the field. Once at least two fingers have rested for
//           HOLD_MS, one is picked at random; lifting all fingers starts a new round.
//   Names:  names (one per line) or a number of players → the first player, or the whole order.
//   Dice:   a number of players → everyone rolls one die, the highest starts; a tie: only the
//           tied players roll again, one more row per round. Dice markup as core DiceFace.astro.
// Chance comes from crypto.getRandomValues. Names are kept on this device only (localStorage).
// Texts come from data-* attributes of the section (whoStarts in the hub's i18n).

const HOLD_MS = 2000; // fingers must rest this long before the pick
const COLORS = 8; // finger colours .f0 … .f7 in hub.css
const STORE = "hg-wgf-names";

const root = document.querySelector(".wgf");
if (root) init(root);

/** Random whole number from 0 to n - 1. */
function random(n) {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] % n;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const buzz = (ms) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
};

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function init(root) {
  const text = root.dataset;

  // ---------- Switching between the two ways ----------
  const modes = root.querySelectorAll(".wgf-mode");
  const panels = root.querySelectorAll(".wgf-panel");
  function setMode(mode) {
    modes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    panels.forEach((p) => (p.hidden = p.dataset.panel !== mode));
  }
  modes.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

  // A device without multi-touch (mouse, most laptops) starts with names, with a hint at the finger field.
  if (navigator.maxTouchPoints < 2) {
    root.querySelector(".wgf-notouch").hidden = false;
    setMode("names");
  }

  initFinger(root.querySelector(".wgf-pad"), root.querySelector(".wgf-status"), text);
  initNames(root, text);
  initDice(root, text);
}

// ---------- Finger ----------
function initFinger(pad, status, text) {
  const fingers = new Map(); // pointerId → { el, color }
  let state = "idle"; // idle | waiting | picked
  let timer = 0;

  const say = (message) => (status.textContent = message);

  function place(finger, event) {
    const box = pad.getBoundingClientRect();
    finger.el.style.left = `${event.clientX - box.left}px`;
    finger.el.style.top = `${event.clientY - box.top}px`;
  }

  function freeColor() {
    const used = new Set([...fingers.values()].map((f) => f.color));
    for (let c = 0; c < COLORS; c++) if (!used.has(c)) return c;
    return fingers.size % COLORS;
  }

  // Called whenever a finger comes or goes: wait again from the start.
  function rearm() {
    clearTimeout(timer);
    pad.classList.remove("is-waiting");
    if (state === "picked") return;
    if (fingers.size >= 2) {
      state = "waiting";
      // Restart the ring animation of every finger.
      void pad.offsetWidth;
      pad.classList.add("is-waiting");
      say(text.hold);
      timer = setTimeout(pick, HOLD_MS);
    } else {
      state = "idle";
      say(fingers.size === 1 ? text.more : text.hint);
    }
  }

  function pick() {
    const ids = [...fingers.keys()];
    const winner = ids[random(ids.length)];
    state = "picked";
    pad.classList.remove("is-waiting");
    pad.classList.add("is-picked");
    for (const [id, finger] of fingers) finger.el.classList.add(id === winner ? "is-winner" : "is-out");
    say(`${text.picked} ${text.again}`);
    buzz(120);
  }

  function reset() {
    state = "idle";
    pad.classList.remove("is-picked");
    rearm();
  }

  pad.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (state === "picked") return; // a new finger after the pick changes nothing
    const el = document.createElement("span");
    const finger = { el, color: freeColor() };
    el.className = `wgf-finger f${finger.color}`;
    el.setAttribute("aria-hidden", "true");
    fingers.set(event.pointerId, finger);
    place(finger, event);
    pad.append(el);
    buzz(15);
    rearm();
  });

  pad.addEventListener("pointermove", (event) => {
    const finger = fingers.get(event.pointerId);
    if (finger) place(finger, event);
  });

  function lift(event) {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    finger.el.remove();
    fingers.delete(event.pointerId);
    if (state === "picked") {
      if (!fingers.size) reset();
    } else {
      rearm();
    }
  }
  pad.addEventListener("pointerup", lift);
  pad.addEventListener("pointercancel", lift);
  // Long presses must not open the context menu or select text.
  pad.addEventListener("contextmenu", (event) => event.preventDefault());
}

// ---------- Names ----------
function initNames(root, text) {
  const area = root.querySelector(".wgf-names");
  const count = root.querySelector(".wgf-num");
  const chips = root.querySelector(".wgf-chips");
  const winnerLine = root.querySelector(".wgf-winner");
  const order = root.querySelector(".wgf-order");
  const orderList = order.querySelector("ol");
  let running = false;

  try {
    area.value = localStorage.getItem(STORE) ?? "";
  } catch {
    /* storage blocked */
  }
  area.addEventListener("input", () => {
    try {
      localStorage.setItem(STORE, area.value);
    } catch {
      /* storage blocked */
    }
  });

  /** The players: the names entered, or "Player 1" … "Player n". */
  function players() {
    const names = area.value
      .split(/[\n,;]/)
      .map((name) => name.trim())
      .filter(Boolean);
    if (names.length >= 2) return names;
    const n = Math.min(20, Math.max(2, parseInt(count.value, 10) || 0));
    count.value = n;
    return Array.from({ length: n }, (_, i) => text.player.replace("{n}", i + 1));
  }

  function showChips(list) {
    chips.replaceChildren(
      ...list.map((name) => {
        const li = document.createElement("li");
        li.textContent = name;
        return li;
      }),
    );
    return [...chips.children];
  }

  function pickFirst() {
    const list = players();
    order.hidden = true;
    winnerLine.textContent = "";
    const items = showChips(list);
    const winner = random(list.length);
    const done = () => {
      items.forEach((li, i) => li.classList.toggle("is-winner", i === winner));
      winnerLine.textContent = text.start.replace("{name}", list[winner]);
      buzz(120);
      running = false;
    };
    if (calm()) return done();

    // Short spin: the highlight runs through the names, slowing down, and stops on the winner.
    running = true;
    const steps = list.length * 2 + winner + 1;
    let step = 0;
    const tick = () => {
      items.forEach((li, i) => li.classList.toggle("is-lit", i === step % list.length));
      step++;
      if (step < steps) setTimeout(tick, 50 + (step / steps) ** 2 * 220);
      else {
        items.forEach((li) => li.classList.remove("is-lit"));
        done();
      }
    };
    tick();
  }

  function drawOrder() {
    const list = shuffle(players());
    chips.replaceChildren();
    winnerLine.textContent = text.start.replace("{name}", list[0]);
    orderList.replaceChildren(
      ...list.map((name) => {
        const li = document.createElement("li");
        li.textContent = name;
        return li;
      }),
    );
    order.hidden = false;
    buzz(60);
  }

  root.querySelectorAll(".wgf-btn").forEach((button) =>
    button.addEventListener("click", () => {
      if (running) return;
      if (button.dataset.action === "pick") pickFirst();
      else drawOrder();
    }),
  );
}

// ---------- Dice ----------
const PIPS = [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

/** A die showing n, same markup as <DiceFace n={n} size="sm" /> in core DiceFace.astro. */
function makeDie(n) {
  const die = document.createElement("span");
  die.className = "die sm";
  setDie(die, n);
  return die;
}

function setDie(die, n) {
  die.dataset.n = n;
  die.replaceChildren(
    ...Array.from({ length: 9 }, (_, i) => {
      const pip = document.createElement("i");
      if (PIPS[n].includes(i + 1)) pip.className = "p";
      return pip;
    }),
  );
}

function initDice(root, text) {
  const count = root.querySelector(".wgf-dicenum");
  const rounds = root.querySelector(".wgf-rounds");
  const winnerLine = root.querySelector(".wgf-dicewinner");
  const button = root.querySelector('[data-action="roll"]');
  let running = false;

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const name = (i) => text.player.replace("{n}", i + 1);

  /** One round: every player in `players` rolls; returns the players with the highest number. */
  async function round(players) {
    const row = document.createElement("ul");
    row.className = "wgf-round";
    const dice = players.map((p) => {
      const li = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = name(p);
      const die = makeDie(1 + random(6));
      li.append(label, die);
      row.append(li);
      return die;
    });
    rounds.append(row);

    // Rolling: the faces change a few times, then stop.
    if (!calm()) {
      row.classList.add("is-rolling");
      for (let k = 0; k < 8; k++) {
        dice.forEach((die) => setDie(die, 1 + random(6)));
        await wait(70 + k * 15);
      }
      row.classList.remove("is-rolling");
    }
    const results = players.map(() => 1 + random(6));
    dice.forEach((die, i) => setDie(die, results[i]));
    const top = Math.max(...results);
    const best = players.filter((_, i) => results[i] === top);
    row.querySelectorAll("li").forEach((li, i) => li.classList.toggle(results[i] === top ? "is-top" : "is-out", true));
    return best;
  }

  button.addEventListener("click", async () => {
    if (running) return;
    running = true;
    const n = Math.min(12, Math.max(2, parseInt(count.value, 10) || 0));
    count.value = n;
    rounds.replaceChildren();
    winnerLine.textContent = "";

    let players = Array.from({ length: n }, (_, i) => i);
    for (;;) {
      players = await round(players);
      if (players.length === 1) break;
      const tie = document.createElement("p");
      tie.className = "wgf-tie";
      tie.textContent = text.tie.replace("{names}", players.map(name).join(", "));
      rounds.append(tie);
      await wait(calm() ? 0 : 600);
    }
    winnerLine.textContent = text.start.replace("{name}", name(players[0]));
    rounds.lastElementChild.querySelectorAll(".is-top").forEach((li) => li.classList.add("is-winner"));
    buzz(120);
    running = false;
  });
}
