// The rules of Jule as pure functions: no screen, no timers, no randomness except roll().
// Way there: the numbers 1 to 6 in order; way back: 6 to 1 – twelve steps in all (step 0 = nothing yet,
// 6 = way there complete, 12 = way back complete = won). A roll only counts if it is exactly the number needed.
//
// Ways to play (the core frame calls them "levels", texts game.<variant>):
//   classic  one roll per turn
//   three    up to three rolls per turn, the turn ends with the first hit
//   streak   after a hit you roll again, as long as you keep hitting

export const STEPS = 12;
export const VARIANTS = ["classic", "three", "streak"];

/** The number a player on this step needs: 1…6 on the way there, then 6…1 on the way back. */
export const need = (step) => (step < 6 ? step + 1 : STEPS - step);

/** On the way back (the six numbers of the way there are all written down). */
export const isBack = (step) => step >= 6;

/** Numbers written down on the way there (0–6) and struck off on the way back (0–6). */
export const progress = (step) => ({ there: Math.min(step, 6), back: Math.max(step - 6, 0) });

/** Penalty points: the numbers still needed – not yet written down on the way there plus not yet
 *  struck off on the way back (0 steps = 42, the most; a winner has 0). */
export function penalty(step) {
  let points = 0;
  for (let s = step; s < STEPS; s++) points += need(s);
  return points;
}

/** One die: 1 to 6. */
export const roll = (random = Math.random) => 1 + Math.floor(random() * 6);

/** A new game: names[0] is you. The start player is drawn by lot (in real life: the highest roll begins). */
export function newGame(names, variant = "classic", random = Math.random) {
  return {
    variant: VARIANTS.includes(variant) ? variant : "classic",
    players: names.map((name) => ({ name, step: 0, rolls: 0 })),
    current: Math.floor(random() * names.length),
    tries: 0, // rolls in the current turn so far
    winner: null,
  };
}

/** Rolls a player may make in one turn without a hit. */
export const triesPerTurn = (variant) => (variant === "three" ? 3 : 1);

/**
 * Apply one roll of the current player. Changes the state and says what happened:
 * { player, die, needed, hit, turnaround (way there just completed), won, again (same player rolls again),
 *   triesLeft (rolls left in this turn after a miss) }.
 */
export function apply(state, die) {
  const player = state.current;
  const p = state.players[player];
  const needed = need(p.step);
  const hit = die === needed;
  p.rolls++;
  if (hit) p.step++;
  const won = p.step === STEPS;
  const turnaround = hit && p.step === 6;
  if (won) {
    state.winner = player;
    return { player, die, needed, hit, turnaround, won, again: false, triesLeft: 0 };
  }

  state.tries++;
  const max = triesPerTurn(state.variant);
  const again = state.variant === "streak" ? hit : !hit && state.tries < max;
  const triesLeft = !hit && state.variant === "three" ? max - state.tries : 0;
  if (!again) {
    state.current = (player + 1) % state.players.length;
    state.tries = 0;
  }
  return { player, die, needed, hit, turnaround, won, again, triesLeft };
}

/** Final order: winner first, then by how far each player got (ties: fewer rolls first). */
export function ranking(state) {
  return state.players
    .map((p, index) => ({ ...p, index, penalty: penalty(p.step) }))
    .sort((a, b) => (b.index === state.winner) - (a.index === state.winner) || b.step - a.step || a.rolls - b.rolls);
}
