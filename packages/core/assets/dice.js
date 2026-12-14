// Shared dice utilities for browser tools (published as /assets/core/dice.js):
// cryptographically uniform dice rolls (crypto.getRandomValues), DOM die markup matching
// components/DiceFace.astro and 03-game-pieces.css, and reduced-motion-aware roll animation.

/** Pips 1–9 in the 3 × 3 grid of a die, row by row, for faces 1..6 (0 = open/unrolled die). */
export const PIPS = [[], [5], [3, 7], [3, 5, 7], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];

/** Uniform random whole number from 0 to n - 1 via crypto.getRandomValues (rejection sampling, no modulo bias). */
export function randomInt(n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`randomInt: n must be a positive integer (got ${n})`);
  if (n === 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % n;
}

/** Rolls one die with `sides` faces (default 6 → 1..6). */
export const rollDie = (sides = 6) => 1 + randomInt(sides);

/** Whether the user prefers reduced motion. */
export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Updates a `.die` element to show face `n` (1..6, or 0 for an open/unrolled dashed die). */
export function setDie(die, n) {
  const pips = PIPS[n] ?? [];
  die.dataset.n = String(n);
  die.classList.toggle("open", n === 0);
  die.replaceChildren(
    ...Array.from({ length: 9 }, (_, i) => {
      const pip = document.createElement("i");
      if (pips.includes(i + 1)) pip.className = "p";
      return pip;
    }),
  );
}

/** Creates a die element with the same markup as <DiceFace /> in core DiceFace.astro. */
export function makeDie(n, { size = "", extra = "", tag = "span" } = {}) {
  const die = document.createElement(tag);
  die.className = ["die", size, extra].filter(Boolean).join(" ");
  setDie(die, n);
  return die;
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Briefly animates the given `.die` elements through random faces before landing on `results`.
 * Skips animation immediately when prefers-reduced-motion is active.
 */
export async function animateDice(dice, results, { steps = 8, baseMs = 55, stepMs = 15, onStart, onDone } = {}) {
  if (!dice.length) return;
  if (reducedMotion() || steps <= 0) {
    dice.forEach((die, i) => setDie(die, results[i]));
    return;
  }
  onStart?.();
  for (let k = 0; k < steps; k++) {
    dice.forEach((die) => setDie(die, rollDie(6)));
    await wait(baseMs + k * stepMs);
  }
  dice.forEach((die, i) => setDie(die, results[i]));
  onDone?.();
}
