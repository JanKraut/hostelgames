// Tests for the ready-made quiz questions (assets/quiz-types.js): the judges and the dealt questions.
import assert from "node:assert/strict";
import { test } from "node:test";
import { beatDeal, beatJudge, claimDeal, claimJudge, isRed, trumpJudge } from "../assets/quiz-types.js";

// A text for every key: text.lower → "lower".
const text = new Proxy({}, { get: (_, key) => String(key) });
const RANKS = ["7", "8", "9", "10", "J", "Q", "K", "A"];

test("beatJudge: same number of cards and a higher rank", () => {
  const judge = beatJudge(RANKS);
  const ask = (top, n1, mine, n2) => judge({ top: { rank: top, n: n1 }, mine: { rank: mine, n: n2 } }, text);
  assert.deepEqual(ask("9", 1, "J", 1), [true, "higher"]);
  assert.deepEqual(ask("9", 2, "A", 2), [true, "highest"]);
  assert.deepEqual(ask("J", 1, "10", 1), [false, "lower"]);
  assert.deepEqual(ask("J", 1, "J", 1), [false, "equal"]);
  assert.deepEqual(ask("A", 1, "K", 1), [false, "topHighest"]);
  assert.deepEqual(ask("9", 2, "A", 1), [false, "count"]);
});

test("beatDeal: every card only once, as many suits as cards", () => {
  for (let i = 0; i < 2000; i++) {
    const { top, mine } = beatDeal(RANKS);
    const cards = [top, mine].flatMap(({ rank, suits, n }) => (assert.equal(suits.length, n), suits.map((suit) => rank + suit)));
    assert.equal(new Set(cards).size, cards.length);
  }
});

const rules = {
  points: (rank, suit) => (rank === "K" ? (isRed(suit) ? -1 : 10) : { A: 1, J: 10, Q: 10 }[rank] ?? Number(rank)),
  pointsText: (rank, suit) => (rank === "K" ? (isRed(suit) ? "redKing" : "blackKing") : "number"),
  power: (rank) => ({ 7: "peek", 9: "spy" })[rank] ?? "none",
  powers: ["peek", "spy", "none"],
};

test("claimJudge: points and power of the card", () => {
  const judge = claimJudge(rules);
  assert.deepEqual(judge({ rank: "K", suit: "♥", kind: "points", n: -1 }, text), [true, "redKing"]);
  assert.deepEqual(judge({ rank: "K", suit: "♠", kind: "points", n: -1 }, text), [false, "blackKing"]);
  assert.deepEqual(judge({ rank: "5", suit: "♠", kind: "points", n: 5 }, { number: "{n} points" }), [true, "5 points"]);
  assert.deepEqual(judge({ rank: "7", suit: "♠", kind: "power", power: "spy" }, text), [false, "why_peek"]);
});

test("claimDeal: right and wrong claims of both kinds", () => {
  const judge = claimJudge(rules);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const question = claimDeal(rules);
    if (question.kind === "power") assert.ok(rules.powers.includes(question.power));
    seen.add(`${question.kind} ${judge(question, text)[0]}`);
  }
  assert.deepEqual([...seen].sort(), ["points false", "points true", "power false", "power true"]);
});

test("trumpJudge: the text of the trump, plain for all others", () => {
  const judge = trumpJudge((rank, suit) => (rank === "Q" ? "queen" : suit === "♦" ? "diamond" : null));
  assert.deepEqual(judge({ rank: "Q", suit: "♦" }, text), [true, "queen"]);
  assert.deepEqual(judge({ rank: "9", suit: "♦" }, text), [true, "diamond"]);
  assert.deepEqual(judge({ rank: "9", suit: "♥" }, text), [false, "plain"]);
});
