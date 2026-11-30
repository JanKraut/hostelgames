// Doppelkopf rules, exactly as on the rules page, without any user interface.
// Runs in the browser and in Node (tests and simulations).
//
// Players 0–3 sit clockwise. A game: deal → Vorbehalt (everyone in turn) → 12 tricks → result.
// Cards: { id, rank: "9" | "10" | "J" | "Q" | "K" | "A", suit: "♣" | "♠" | "♥" | "♦" }, every card twice.

export const SUITS = ["♣", "♠", "♥", "♦"];
export const RANKS = ["9", "10", "J", "Q", "K", "A"];
export const EYES = { A: 11, 10: 10, K: 4, Q: 3, J: 2, 9: 0 };
/** Plain suits, low to high. Only the cards that are not trumps in a game count. */
const PLAIN_ORDER = ["9", "J", "Q", "K", "10", "A"];

/** Solos you can announce as a Vorbehalt. "♣" … "♦" = suit solo, "queens", "jacks", "none" = Fleischloser. */
export const SOLOS = ["queens", "jacks", "♣", "♠", "♥", "♦", "none"];
/** Announcement levels: 0 = Re/Kontra, 1 = Keine 90, 2 = Keine 60, 3 = Keine 30, 4 = Schwarz. */
export const LEVEL_LIMIT = [null, 90, 60, 30, 0];

export const key = (card) => card.rank + card.suit;
export const isRed = (card) => card.suit === "♥" || card.suit === "♦";
export const eyesOf = (cards) => cards.reduce((sum, card) => sum + EYES[card.rank], 0);

/** All 48 cards, every card twice (ids end in a / b). */
export function newPack() {
  const pack = [];
  for (const copy of ["a", "b"]) for (const suit of SUITS) for (const rank of RANKS) pack.push({ id: rank + suit + copy, rank, suit });
  return pack;
}

export function shuffle(cards, random = Math.random) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Trumps ----------

const QUEENS = SUITS.map((s) => "Q" + s);
const JACKS = SUITS.map((s) => "J" + s);

/** The trumps of a game from highest to lowest (keys like "10♥"). solo: null = normal game. */
export function trumpOrder(solo = null) {
  if (solo === "queens") return QUEENS;
  if (solo === "jacks") return JACKS;
  if (solo === "none") return [];
  const suit = solo ?? "♦";
  const ranks = suit === "♥" ? ["A", "K", "9"] : ["A", "10", "K", "9"];
  return ["10♥", ...QUEENS, ...JACKS, ...ranks.map((r) => r + suit)];
}

/** Cache per game type: key → strength, higher wins. Trumps above every plain card. */
const STRENGTH = new Map();
function strengths(solo) {
  const id = solo ?? "normal";
  if (!STRENGTH.has(id)) {
    const order = trumpOrder(solo);
    const map = new Map();
    order.forEach((k, i) => map.set(k, 100 + order.length - i));
    STRENGTH.set(id, map);
  }
  return STRENGTH.get(id);
}

/** The trump game of a state (solo type, or null for normal game, Hochzeit and silent solo). */
const soloOf = (state) => state.contract?.solo ?? null;

export const isTrump = (state, card) => strengths(soloOf(state)).has(key(card));
/** "T" for trumps, otherwise the suit. */
export const suitOf = (state, card) => (isTrump(state, card) ? "T" : card.suit);
export const power = (state, card) => strengths(soloOf(state)).get(key(card)) ?? PLAIN_ORDER.indexOf(card.rank);

/** Does card b beat card a, which is winning the trick right now? Equal cards: the first stays. */
export function beats(state, a, b) {
  const sa = suitOf(state, a);
  const sb = suitOf(state, b);
  if (sb === "T" && sa !== "T") return true;
  if (sb !== sa) return false;
  return power(state, b) > power(state, a);
}

export function trickWinner(state, trick) {
  let best = trick[0];
  for (const play of trick.slice(1)) if (beats(state, best.card, play.card)) best = play;
  return best.player;
}

// ---------- A new game ----------

/**
 * Deals a new game. dealer: seat of the dealer; the player to the left announces first and
 * (in a normal game) leads the first trick.
 */
export function createGame({ dealer = 3, random = Math.random, hands = null } = {}) {
  const cards = hands ?? chunk(shuffle(newPack(), random), 12);
  const first = (dealer + 1) % 4;
  return {
    dealer,
    players: cards.map((hand) => ({ hand: [...hand], won: [], tricks: 0 })),
    phase: "reserve",
    // Vorbehalt: everyone in turn, starting left of the dealer
    reserveOrder: [0, 1, 2, 3].map((i) => (first + i) % 4),
    reserve: [null, null, null, null],
    contract: null, // { type: "normal" | "wedding" | "solo" | "silent", solo, player }
    re: [], // the Re players (hidden in a normal game until shown)
    clarified: null, // Hochzeit: number of the trick that found the partner (or 3 = alone)
    announced: { re: -1, kontra: -1 }, // highest level each side has announced
    announcements: [], // { player, side, level } in order
    leader: first,
    turn: first,
    trick: [], // { player, card }
    tricks: [], // { plays: [{ player, card }], winner, eyes }
    result: null,
  };
}

function chunk(cards, size) {
  const out = [];
  for (let i = 0; i < cards.length; i += size) out.push(cards.slice(i, i + size));
  return out;
}

const clubQueens = (hand) => hand.filter((c) => c.rank === "Q" && c.suit === "♣").length;

/** Whose turn is it to say gesund or Vorbehalt? null when done. */
export const reserveTurn = (state) => (state.phase === "reserve" ? (state.reserveOrder.find((p) => state.reserve[p] === null) ?? null) : null);

/** Choices of a player in the Vorbehalt: "healthy", "wedding" (with both queens of clubs), "solo:<type>". */
export function reserveChoices(state, p) {
  const choices = ["healthy"];
  if (clubQueens(state.players[p].hand) === 2) choices.push("wedding");
  for (const solo of SOLOS) choices.push("solo:" + solo);
  return choices;
}

/** Answer in the Vorbehalt. The others only learn "gesund" or "Vorbehalt" until everyone has spoken. */
export function declare(state, p, choice) {
  if (reserveTurn(state) !== p) throw new Error(`not player ${p}'s turn to declare`);
  if (!reserveChoices(state, p).includes(choice)) throw new Error(`invalid choice ${choice}`);
  state.reserve[p] = choice;
  const events = [{ type: "declare", player: p, reserve: choice !== "healthy" }];
  if (reserveTurn(state) === null) events.push(...startPlay(state));
  return events;
}

/** Everyone has spoken: a solo beats a Hochzeit, with two solos the first one to speak plays. */
function startPlay(state) {
  const order = state.reserveOrder;
  const soloist = order.find((p) => state.reserve[p].startsWith("solo:"));
  const bride = order.find((p) => state.reserve[p] === "wedding");
  if (soloist !== undefined) {
    state.contract = { type: "solo", solo: state.reserve[soloist].slice(5), player: soloist };
    state.re = [soloist];
    state.leader = state.turn = soloist; // the soloist leads the first trick
  } else if (bride !== undefined) {
    state.contract = { type: "wedding", solo: null, player: bride };
    state.re = [bride];
  } else {
    const holders = [0, 1, 2, 3].filter((p) => clubQueens(state.players[p].hand) > 0);
    // Both queens of clubs and "gesund": a silent solo, nobody knows.
    state.contract = holders.length === 1 ? { type: "silent", solo: null, player: holders[0] } : { type: "normal", solo: null, player: null };
    state.re = holders;
  }
  state.phase = "play";
  return [{ type: "contract", contract: state.contract }];
}

// ---------- Parties ----------

export const sideOf = (state, p) => (state.re.includes(p) ? "re" : "kontra");
/** Solo, silent solo and a Hochzeit without partner: one against three, scored three times. */
export const isSolo = (state) => state.contract.type === "solo" || state.contract.type === "silent" || (state.contract.type === "wedding" && state.re.length === 1 && state.clarified !== null);

/** Does p know which side they are on? Not in a Hochzeit before the partner is found. */
const knowsSide = (state, p) => state.contract.type !== "wedding" || state.clarified !== null || p === state.contract.player;

/**
 * The next announcement p may make, or null. Re/Kontra as long as you hold 11 cards, every
 * further one a card later. In a Hochzeit, nobody announces before the partner is found, and the
 * deadlines move by the number of tricks it took.
 */
export function nextAnnouncement(state, p) {
  if (state.phase !== "play") return null;
  if (state.contract.type === "wedding" && state.clarified === null) return null;
  if (!knowsSide(state, p)) return null;
  const side = sideOf(state, p);
  const level = state.announced[side] + 1;
  if (level > 4) return null;
  const shift = state.contract.type === "wedding" ? state.clarified : 0;
  const cards = state.players[p].hand.length;
  // On your own turn, before you play, your hand still counts; afterwards one card less.
  return cards >= 11 - shift - level ? { side, level } : null;
}

export function announce(state, p) {
  const next = nextAnnouncement(state, p);
  if (!next) throw new Error(`player ${p} can't announce now`);
  state.announced[next.side] = next.level;
  state.announcements.push({ player: p, ...next });
  return [{ type: "announce", player: p, ...next }];
}

// ---------- Playing ----------

/** The cards p may play: follow the suit (trumps count as their own suit), otherwise anything. */
export function legalCards(state, p) {
  const hand = state.players[p].hand;
  if (!state.trick.length) return hand;
  const led = suitOf(state, state.trick[0].card);
  const follow = hand.filter((c) => suitOf(state, c) === led);
  return follow.length ? follow : hand;
}

export function playCard(state, p, id) {
  if (state.phase !== "play" || state.turn !== p) throw new Error(`not player ${p}'s turn`);
  const hand = state.players[p].hand;
  const card = hand.find((c) => c.id === id);
  if (!card || !legalCards(state, p).includes(card)) throw new Error(`player ${p} may not play ${id}`);
  hand.splice(hand.indexOf(card), 1);
  state.trick.push({ player: p, card });
  const events = [{ type: "play", player: p, card }];
  if (state.trick.length < 4) {
    state.turn = (p + 1) % 4;
    return events;
  }
  // The trick is complete.
  const winner = trickWinner(state, state.trick);
  const eyes = eyesOf(state.trick.map((t) => t.card));
  state.tricks.push({ plays: state.trick, winner, eyes });
  state.players[winner].won.push(...state.trick.map((t) => t.card));
  state.players[winner].tricks++;
  state.trick = [];
  state.leader = state.turn = winner;
  events.push({ type: "trick", player: winner, eyes, number: state.tricks.length });
  events.push(...clarifyWedding(state, winner));
  if (state.tricks.length === 12) {
    state.phase = "over";
    state.result = score(state);
    events.push({ type: "result", result: state.result });
  }
  return events;
}

/** Hochzeit: the first other player to win one of the first three tricks becomes the partner. */
function clarifyWedding(state, winner) {
  if (state.contract.type !== "wedding" || state.clarified !== null) return [];
  const n = state.tricks.length;
  if (winner !== state.contract.player) {
    state.re.push(winner);
    state.clarified = n;
    return [{ type: "partner", player: winner }];
  }
  if (n === 3) {
    state.clarified = 3;
    return [{ type: "alone", player: winner }];
  }
  return [];
}

// ---------- Result ----------

/**
 * Who has won, and how many points, following the tournament rules:
 * won 1, each level the losers stay below (90, 60, 30, schwarz) +1, Re or Kontra announced +2 each,
 * each further announcement +1, against the queens (Kontra wins a game with partners) +1,
 * extra points (Doppelkopf, Fuchs, Karlchen) in games with partners. Solo: three times for the soloist.
 */
export function score(state) {
  const sides = { re: { eyes: 0, tricks: 0, extra: [] }, kontra: { eyes: 0, tricks: 0, extra: [] } };
  for (const t of state.tricks) {
    const s = sides[sideOf(state, t.winner)];
    s.eyes += t.eyes;
    s.tricks++;
  }
  const solo = isSolo(state);
  if (!solo) addExtraPoints(state, sides);

  const other = { re: "kontra", kontra: "re" };
  const ann = state.announced;
  /** Did a side reach what it needed? */
  const reached = (side) => {
    const own = ann[side];
    const opp = ann[other[side]];
    const s = sides[side];
    const o = sides[other[side]];
    if (own >= 1) return own === 4 ? o.tricks === 0 : s.eyes > 240 - LEVEL_LIMIT[own];
    if (opp >= 1) return opp === 4 ? s.tricks > 0 : s.eyes >= LEVEL_LIMIT[opp];
    // Without further announcements: Re needs 121, Kontra 120 – unless only Kontra announced.
    const onlyKontra = ann.kontra === 0 && ann.re < 0;
    if (side === "re") return s.eyes >= (onlyKontra ? 120 : 121);
    return s.eyes >= (onlyKontra ? 121 : 120);
  };
  const winner = reached("re") ? "re" : reached("kontra") ? "kontra" : null;

  const lines = []; // { what, points } for the winning side
  if (winner) {
    const lost = sides[other[winner]];
    lines.push({ what: "won", points: 1 });
    if (lost.eyes < 90) lines.push({ what: "below90", points: 1 });
    if (lost.eyes < 60) lines.push({ what: "below60", points: 1 });
    if (lost.eyes < 30) lines.push({ what: "below30", points: 1 });
    if (lost.tricks === 0) lines.push({ what: "schwarz", points: 1 });
    for (const side of ["re", "kontra"]) {
      if (ann[side] >= 0) lines.push({ what: side === "re" ? "annRe" : "annKontra", points: 2 });
      for (let level = 1; level <= ann[side]; level++) lines.push({ what: "ann" + level, side, points: 1 });
    }
    if (winner === "kontra" && !solo) lines.push({ what: "againstQueens", points: 1 });
  }
  const base = lines.reduce((sum, l) => sum + l.points, 0);
  const extraRe = sides.re.extra.length - sides.kontra.extra.length;
  // Value for each Re player; Kontra gets the same in minus.
  const value = (winner === "re" ? base : winner === "kontra" ? -base : 0) + extraRe;
  const points = [0, 1, 2, 3].map((p) => {
    const re = state.re.includes(p);
    if (solo) return re ? 3 * value : -value;
    return re ? value : -value;
  });
  return { winner, solo, eyes: { re: sides.re.eyes, kontra: sides.kontra.eyes }, tricks: { re: sides.re.tricks, kontra: sides.kontra.tricks }, lines, extra: { re: sides.re.extra, kontra: sides.kontra.extra }, value, points };
}

/** Doppelkopf (a trick with 40 or more), Fuchs caught (the other side's ace of diamonds), Karlchen. */
function addExtraPoints(state, sides) {
  const foxTrump = isTrump(state, { rank: "A", suit: "♦" });
  state.tricks.forEach((t, i) => {
    const side = sideOf(state, t.winner);
    if (t.eyes >= 40) sides[side].extra.push({ what: "doppelkopf", player: t.winner });
    if (foxTrump) {
      for (const play of t.plays) {
        if (play.card.rank === "A" && play.card.suit === "♦" && sideOf(state, play.player) !== side) {
          sides[side].extra.push({ what: "fox", player: t.winner });
        }
      }
    }
    if (i === 11) {
      const win = t.plays.find((play) => play.player === t.winner).card;
      if (win.rank === "J" && win.suit === "♣") sides[side].extra.push({ what: "charlie", player: t.winner });
    }
  });
}
