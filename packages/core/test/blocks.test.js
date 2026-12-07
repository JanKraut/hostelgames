// Tests for the building blocks of the game pages (includes/blocks.njk, figures.njk, play.njk), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import nunjucks from "nunjucks";

const INCLUDES = fileURLToPath(new URL("../includes/", import.meta.url));
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(INCLUDES), { autoescape: true });
/** Renders a template string with the core includes; whitespace collapsed for easier matching. */
const render = (source, data = {}) => env.renderString(source, data).replace(/\s+/g, " ").trim();
const count = (html, needle) => html.split(needle).length - 1;

test("section: heading, optional lead, content of the call block", () => {
  const html = render(`{% from "blocks.njk" import section %}{% call section("swap", "Swap", "Before the start") %}<p>x</p>{% endcall %}`);
  assert.match(html, /^<section id="swap"> <h2>Swap<\/h2> <p class="lead">Before the start<\/p> <p>x<\/p> <\/section>$/);
  assert.doesNotMatch(render(`{% from "blocks.njk" import section %}{% call section("a", "A") %}{% endcall %}`), /lead/);
});

test("decide: question, branches with optional text and steps, next line", () => {
  const html = render(`{% from "blocks.njk" import decide %}{{ decide(d) }}`, {
    d: { q: "Draw or take?", branches: [{ h: "Draw", p: "From the stock", steps: ["Look", "Keep"] }, { h: "Take" }], next: "Then…" },
  });
  assert.equal(count(html, 'class="br"'), 2);
  assert.equal(count(html, "<li>"), 2);
  assert.equal(count(html, 'class="bp"'), 1);
  assert.match(html, /<p class="dnext">Then…<\/p>/);
  assert.doesNotMatch(html, /dqs/);
});

test("decide: branch kind and note", () => {
  const html = render(`{% from "blocks.njk" import decide %}{{ decide(d) }}`, { d: { q: "Fits?", branches: [{ h: "Yes", kind: "yes" }, { h: "No", kind: "no", note: "Or pick up" }] } });
  assert.match(html, /<div class="br yes-br">/);
  assert.match(html, /<div class="br no-br">.*<p class="bp bnote">Or pick up<\/p>/);
});

test("chRows: badge rows, optional class and round badges", () => {
  const html = render(`{% from "blocks.njk" import chRows %}{{ chRows([["1", "<b>one</b>"], ["→", "two", "last"]], round=true) }}`);
  assert.equal(count(html, 'class="ch-badge round"'), 2);
  assert.match(html, /<li><span class="ch-badge round" aria-hidden="true">1<\/span><span><b>one<\/b><\/span><\/li>/);
  assert.match(html, /<li class="last">/);
});

test("cheat sheet lists: values, special cards, powers, trumps, legend, note", () => {
  const vals = render(`{% from "blocks.njk" import chVals %}{{ chVals([{ card: ["K", "♥♦"], value: "0", best: true }, { card: ["2–10"], value: "2–10" }, { card: ["★", "", "j"], value: "0" }]) }}`);
  assert.equal(count(vals, "<li"), 3);
  assert.match(vals, /<li class="best"><span class="ch-card r" aria-hidden="true">K<small>♥♦<\/small><\/span><b>0<\/b>/);
  assert.match(vals, /<span class="ch-card" aria-hidden="true">2–10<\/span>/);
  assert.match(vals, /<span class="ch-card j" aria-hidden="true">★<\/span>/);

  assert.match(render(`{% from "blocks.njk" import chVals %}{{ chVals([{ card: ["A", "♠"], value: "4" }], "inline") }}`), /^<div class="ch-honors" aria-hidden="true"> <span><span class="ch-card">A<small>♠<\/small><\/span><b>4<\/b><\/span> <\/div>$/);
  assert.match(render(`{% from "blocks.njk" import chVals %}{{ chVals([{ card: ["J", "♣"], value: "20" }], "tiles") }}`), /^<ul class="ch-pts" role="list"> <li><span class="ch-card" aria-hidden="true">J<small>♣<\/small><\/span><b>20<\/b><\/li> <\/ul>$/);

  const specials = render(`{% from "blocks.njk" import chSpecials %}{{ chSpecials(items) }}`, {
    items: [{ cards: [["2", "♣"]], text: "<b>Reset</b>", kind: "any" }, { cards: [["9", "♠"], ["9", "♥"], ["9", "♣"], ["9", "♦"]], text: "Burn", wide: true }],
  });
  assert.match(specials, /<li class="any"><span class="ch-card" aria-hidden="true">2<small>♣<\/small><\/span><span><b>Reset<\/b><\/span><\/li>/);
  assert.match(specials, /<li class="wide"><span class="ch-four" aria-hidden="true">/);

  const powers = render(`{% from "blocks.njk" import chPowers %}{{ chPowers([{ cards: [["7", "♣"], ["8", "♦"]], text: "Peek" }]) }}`);
  assert.equal(count(powers, 'class="ch-card'), 2);
  assert.match(powers, /<span class="ch-pair" aria-hidden="true">/);

  const trumps = render(`{% from "blocks.njk" import chTrumps %}{{ chTrumps([{ label: "Queens", cards: [["Q", "♣"], ["Q", "♠"]] }], "Trumps") }}`);
  assert.match(trumps, /<ul class="ch-trumps" role="list" aria-label="Trumps"> <li><b>Queens<\/b><span class="ch-run" aria-hidden="true">/);

  assert.match(render(`{% from "blocks.njk" import chLegend %}{{ chLegend([["Anytime", "any"], ["In order", "order"]]) }}`), /<p class="ch-legend"><span class="any">Anytime<\/span><span class="order">In order<\/span><\/p>/);
  assert.match(render(`{% from "blocks.njk" import chLegend, chNote %}{{ chLegend("<b>Σ</b> = sum") }}{{ chNote("note") }}`), /<p class="ch-legend"><b>Σ<\/b> = sum<\/p><p class="ch-note">note<\/p>/);
});

test("chBlock: heading and text, or more content as call block", () => {
  assert.match(render(`{% from "blocks.njk" import chBlock %}{{ chBlock("Deal", "5 each") }}`), /^<div class="ch-block"> <h3>Deal<\/h3> <p>5 each<\/p> <\/div>$/);
  assert.match(render(`{% from "blocks.njk" import chBlock %}{% call chBlock("Values") %}<ul></ul>{% endcall %}`), /<h3>Values<\/h3> <ul><\/ul>/);
});

test("specials: one card, overlapping cards, fan of four, tag, note, list, extra line", () => {
  const html = render(`{% from "figures.njk" import specials %}{{ specials(items, "Four of a kind burns") }}`, {
    items: [
      { cards: [["2", "♣"]], h: "Reset", p: "Anything goes", tag: { text: "Anytime", kind: "any" }, note: "Default: 2" },
      { cards: [["7", "♣"], ["8", "♦"]], h: "Peek", list: ["Own card"] },
      { cards: [["9", "♠"], ["9", "♥"], ["9", "♣"], ["9", "♦"]], h: "Burn" },
    ],
  });
  assert.equal(count(html, 'class="sp"'), 3);
  assert.match(html, /<span class="sp-tag any">Anytime<\/span>/);
  assert.match(html, /class="sp-default">Default: 2</);
  assert.match(html, /class="sp-cards"/);
  assert.match(html, /class="four"/);
  assert.match(html, /<ul class="sp-list"><li>Own card<\/li><\/ul>/);
  assert.match(html, /<p class="sp-extra">Four of a kind burns<\/p>/);
});

test("ruleCards, cardPoints, tariff", () => {
  const cards = render(`{% from "figures.njk" import ruleCards %}{{ ruleCards([{ card: ["7", "♥"], id: "7", h: "Seven", p: "Draw two" }]) }}`);
  assert.match(cards, /^<div class="rulecards two"> <div class="rulecard" id="card-7">/);
  assert.match(cards, /<h3>Seven<\/h3> <p>Draw two<\/p>/);

  const points = render(`{% from "figures.njk" import cardPoints %}{{ cardPoints([{ cards: [["A", "♠"]], value: "11" }], "xs", false) }}`);
  assert.match(points, /^<ul class="points" role="list"> <li><div class="card xs"><div class="c">A<span>♠<\/span><\/div><\/div><b>11<\/b><\/li> <\/ul>$/);
  const felt = render(`{% from "figures.njk" import cardPoints %}{{ cardPoints([{ cards: [["K", "♥"]], value: "0", best: true }], style="felt") }}`);
  assert.match(felt, /^<ul class="values felt" role="list"> <li class="best">.*<span>0<\/span><\/li> <\/ul>$/);
  const boxes = render(`{% from "figures.njk" import cardPoints %}{{ cardPoints(items, style="boxes") }}`, {
    items: [{ cards: [["★", "", "joker"]], value: "0", label: "Joker" }, { cards: [["J", "♣"], ["Q", "♥"]], value: "10", label: "Face cards" }],
  });
  assert.match(boxes, /<div class="card sm joker"><div class="c">★<span><\/span><\/div><\/div>/); // joker without the big suit
  assert.doesNotMatch(boxes.split("<li>")[1], /class="pip"/);
  assert.match(boxes, /<div class="v-pair">.*<\/div><b>10<\/b><span>Face cards<\/span>/);

  const table = render(`{% from "figures.njk" import tariff %}{{ tariff(["Game", "Points"], [["Sauspiel", "20"], ["Solo", "50"]]) }}`);
  assert.equal(count(table, '<th scope="col">'), 2);
  assert.equal(count(table, '<th scope="row">'), 2);
  assert.match(table, /<th scope="row">Solo<\/th><td>50<\/td>/);
});

test("trumpRows, hands, rolls, odds", () => {
  const trumps = render(`{% from "figures.njk" import trumpRows %}{{ trumpRows([{ label: "Queens", cards: [["Q", "♣"], ["Q", "♠"]] }], "Trump order") }}`);
  assert.match(trumps, /<div class="trumps" role="img" aria-label="Trump order">/);
  assert.match(trumps, /<p class="tp-label">Queens<\/p>/);

  const hands = render(`{% from "figures.njk" import hands %}{{ hands([{ h: "Strong", cards: [["A", "♣"]], p: "Play it" }], "Example hands") }}`);
  assert.match(hands, /<div class="hand"> <h3>Strong<\/h3> <div class="hand-cards" aria-hidden="true">/);

  const rolls = render(`{% from "figures.njk" import rolls %}{{ rolls([{ n: "1st", dice: [2, [5, "held"]] }], "Example") }}`);
  assert.match(rolls, /<p class="roll-n">1st<\/p>/);
  assert.match(rolls, /held/);

  const odds = render(`{% from "figures.njk" import odds %}{{ odds([{ dice: [[6, "held"], 0], goal: "a six", pct: "17 %" }]) }}`);
  assert.match(odds, /<span class="odds-goal">a six<\/span> <b class="odds-pct">17 %<\/b>/);
});

test("play frame: settings from playOptions, the game's table, game over, texts for the script", () => {
  const page = (playOptions) =>
    env
      .getTemplate("play.njk")
      .render({
        lang: { path: "/", t: { game: { back: "Rules", h1: "Play", sub: "x", easy: "Easy", normal: "Normal", hard: "Hard", you: "You" } } },
        playTable: '<div id="board"></div>',
        playOptions,
      })
      .replace(/\s+/g, " ");
  // sitehead.njk needs the whole site: an empty include stands in for it here.
  const loader = env.loaders[0];
  const original = loader.getSource.bind(loader);
  loader.getSource = (name) => (name === "sitehead.njk" ? { src: "", path: name, noCache: true } : original(name));
  try {
    const standard = page();
    assert.equal(count(standard, 'name="bots"'), 4);
    assert.match(standard, /name="bots" value="2" checked/);
    assert.match(standard, /name="level" value="normal" checked/);
    assert.match(standard, /<section id="table" class="js-only table" hidden> <div class="topbar">.*<div id="board"><\/div>/);
    assert.match(standard, /<section id="over"/);
    assert.match(standard, /id="play-levels">\["easy","normal"\]</);

    const custom = page({ bots: [1, 2], botsDefault: 1, levels: ["normal", "hard"], levelDefault: "hard" });
    assert.equal(count(custom, 'name="bots"'), 2);
    assert.match(custom, /name="bots" value="1" checked/);
    assert.match(custom, /value="hard" checked><span>Hard<\/span>/);

    const single = page({ levels: ["normal"] });
    assert.match(single, /<input type="hidden" name="level" value="normal">/);
    assert.equal(count(single, "<legend>"), 1); // only "bots", no level choice
  } finally {
    loader.getSource = original;
  }
});
