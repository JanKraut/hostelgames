// The computer players. They only use what a player at the table can know: their own cards,
// the cards already played and what was said (Vorbehalt, announcements).
//
// easy:   gesund (Hochzeit with both queens of clubs), never announces, plays a random legal card.
// normal: plays the strategy page: solos with a strong hand, Re/Kontra with a good hand, aces
//         first, Re pulls trumps, Kontra plays plain suits, smears to a partner who is sure to
//         win, takes tricks with points as cheaply as possible, saves the Fuchs.

import * as E from "./engine.js";

const pick = (list, random) => list[Math.floor(random() * list.length)];
const count = (cards, test) => cards.filter(test).length;

// ---------- Vorbehalt ----------

export function chooseReserve(state, p, level, random = Math.random) {
  const hand = state.players[p].hand;
  const choices = E.reserveChoices(state, p);
  if (level === "easy") return choices.includes("wedding") ? "wedding" : "healthy";

  const aces = (trumpSuit) => count(hand, (c) => c.rank === "A" && c.suit !== trumpSuit);
  const queens = count(hand, (c) => c.rank === "Q");
  const jacks = count(hand, (c) => c.rank === "J");
  if (queens >= 6 || (queens >= 5 && aces() >= 3)) return "solo:queens";
  if (jacks >= 6 || (jacks >= 5 && aces() >= 3)) return "solo:jacks";
  // Suit solo: lots of trumps, several of them high (Dulle, queen of clubs or spades).
  // Thresholds from simulations against normal bots: below them a solo loses more than it wins.
  for (const suit of E.SUITS) {
    const order = E.trumpOrder(suit);
    const trumps = count(hand, (c) => order.includes(E.key(c)));
    const high = count(hand, (c) => order.indexOf(E.key(c)) >= 0 && order.indexOf(E.key(c)) <= 2);
    const a = aces(suit);
    if ((trumps >= 11 && high >= 2) || (trumps >= 10 && (high >= 4 || (high >= 3 && a >= 2))) || (trumps >= 9 && high >= 4 && a >= 2)) return "solo:" + suit;
  }
  return choices.includes("wedding") ? "wedding" : "healthy";
}

// ---------- What a player knows ----------

/** All cards p has not seen yet: not in their hand, not played. */
function unseen(state, p) {
  const gone = new Set(state.players[p].hand.map((c) => c.id));
  for (const t of state.tricks) for (const play of t.plays) gone.add(play.card.id);
  for (const play of state.trick) gone.add(play.card.id);
  return E.newPack().filter((c) => !gone.has(c.id));
}

/**
 * The side of player q as far as p can know it: "re", "kontra" or null.
 * Public: solo, Hochzeit, announcements, queens of clubs played. Private: p's own cards.
 */
export function knownSide(state, p, q) {
  const c = state.contract;
  if (p === q && (c.type !== "wedding" || state.clarified !== null || p === c.player)) return E.sideOf(state, q);
  if (c.type === "solo" || c.type === "wedding") {
    if (c.type === "wedding" && state.clarified === null) return q === c.player ? "re" : null;
    return E.sideOf(state, q);
  }
  // Normal game (or a silent solo that looks like one).
  const mine = E.sideOf(state, p);
  const myQueens = count(state.players[p].hand, isClubQueen) + playedBy(state, p).filter(isClubQueen).length;
  if (myQueens === 2) return q === p ? "re" : "kontra";
  const re = new Set();
  const kontra = new Set();
  if (mine === "re") re.add(p);
  else kontra.add(p);
  for (const a of state.announcements) (a.side === "re" ? re : kontra).add(a.player);
  for (let x = 0; x < 4; x++) {
    const shown = playedBy(state, x).filter(isClubQueen).length;
    if (shown) re.add(x);
    if (shown === 2) for (let y = 0; y < 4; y++) if (y !== x) kontra.add(y); // a silent solo
  }
  // Two players on one side: the others are on the other side.
  if (re.size >= 2) for (let x = 0; x < 4; x++) if (!re.has(x)) kontra.add(x);
  if (kontra.size >= 2 && re.size < 2) for (let x = 0; x < 4; x++) if (!kontra.has(x)) re.add(x);
  if (re.has(q)) return "re";
  if (kontra.has(q)) return "kontra";
  return null;
}

const isClubQueen = (c) => c.rank === "Q" && c.suit === "♣";
const playedBy = (state, p) => [...state.tricks.flatMap((t) => t.plays), ...state.trick].filter((play) => play.player === p).map((play) => play.card);

const partnerOf = (state, p, q) => {
  const a = knownSide(state, p, p);
  const b = knownSide(state, p, q);
  return a && b ? a === b : null;
};

// ---------- Announcements ----------

/** Re or Kontra with a good hand, at the first chance; Keine 90 with a very strong one. */
export function chooseAnnounce(state, p, level) {
  if (level === "easy") return false;
  const next = E.nextAnnouncement(state, p);
  if (!next || next.level > 1) return false;
  const hand = state.players[p].hand;
  const trumps = count(hand, (c) => E.isTrump(state, c));
  const order = E.trumpOrder(state.contract.solo);
  const high = count(hand, (c) => order.indexOf(E.key(c)) >= 0 && order.indexOf(E.key(c)) <= 2);
  const aces = count(hand, (c) => c.rank === "A" && !E.isTrump(state, c));
  if (E.isSolo(state) && E.sideOf(state, p) === "re") {
    // The soloist: Re right away with a strong hand.
    return next.level === 0 ? trumps + aces >= 9 : trumps >= 9 && high >= 3;
  }
  if (next.level === 1) return trumps >= 10 && high >= 4;
  if (next.side === "re") return (trumps >= 7 && high >= 2) || trumps >= 8 || (trumps >= 6 && high >= 2 && aces >= 2);
  return (trumps >= 8 && high >= 3) || (trumps >= 7 && high >= 3 && aces >= 2);
}

// ---------- Playing a card ----------

export function chooseCard(state, p, level, random = Math.random) {
  const legal = E.legalCards(state, p);
  if (legal.length === 1) return legal[0].id;
  if (level === "easy") return pick(legal, random).id;
  return (state.trick.length ? follow(state, p, legal) : lead(state, p, legal)).id;
}

/** Can anybody still beat this card (from what p hasn't seen)? */
const safe = (state, p, card) => !unseen(state, p).some((c) => E.beats(state, card, c));

/** How much a card is worth keeping: points, and trumps by their strength. */
const keep = (state, card) => E.EYES[card.rank] + (E.isTrump(state, card) ? 4 + E.power(state, card) / 3 : 0);
const cheapest = (state, cards) => [...cards].sort((a, b) => keep(state, a) - keep(state, b))[0];

function lead(state, p, hand) {
  const trumps = hand.filter((c) => E.isTrump(state, c));
  const plain = hand.filter((c) => !E.isTrump(state, c));
  const side = knownSide(state, p, p);
  const solo = E.isSolo(state) && side === "re";
  const othersHaveTrumps = unseen(state, p).some((c) => E.isTrump(state, c));
  const strongest = [...trumps].sort((a, b) => E.power(state, b) - E.power(state, a));

  // The soloist pulls trumps first, as long as the others may still have some.
  if (solo && trumps.length && othersHaveTrumps) {
    if (safe(state, p, strongest[0]) || trumps.length >= 4) return strongest[0];
  }
  // An ace in a suit nobody has led yet usually wins.
  const ledSuits = new Set(state.tricks.map((t) => E.suitOf(state, t.plays[0].card)));
  const aces = plain.filter((c) => c.rank === "A" && !ledSuits.has(c.suit));
  if (aces.length) {
    // The shortest suit first: the others still have cards of it.
    return aces.sort((a, b) => count(plain, (c) => c.suit === a.suit) - count(plain, (c) => c.suit === b.suit))[0];
  }
  // A card nobody can beat any more.
  const winners = hand.filter((c) => safe(state, p, c) && (E.isTrump(state, c) ? othersHaveTrumps : true));
  if (winners.length && (side === "re" || solo)) return cheapest(state, winners);
  // Re with many trumps pulls trumps, Kontra plays plain suits.
  if (side === "re" && trumps.length >= 5 && othersHaveTrumps) {
    return safe(state, p, strongest[0]) ? strongest[0] : cheapest(state, trumps);
  }
  if (plain.length) {
    // Lowest card of the longest plain suit, never a lone 10.
    const bySuit = (s) => plain.filter((c) => c.suit === s);
    const suits = [...new Set(plain.map((c) => c.suit))].sort((a, b) => bySuit(b).length - bySuit(a).length);
    for (const s of suits) {
      const low = cheapest(state, bySuit(s));
      if (low.rank !== "10" || bySuit(s).length > 1) return low;
    }
    return cheapest(state, plain);
  }
  return cheapest(state, hand);
}

function follow(state, p, legal) {
  const trick = state.trick;
  const winner = E.trickWinner(state, trick);
  const best = trick.find((t) => t.player === winner).card;
  const last = trick.length === 3;
  const eyes = E.eyesOf(trick.map((t) => t.card));
  const partnerWins = partnerOf(state, p, winner);
  // Is the partner sure to win? Only if p is last, or nobody can beat the card any more.
  const partnerSure = partnerWins === true && (last || safe(state, p, best));

  if (partnerSure) {
    // Smear: the most points that aren't a high trump.
    const smear = [...legal].sort((a, b) => smearValue(state, b) - smearValue(state, a));
    return smear[0];
  }
  const winning = legal.filter((c) => E.beats(state, best, c));
  if (winning.length && partnerWins !== true) {
    // Take the trick when it has points or p is last; as cheaply as possible.
    const sure = winning.filter((c) => last || safe(state, p, c));
    if (sure.length && (eyes >= 10 || last || isFox(sure[0]))) return cheapest(state, sure);
    if (last) return cheapest(state, winning);
    // In front of others: a high trump that can still be beaten is often lost.
    if (eyes >= 14) return cheapest(state, winning.filter((c) => !isFox(c)).length ? winning.filter((c) => !isFox(c)) : winning);
  }
  // Can't or won't win: give as little as possible, never the Fuchs.
  return [...legal].sort((a, b) => keep(state, a) + (isFox(a) ? 20 : 0) - (keep(state, b) + (isFox(b) ? 20 : 0)))[0];
}

const isFox = (c) => c.rank === "A" && c.suit === "♦";
const smearValue = (state, c) => E.EYES[c.rank] + (isFox(c) ? 5 : 0) - (E.isTrump(state, c) && !isFox(c) && c.rank !== "10" ? E.power(state, c) / 2 : 0) - (E.key(c) === "10♥" ? 30 : 0);
