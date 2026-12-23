// The five extras of White Elephant (figures/extras.astro): left-right story, secret missions, ticking bomb, junk bingo and
// the certificate. Names come from the game host's list; everything stays on this device. Texts: figures.js extras.
import { button, bomb, el, fill, load, namesEditor, save, savedNames, shuffle } from "./lib.js";

/** Three in a row on the bingo card. */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

const data = JSON.parse(document.getElementById("extras-data").textContent);
const refreshStory = story(document.getElementById("tool-story"), data.story);
missions(document.getElementById("tool-missions"), data.missions, data.names, refreshStory);
document.getElementById("tool-bomb").append(bomb(data.bomb));
bingo(document.getElementById("tool-bingo"), data.bingo);
award(document.getElementById("tool-award"), data.award);

// ---------- Left-right story ----------
// Sentences with [l:left] and [r:right] around the words that move the presents and {a}, {b}, {c} for three players.
function story(root, t) {
  const text = root.querySelector(".tale");
  const next = root.querySelector(".story-next");
  const voice = root.querySelector(".story-voice");
  const read = voice.querySelector("input");
  const hint = root.querySelector(".story-hint");
  const speech = "speechSynthesis" in window ? window.speechSynthesis : null;
  let which = "junk";
  let at = 0;

  function show(speak = true) {
    const names = savedNames();
    hint.hidden = names.length >= 3;
    const [a, b, c] = names.length >= 3 ? names : t.names;
    const over = at === t[which].length;
    const parts = over ? [t.end] : fill(t[which][at], { a, b, c }).split(/(\[[lr]:[^\]]+\])/);
    text.replaceChildren(
      ...parts.map((part) => {
        const [, side, word] = part.match(/^\[([lr]):([^\]]+)\]$/) ?? [];
        return side ? el("mark", { class: side === "l" ? "left" : "right" }, word) : part;
      }),
    );
    next.textContent = over ? t.done : fill(t.next, { n: at + 1, total: t[which].length });
    speech?.cancel();
    if (speak && speech && read.checked) {
      const words = new SpeechSynthesisUtterance(text.textContent);
      words.lang = document.documentElement.lang;
      words.rate = 0.9;
      speech.speak(words);
    }
  }

  voice.hidden = !speech;
  read.addEventListener("change", () => show());
  next.addEventListener("click", () => {
    at = at === t[which].length ? 0 : at + 1;
    show();
  });
  for (const radio of root.querySelectorAll('input[name="story"]')) {
    radio.checked = radio.value === which;
    radio.addEventListener("change", () => {
      which = radio.value;
      at = 0;
      show(false);
    });
  }
  window.addEventListener("pagehide", () => speech?.cancel());
  show(false);
  return () => show(false);
}

// ---------- Secret missions ----------
// saved: { names, list (index of the mission of each player), at } – at = names.length: everyone has one.
function missions(root, t, namesT, onNames) {
  let saved = load().missions;
  if (!saved || !Array.isArray(saved.names) || !Array.isArray(saved.list)) saved = null;
  let open = false; // the mission of the current player is on the screen
  let revealed = false;

  const keep = (next) => {
    saved = next;
    save({ missions: saved });
    show();
  };

  function show() {
    if (!saved) {
      const names = namesEditor(namesT, onNames);
      const deal = button(t.deal, () => {
        if (!names.ready()) return;
        const players = savedNames();
        // More players than missions: some come up twice.
        const list = [];
        while (list.length < players.length) list.push(...shuffle(t.list.map((_, i) => i)));
        open = false;
        revealed = false;
        keep({ names: players, list: list.slice(0, players.length), at: 0 });
      });
      root.replaceChildren(el("h3", {}, namesT.label), names, deal);
      return;
    }
    const again = el("p", { class: "gm-links" }, el("button", { type: "button", class: "gm-link", onclick: () => keep(null) }, t.again));
    if (saved.at < saved.names.length) {
      const name = saved.names[saved.at];
      const main = button(open ? t.hide : fill(t.show, { name }), () => {
        if (open) {
          open = false;
          keep({ ...saved, at: saved.at + 1 });
        } else {
          open = true;
          show();
        }
        root.querySelector(".gm-btn")?.focus();
      });
      root.replaceChildren(el("p", { class: "mission", "aria-live": "polite" }, open ? t.list[saved.list[saved.at]] : fill(t.give, { name })), main, again);
      return;
    }
    if (!revealed) {
      root.replaceChildren(el("p", { class: "mission" }, t.doneP), button(t.reveal, () => ((revealed = true), show())), again);
      return;
    }
    root.replaceChildren(el("ul", { class: "loot", role: "list" }, saved.names.map((name, i) => el("li", {}, el("b", {}, name), " ", el("span", {}, t.list[saved.list[i]])))), el("p", {}, t.revealP), again);
  }
  show();
}

// ---------- Junk bingo ----------
function bingo(root, t) {
  const grid = root.querySelector(".bingo");
  const win = root.querySelector(".bingo-win");
  const fresh = () => ({ card: shuffle(t.list.map((_, i) => i)).slice(0, 9), on: [] });
  let game = load().bingo;
  if (!game || game.card?.length !== 9 || !game.card.every((i) => t.list[i]) || !Array.isArray(game.on)) game = fresh();

  function show() {
    save({ bingo: game });
    grid.replaceChildren(
      ...game.card.map((item, i) =>
        el("button", { type: "button", class: "cell", "aria-pressed": String(game.on.includes(i)), onclick: () => tap(i) }, t.list[item]),
      ),
    );
    win.textContent = LINES.some((line) => line.every((i) => game.on.includes(i))) ? t.win : "";
  }
  function tap(i) {
    game = { ...game, on: game.on.includes(i) ? game.on.filter((k) => k !== i) : [...game.on, i] };
    show();
    grid.children[i].focus();
  }
  root.querySelector(".tool-btn").addEventListener("click", () => {
    game = fresh();
    show();
  });
  show();
}

// ---------- Certificate ----------
function award(form, t) {
  const field = (id) => form.querySelector(`#award-${id}`);
  const out = form.querySelector(".award-out");
  const picture = out.querySelector("img");
  const share = out.querySelector(".award-share");
  const link = out.querySelector(".award-save");
  let file = null;

  // From the end of a game: who won, with what, which prize.
  const { award: chosen } = load();
  if (chosen) {
    field("who").value = chosen.who ?? "";
    field("what").value = chosen.what ?? "";
    const prize = form.querySelector(`input[name="prize"][value="${chosen.prize === "pack" ? "pack" : "bag"}"]`);
    prize.checked = true;
    save({ award: null });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const who = field("who").value.trim() || t.nobody;
    const what = field("what").value.trim() || t.nothing;
    const n = Math.round(["ugly", "use", "dust"].reduce((sum, id) => sum + Number(field(id).value), 0) / 3);
    const prize = t[form.querySelector('input[name="prize"]:checked').value];
    await document.fonts?.load("800 60px Manrope").catch(() => {});
    const canvas = draw({ who, what, n, prize });
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    if (!blob) return;
    if (link.href.startsWith("blob:")) URL.revokeObjectURL(link.href);
    const url = URL.createObjectURL(blob);
    picture.src = url;
    picture.alt = fill(t.alt, { who, what, n });
    link.href = url;
    file = new File([blob], "white-elephant.png", { type: "image/png" });
    share.hidden = !navigator.canShare?.({ files: [file] });
    out.hidden = false;
  });
  share.addEventListener("click", () => navigator.share({ files: [file] }).catch(() => {}));

  function draw({ who, what, n, prize }) {
    const colour = (token) => getComputedStyle(document.documentElement).getPropertyValue(token).trim();
    const size = 1080;
    const canvas = el("canvas", { width: size, height: size });
    const g = canvas.getContext("2d");
    const ink = colour("--card-ink");
    const red = colour("--card-red");
    g.fillStyle = colour("--felt");
    g.fillRect(0, 0, size, size);
    g.fillStyle = colour("--white");
    g.fillRect(50, 50, size - 100, size - 100);
    g.strokeStyle = red;
    g.lineWidth = 10;
    g.strokeRect(76, 76, size - 152, size - 152);
    g.textAlign = "center";
    const line = (text, y, px, weight = 800, fillStyle = ink) => {
      g.fillStyle = fillStyle;
      do g.font = `${weight} ${px}px Manrope, sans-serif`;
      while (g.measureText(text).width > size - 220 && (px -= 2) > 18);
      g.fillText(text, size / 2, y);
    };
    line(t.title, 205, 92);
    line(`${prize} ${new Date().getFullYear()}`, 278, 44, 700, red);
    line(who, 420, 84);
    line(t.line, 490, 36, 700);
    line(what, 590, 64);
    line(`${n} %`, 780, 150, 800, red);
    line(t.value, 838, 38, 700);
    line(n > 80 ? t.top : n > 50 ? t.mid : t.low, 914, 36, 700);
    line("hostelgames.com", 975, 30, 700, red);
    return canvas;
  }
}
