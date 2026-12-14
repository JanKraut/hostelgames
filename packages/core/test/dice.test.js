// Tests for shared browser & dice helpers (assets/dice.js, assets/browser.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { PIPS, randomInt, rollDie } from "../assets/dice.js";
import { createWakeLock, readJson, readStorage, writeJson, writeStorage } from "../assets/browser.js";

test("PIPS: 0 is empty and faces 1..6 have 1..6 pips inside 1..9", () => {
  assert.deepEqual(PIPS[0], []);
  for (let n = 1; n <= 6; n++) {
    assert.equal(PIPS[n].length, n);
    for (const pos of PIPS[n]) assert.ok(pos >= 1 && pos <= 9);
  }
});

test("randomInt and rollDie: valid bounds and error on invalid input", () => {
  assert.equal(randomInt(1), 0);
  for (let i = 0; i < 200; i++) {
    const v = randomInt(6);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 6);
    const d = rollDie();
    assert.ok(Number.isInteger(d) && d >= 1 && d <= 6);
  }
  assert.throws(() => randomInt(0), RangeError);
  assert.throws(() => randomInt(-3), RangeError);
  assert.throws(() => randomInt(2.5), RangeError);
});

test("storage helpers: safe fallback without localStorage and JSON round-trip with mock", () => {
  // Outside a browser localStorage is undefined: helpers fall back cleanly without throwing.
  assert.equal(readStorage("k", "fallback"), "fallback");
  assert.equal(writeStorage("k", "v"), false);
  assert.deepEqual(readJson("k", { ok: true }), { ok: true });
  assert.equal(writeJson("k", { a: 1 }), false);

  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
  };
  try {
    assert.equal(writeStorage("a", "hello"), true);
    assert.equal(readStorage("a"), "hello");
    assert.equal(readStorage("missing", "def"), "def");
    assert.equal(writeJson("obj", { count: 5, held: [true, false] }), true);
    assert.deepEqual(readJson("obj"), { count: 5, held: [true, false] });
    mem.set("broken", "{not-json");
    assert.deepEqual(readJson("broken", []), []);
  } finally {
    delete globalThis.localStorage;
  }
});

test("createWakeLock: safe no-op without navigator.wakeLock", () => {
  const lock = createWakeLock();
  assert.equal(lock.active(), false);
  lock.acquire();
  assert.equal(lock.active(), false);
  lock.release();
  assert.equal(lock.active(), false);
});
