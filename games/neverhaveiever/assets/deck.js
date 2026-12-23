// The card deck of "Never Have I Ever" (art/hero-art.astro): draws the questions of the chosen topics in random
// order, every card once before any comes back. Topics, sips or fingers and the players' own cards are kept
// on this device only (localStorage); own cards written on "18+" never turn up on the page for everyone. Questions and texts come from #deck-data (figures.js deck), own cards are only ever
// written as text. The buttons in the lists (art/topics.astro) switch to a single topic.
import { readJson, writeJson } from "./core/browser.js";
import { randomInt, reducedMotion } from "./core/dice.js";

const STORE = "hg-neverhaveiever";
const OWN_MAX = 100;
// What players type along although it already stands on the card.
const STARTS = /^\s*(ich hab(e)? noch nie|never have i ever|i have never)\s*(…|\.{3})?\s*/i;

const root = document.getElementById("deck");
if (root) init(root, JSON.parse(document.getElementById("deck-data").textContent));

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function init(root, { page, on, topics, t }) {
  const $ = (selector) => root.querySelector(selector);
  const saved = readJson(STORE, {});
  const known = new Set(topics.map((topic) => topic.id));
  const cardsIn = (key) => (Array.isArray(saved[key]) ? saved[key].filter((text) => typeof text === "string").slice(0, OWN_MAX) : []);
  // Own cards belong to the page they were written on. "18+" also shows those of the page for everyone, never the other way round.
  const ownKey = page === "rules" ? "own" : `own-${page}`;
  const own = cardsIn(ownKey);
  let shared = page === "rules" ? [] : cardsIn("own");
  let mode = saved.mode === "finger" ? "finger" : "sip";
  let active = (Array.isArray(saved[page]) ? saved[page] : on).filter((id) => known.has(id));
  if (!active.length) active = on;
  let cards = [];
  let at = 0;

  const save = (change) => writeJson(STORE, { ...readJson(STORE, {}), ...change, [ownKey]: own, mode, [page]: active });

  const card = $(".deck-card");
  const boxes = $(".deck-topics");

  /** All cards of the chosen topics and the players' own ones, in a new order. */
  function mix() {
    const last = cards[at]?.text;
    cards = shuffle([...topics.filter((topic) => active.includes(topic.id)).flatMap((topic) => topic.list.map((text) => ({ topic: topic.name, text }))), ...[...shared, ...own].map((text) => ({ topic: t.ownName, text }))]);
    at = 0;
    // Never the same card twice in a row, also when a new round starts.
    if (cards.length > 1 && cards[0].text === last) cards.push(cards.shift());
  }

  function show(direction) {
    const { topic, text } = cards[at];
    $(".deck-topic").textContent = topic;
    $(".deck-count").textContent = t.count.replace("{n}", at + 1).replace("{total}", cards.length);
    $(".deck-text b").textContent = /[.!?…]$/.test(text) ? text : `${text}.`;
    $(".deck-hint").textContent = t[mode];
    $(".deck-back").disabled = at === 0;
    card.classList.remove("in", "back");
    if (direction) {
      void card.offsetWidth; // restarts the animation
      card.classList.add(direction);
    }
  }

  function summary() {
    const all = active.length === topics.length;
    const one = topics.find((topic) => topic.id === active[0]);
    const which = all ? t.sumAll : active.length === 1 ? t.sumOne.replace("{name}", one.name) : t.sumSome.replace("{n}", active.length).replace("{total}", topics.length);
    $(".deck-sum").textContent = which + (mode === "sip" ? t.sumSip : t.sumFinger);
    $(".deck-clear").hidden = own.length + shared.length === 0;
  }

  function next() {
    if (at + 1 < cards.length) at += 1;
    else mix();
    show("in");
  }

  function choose(ids, direction) {
    active = topics.map((topic) => topic.id).filter((id) => ids.includes(id));
    for (const box of boxes.querySelectorAll("input")) box.checked = active.includes(box.value);
    mix();
    show(direction);
    summary();
    save();
  }

  for (const topic of topics) {
    const label = document.createElement("label");
    const box = document.createElement("input");
    const name = document.createElement("span");
    box.type = "checkbox";
    box.value = topic.id;
    box.checked = active.includes(topic.id);
    name.textContent = topic.name;
    label.append(box, name);
    boxes.append(label);
    box.addEventListener("change", () => {
      const ids = [...boxes.querySelectorAll("input:checked")].map((input) => input.value);
      if (ids.length) choose(ids);
      else box.checked = true; // at least one topic stays on
    });
  }

  for (const radio of root.querySelectorAll(".deck-mode input")) {
    radio.checked = radio.value === mode;
    radio.addEventListener("change", () => {
      mode = radio.value;
      show();
      summary();
      save();
    });
  }

  $(".deck-next").addEventListener("click", next);
  card.addEventListener("click", next);
  $(".deck-back").addEventListener("click", () => {
    if (at === 0) return;
    at -= 1;
    show("back");
  });

  $(".deck-own").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#deck-own");
    const text = input.value.replace(STARTS, "").replace(/[.…\s]+$/, "");
    if (!text) return;
    if (own.length === OWN_MAX) own.shift();
    own.push(text);
    // Comes up within the next five cards.
    cards.splice(at + 1 + randomInt(Math.min(5, cards.length - at)), 0, { topic: t.ownName, text });
    input.value = "";
    show();
    summary();
    save();
    $(".deck-msg").textContent = t.ownOk;
  });
  $(".deck-clear").addEventListener("click", () => {
    own.length = 0;
    shared = [];
    save({ own: [] });
    $(".deck-msg").textContent = "";
    choose(active);
  });

  for (const button of document.querySelectorAll(".qdraw")) {
    button.addEventListener("click", () => {
      choose([button.dataset.topic], "in");
      root.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    });
  }

  mix();
  show();
  summary();
  root.dataset.ready = "";
}
