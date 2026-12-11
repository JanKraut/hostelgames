// Tests for the building blocks of the game pages (includes/blocks.njk, figures.njk, play.njk), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import nunjucks from "nunjucks";
import * as view from "../lib/view.js";

const INCLUDES = fileURLToPath(new URL("../includes/", import.meta.url));
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(INCLUDES), { autoescape: true });
// The globals the core plugin gives every template (lib/view.js).
for (const [name, value] of Object.entries(view)) if (typeof value === "function") env.addGlobal(name, value);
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

  assert.match(render(`{% from "blocks.njk" import chLegend %}{{ chLegend([["Anytime", "any"], ["In order", "order"]]) }}`), /<p class="ch-legend tags"><span class="any">Anytime<\/span><span class="order">In order<\/span><\/p>/);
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

test("dealScene: hand fan with note, stacks, notes with arrows; swap adds the double arrow", () => {
  const deal = render(`{% from "figures.njk" import dealScene %}{{ dealScene(d, "Dealing") }}`, {
    d: { hand: [["back"], ["back"], ["back"]], handNote: "<b>Hand</b>", table: [["8", "♥"], ["10", "♣"], ["5", "♦"]], up: "up", down: "down" },
  });
  assert.match(deal, /^<div class="dealvis" role="img" aria-label="Dealing">/);
  assert.equal(count(deal, 'class="card sm back"'), 3 + 3);
  assert.equal(count(deal, 'class="stack"'), 3);
  assert.equal(count(deal, 'class="dv-arrow"'), 3);
  assert.doesNotMatch(deal, /dv-swap/);
  const swap = render(`{% from "figures.njk" import dealScene %}{{ dealScene(d, "Swap") }}`, {
    d: { hand: [["A", "♠", "gold"]], handNote: "h", swap: true, table: [["4", "♦", "gold"]], up: "up" },
  });
  assert.match(swap, /class="dv-swap"/);
  assert.equal(count(swap, "card r sm gold"), 1);
  assert.doesNotMatch(swap, /dv-down/);
});

test("phaseSteps: steps with arrows between them, three card layouts", () => {
  const html = render(`{% from "figures.njk" import phaseSteps %}{{ phaseSteps(items) }}`, {
    items: [{ cards: [["5", "♥"], ["9", "♠"]], layout: "fan", h: "1", p: "a" }, { cards: [["K", "♠"]], layout: "stacks", h: "2", p: "b" }, { cards: [["back"], ["back"]], layout: "backs", h: "3", p: "c" }],
  });
  assert.equal(count(html, 'class="pv-step"'), 3);
  assert.equal(count(html, 'class="pv-arrow"'), 2);
  assert.match(html, /pv-cards pv-fan/);
  assert.match(html, /<div class="pv-stack"><div class="card xs back"><\/div><div class="card xs"><div class="c">K<span>♠<\/span><\/div><\/div><\/div>/);
  assert.match(html, /pv-cards pv-backs/);
});

test("cardSquare: with piles (Cabo) or with notes above and below (Cambio)", () => {
  const cards = [["back"], ["back"], ["4", "♥", "gold"], ["9", "♠", "gold"]];
  const piles = render(`{% from "figures.njk" import cardSquare %}{{ cardSquare(sq, "Table") }}`, { sq: { piles: [{ card: ["back"], h: "Stock", p: "s" }], cards, h: "Peek", p: "p" } });
  assert.match(piles, /^<div class="tablevis"/);
  assert.equal(count(piles, 'class="tv-pile"'), 1);
  assert.match(piles, /<p class="tv-note tv-center"><b>Peek<\/b>p<\/p>/);
  const notes = render(`{% from "figures.njk" import cardSquare %}{{ cardSquare(sq, "Square") }}`, { sq: { cards, far: "far", near: "near" } });
  assert.match(notes, /^<div class="grid4vis".*<p class="g4-note g4-far">far<\/p> <div class="g4">.*<p class="g4-note g4-near">near<\/p>/);
  assert.equal(count(notes, 'class="card '), 4);
});

test("scoreRows and cardSum: scoring examples", () => {
  const rows = render(`{% from "figures.njk" import scoreRows %}{{ scoreRows(rows) }}`, {
    rows: [{ h: "Mia", p: " calls", cards: [["A", "♣"]], sum: "Sum 6", result: "0" }, { h: "Ben", cards: [["4", "♠"]], sum: "Sum 12", result: "12" }],
  });
  assert.equal(count(rows, 'class="sx-row"'), 2);
  assert.match(rows, /<p class="sx-name"><b>Ben<\/b><\/p>/);
  assert.match(rows, /<p class="sx-sum">Sum 6 → <b>0<\/b><\/p>/);
  const sum = render(`{% from "figures.njk" import cardSum %}{{ cardSum(items, "= 4 points", "Sum") }}`, { items: [{ card: ["A", "♦"], value: "1" }, { card: ["3", "♠"], value: "3" }] });
  assert.equal(count(sum, 'class="sum-op"'), 1);
  assert.match(sum, /<p class="sum-total">= 4 points<\/p>/);
});

test("drawPiles and playExample", () => {
  const piles = render(`{% from "figures.njk" import drawPiles %}{{ drawPiles(piles, "Table") }}`, { piles: [{ cards: [["back"], ["back"]], p: "Draw" }, { cards: [["9", "♠"]], p: "Open" }] });
  assert.match(piles, /^<div class="piles" role="img" aria-label="Table"> <div class="tb"> <div class="tb-pile"><div class="card sm back"><\/div><div class="card sm back"><\/div><\/div>/);
  const ex = render(`{% from "figures.njk" import playExample %}{{ playExample(ex) }}`, {
    ex: { h: "Example", alt: "alt", top: { label: "Top", card: ["9", "♠"] }, hand: { label: "Hand", cards: [["A", "♠", "gold"], ["Q", "♠"]] }, why: "Why" },
  });
  assert.match(ex, /^<figure class="playex"> <figcaption>Example<\/figcaption>/);
  assert.equal(count(ex, 'class="card sm'), 3);
});

test("check: row (default) and list", () => {
  const c = { q: "Fits?", top: { cards: [["9", "♠"]], p: "Top", alt: "Table" }, items: [{ ok: true, cards: [["K", "♠"]], p: "Same suit" }, { ok: false, cards: [["A", "♦"]], p: "No" }] };
  const row = render(`{% from "figures.njk" import check %}{{ check(c) }}`, { c });
  assert.match(row, /^<div class="check"> <p class="ck-q">Fits\?<\/p>/);
  assert.match(row, /<div class="ck ck-yes"> <div class="ck-cards" aria-hidden="true"><div class="card xs"><div class="c">K<span>♠<\/span><\/div><\/div><\/div> <p><b>✓<\/b> Same suit<\/p>/);
  assert.equal(count(row, 'class="ck ck-no"'), 1);
  const list = render(`{% from "figures.njk" import check %}{{ check(c, "list") }}`, { c });
  assert.match(list, /^<div class="beat"> <div class="bt-table"> <p class="bt-lbl">Top<\/p> <div class="bt-cards" role="img" aria-label="Table">/);
  assert.match(list, /<li class="ok">.*<li class="ko">/);
});

test("pointScale, handPoints and finesse", () => {
  const scale = render(`{% from "figures.njk" import pointScale %}{{ pointScale("Points", rows) }}`, { rows: [{ pts: "12+", label: "open" }] });
  assert.match(scale, /^<figure class="pointladder"> <figcaption>Points<\/figcaption> <ul class="ladder-rows"> <li><b>12\+<\/b><span>open<\/span><\/li>/);
  const hand = render(`{% from "figures.njk" import handPoints %}{{ handPoints(h) }}`, { h: { h: "Hand", alt: "alt", suits: [["♠", "A K", "7"], ["♥", "Q", "2"]], breakdown: "9", bid: "1♠", why: "w" } });
  assert.match(hand, /<span class="hx-suit">♠<\/span>.*<span class="hx-suit r">♥<\/span>/);
  const fin = render(`{% from "figures.njk" import finesse %}{{ finesse(f) }}`, {
    f: { h: "Finesse", alt: "alt", seats: [{ seat: "dummy", label: "Dummy", cards: [["4", "♠"]], step: "1" }, { seat: "opp", label: "Opp", cards: [["7", "♠"]] }], why: "w" },
  });
  assert.equal(count(fin, 'class="fn-pos fn-'), 2);
  assert.equal(count(fin, 'class="fn-step"'), 1);
});

test("rankLadder: named (default) and stairs", () => {
  const items = [{ icon: "👑", h: "King", p: "first" }, { icon: "🍑", h: "Last", p: "last" }];
  const named = render(`{% from "figures.njk" import rankLadder %}{{ rankLadder(items) }}`, { items });
  assert.match(named, /^<ol class="ladder"> <li class="ld ld1"> <span class="ld-icon" aria-hidden="true">👑<\/span> <span class="ld-name">King<\/span> <span class="ld-when">first<\/span> <\/li>/);
  assert.match(named, /class="ld ld2"/);
  const stairs = render(`{% from "figures.njk" import rankLadder %}{{ rankLadder(items, "stairs") }}`, { items });
  assert.match(stairs, /^<ol class="stairs"> <li><span class="st-icon" aria-hidden="true">👑<\/span><p>first<\/p><\/li>/);
});

test("swapCards: boxes (default) and rows", () => {
  const s = { from: ["🍑", "Asshole"], to: ["👑", "King"], give: { cards: [["A", "♠", "gold"]], p: "best" }, back: { cards: [["7", "♦"]], p: "any" } };
  const boxes = render(`{% from "figures.njk" import swapCards %}{{ swapCards(s, "Swap") }}`, { s });
  assert.equal(count(boxes, 'class="gv"'), 2);
  assert.match(boxes, /<p class="gv-who"><span aria-hidden="true">🍑<\/span> Asshole <span class="gv-arrow" aria-hidden="true">→<\/span> <span aria-hidden="true">👑<\/span> King<\/p>/);
  assert.match(boxes, /<span aria-hidden="true">👑<\/span> King <span class="gv-arrow"/);
  const rows = render(`{% from "figures.njk" import swapCards %}{{ swapCards(s, "Swap", "rows") }}`, { s });
  assert.match(rows, /^<div class="swaprows" role="img" aria-label="Swap"> <div class="sw-who"><span aria-hidden="true">🍑<\/span>Asshole<\/div>/);
  assert.match(rows, /<div class="sw-row back">/);
});

test("rolls: a roll with a target shows need, one die and the result", () => {
  const html = render(`{% from "figures.njk" import rolls %}{{ rolls(items, "Rolls") }}`, {
    items: [{ n: "Anna", need: "needs 3", die: 3, hit: true, res: "hit" }, { n: "Ben", need: "needs 1", die: 4, res: "miss" }, { n: "1st", dice: [2, 5] }],
  });
  assert.equal(count(html, 'class="roll target hit"'), 1);
  assert.equal(count(html, 'class="roll target"'), 1);
  assert.match(html, /<span class="roll-need">needs 3<\/span> <span class="die sm held" data-n="3">/);
  assert.match(html, /<div class="roll"><p class="roll-n">1st<\/p><span class="dicerow">/);
});
