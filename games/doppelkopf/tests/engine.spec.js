// Rules of the game engine and the bots, tested without a browser.
import { test, expect } from "@playwright/test";
import * as E from "../src/assets/game/engine.js";
import { chooseReserve, chooseAnnounce, chooseCard, knownSide } from "../src/assets/game/bots.js";

/** "10♥" → card (copy a), "10♥'" → copy b */
const c = (text) => {
  const copy = text.endsWith("'") ? "b" : "a";
  const t = text.replace("'", "");
  return { id: t + copy, rank: t.slice(0, -1), suit: t.slice(-1) };
};
const cards = (text) => text.split(" ").map(c);
const normal = { contract: { type: "normal", solo: null } };
const solo = (type) => ({ contract: { type: "solo", solo: type } });

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** A finished normal game for scoring: tricks as [winner, eyes] (no extra points unless asked). */
function finished({ re = [0, 1], tricks, announced = { re: -1, kontra: -1 }, type = "normal", soloType = null }) {
  return {
    contract: { type, solo: soloType, player: re[0] },
    re,
    clarified: null,
    announced,
    tricks: tricks.map(([winner, eyes]) => ({ winner, eyes, plays: [0, 1, 2, 3].map((p) => ({ player: p, card: c("9♣") })) })),
  };
}
/** Spreads eyes over 12 tricks: Re (player 0) gets reEyes in reTricks tricks, Kontra (player 2) the rest. */
function split(reEyes, reTricks = 6) {
  const out = [];
  const share = (eyes, n, who) => {
    for (let i = 0; i < n; i++) out.push([who, Math.floor(eyes / n) + (i < eyes % n ? 1 : 0)]);
  };
  share(reEyes, reTricks, 0);
  share(240 - reEyes, 12 - reTricks, 2);
  return out;
}

test.describe("cards and trumps", () => {
  test("48 cards, every card twice, 240 card points", () => {
    const pack = E.newPack();
    expect(pack).toHaveLength(48);
    expect(new Set(pack.map((x) => x.id)).size).toBe(48);
    expect(new Set(pack.map(E.key)).size).toBe(24);
    expect(E.eyesOf(pack)).toBe(240);
  });

  test("26 trumps in a normal game, from the Dulle down to the 9 of diamonds", () => {
    expect(E.trumpOrder()).toEqual(["10♥", "Q♣", "Q♠", "Q♥", "Q♦", "J♣", "J♠", "J♥", "J♦", "A♦", "10♦", "K♦", "9♦"]);
    expect(E.newPack().filter((x) => E.isTrump(normal, x))).toHaveLength(26);
  });

  test("solos: queens, jacks, a suit, or no trumps at all", () => {
    expect(E.trumpOrder("queens")).toEqual(["Q♣", "Q♠", "Q♥", "Q♦"]);
    expect(E.trumpOrder("jacks")).toEqual(["J♣", "J♠", "J♥", "J♦"]);
    expect(E.trumpOrder("♥").slice(-3)).toEqual(["A♥", "K♥", "9♥"]);
    expect(E.trumpOrder("♣").slice(-4)).toEqual(["A♣", "10♣", "K♣", "9♣"]);
    expect(E.trumpOrder("none")).toEqual([]);
    // In a queen solo the 10 of hearts is a plain card again, between ace and king.
    expect(E.isTrump(solo("queens"), c("10♥"))).toBe(false);
    expect(E.beats(solo("queens"), c("K♥"), c("10♥"))).toBe(true);
  });

  test("the first of two identical cards wins", () => {
    expect(E.beats(normal, c("10♥"), c("10♥'"))).toBe(false);
    const trick = [
      { player: 0, card: c("10♥") },
      { player: 1, card: c("Q♣") },
      { player: 2, card: c("10♥'") },
      { player: 3, card: c("9♦") },
    ];
    expect(E.trickWinner(normal, trick)).toBe(0);
  });

  test("any trump beats a plain ace; a card of another suit never wins", () => {
    expect(E.beats(normal, c("A♠"), c("9♦"))).toBe(true);
    expect(E.beats(normal, c("A♠"), c("A♣"))).toBe(false);
    expect(E.beats(normal, c("K♠"), c("10♠"))).toBe(true);
  });

  test("follow suit: queens and jacks are trumps, not their suit", () => {
    const state = E.createGame({ hands: [cards("Q♣ A♣ 9♦ K♠ A♠ 10♠ 9♠ K♥ 9♥ A♥ 10♣ K♣"), [], [], []] });
    state.contract = normal.contract;
    state.phase = "play";
    state.turn = 0;
    state.trick = [{ player: 3, card: c("9♣") }];
    expect(E.legalCards(state, 0).map(E.key).sort()).toEqual(["10♣", "A♣", "K♣"]);
    state.trick = [{ player: 3, card: c("J♥") }];
    expect(E.legalCards(state, 0).map(E.key).sort()).toEqual(["9♦", "Q♣"]);
  });
});

test.describe("Vorbehalt, Hochzeit and announcements", () => {
  const hands = () => [
    cards("Q♣ Q♣' 10♥ A♦ J♣ K♠ A♠ 9♠ A♥ 9♥ A♣ 10♣"),
    cards("Q♠ Q♥ J♦ 10♦ K♦ 9♦ K♠' 10♠ 9♠' K♥ K♣ 9♣"),
    cards("10♥' Q♠' Q♥' J♠ J♥ A♦' K♦' 10♠' A♠' A♥' K♥' 9♦'"),
    cards("Q♦ Q♦' J♣' J♠' J♥' J♦' 10♦' 9♦' 9♥' A♣' 10♣' K♣'"),
  ];

  test("everyone gesund: the queens of clubs decide; both with one player is a silent solo", () => {
    const state = E.createGame({ dealer: 3, hands: hands() });
    for (const p of [0, 1, 2, 3]) E.declare(state, p, "healthy");
    expect(state.contract.type).toBe("silent");
    expect(state.re).toEqual([0]);
    expect(E.isSolo(state)).toBe(true);
  });

  test("a solo beats a Hochzeit, and the soloist leads", () => {
    const state = E.createGame({ dealer: 3, hands: hands() });
    E.declare(state, 0, "wedding");
    E.declare(state, 1, "healthy");
    E.declare(state, 2, "solo:jacks");
    E.declare(state, 3, "solo:queens");
    expect(state.contract).toEqual({ type: "solo", solo: "jacks", player: 2 });
    expect(state.turn).toBe(2);
  });

  test("Hochzeit: whoever takes the first trick of another player becomes the partner", () => {
    const state = E.createGame({ dealer: 3, hands: hands() });
    E.declare(state, 0, "wedding");
    for (const p of [1, 2, 3]) E.declare(state, p, "healthy");
    expect(E.nextAnnouncement(state, 0)).toBeNull(); // not before the partner is found
    // Trick 1: the bride leads the ace of clubs, player 2 has no clubs and trumps.
    E.playCard(state, 0, "A♣a");
    E.playCard(state, 1, "K♣a");
    E.playCard(state, 2, "Q♠b");
    const events = E.playCard(state, 3, "10♣b");
    expect(events.find((e) => e.type === "partner").player).toBe(2);
    expect(state.re.sort()).toEqual([0, 2]);
    expect(state.clarified).toBe(1);
    // Deadlines move by one trick: Re/Kontra while you hold 10 cards.
    expect(E.nextAnnouncement(state, 1)).toEqual({ side: "kontra", level: 0 });
  });

  test("Re or Kontra while you hold 11 cards, every further announcement one card later", () => {
    const state = E.createGame({ dealer: 3, hands: hands() });
    E.declare(state, 0, "healthy");
    E.declare(state, 1, "healthy");
    E.declare(state, 2, "healthy");
    E.declare(state, 3, "healthy");
    expect(E.nextAnnouncement(state, 1)).toEqual({ side: "kontra", level: 0 });
    state.players[1].hand.length = 10;
    expect(E.nextAnnouncement(state, 1)).toBeNull();
    state.players[1].hand.length = 11;
    E.announce(state, 1);
    expect(state.announced.kontra).toBe(0);
    // Keine 90 while you hold 10 cards, Keine 60 with 9 …
    expect(E.nextAnnouncement(state, 1)).toEqual({ side: "kontra", level: 1 });
    state.players[1].hand.length = 9;
    expect(E.nextAnnouncement(state, 1)).toBeNull();
  });
});

test.describe("scoring", () => {
  test("the example from the rules page: Re announced, Kontra 85, Fuchs caught = 5", () => {
    const state = finished({ tricks: split(155), announced: { re: 0, kontra: -1 } });
    // Re catches Kontra's ace of diamonds.
    state.tricks[0].plays[2].card = c("A♦");
    const r = E.score(state);
    expect(r.winner).toBe("re");
    expect(r.lines.map((l) => l.what)).toEqual(["won", "below90", "annRe"]);
    expect(r.extra.re.map((x) => x.what)).toEqual(["fox"]);
    expect(r.points).toEqual([5, 5, -5, -5]);
  });

  test("120 to 120: Kontra wins, plus a point against the queens", () => {
    const r = E.score(finished({ tricks: split(120) }));
    expect(r.winner).toBe("kontra");
    expect(r.lines.map((l) => l.what)).toEqual(["won", "againstQueens"]);
    expect(r.points).toEqual([-2, -2, 2, 2]);
  });

  test("only Kontra announced: Re wins with 120", () => {
    const r = E.score(finished({ tricks: split(120), announced: { re: -1, kontra: 0 } }));
    expect(r.winner).toBe("re");
    expect(r.value).toBe(3); // won 1 + Kontra announced 2
  });

  test("Keine 90 missed: Re loses with 140, Kontra wins with 100", () => {
    const r = E.score(finished({ tricks: split(140), announced: { re: 1, kontra: -1 } }));
    expect(r.winner).toBe("kontra");
    // won 1, Re announced 2, Keine 90 announced 1, against the queens 1
    expect(r.value).toBe(-5);
  });

  test("Schwarz: every level counts", () => {
    const r = E.score(finished({ tricks: split(240, 12) }));
    expect(r.lines.map((l) => l.what)).toEqual(["won", "below90", "below60", "below30", "schwarz"]);
    expect(r.value).toBe(5);
  });

  test("a solo counts three times for the soloist, no extra points", () => {
    const state = finished({ re: [0], tricks: split(130), type: "solo", soloType: "queens" });
    state.tricks[0].plays[2].card = c("A♦");
    const r = E.score(state);
    expect(r.solo).toBe(true);
    expect(r.extra.re).toEqual([]);
    expect(r.points).toEqual([3, -1, -1, -1]);
  });

  test("Doppelkopf and Karlchen", () => {
    const tricks = split(130);
    tricks[0][1] = 41; // a trick with 41 card points
    const state = finished({ tricks });
    state.tricks[11].winner = 0; // last trick to Re, won with the jack of clubs
    state.tricks[11].plays[0].card = c("J♣");
    state.tricks[11].plays[1].card = c("9♦");
    const r = E.score(state);
    expect(r.extra.re.map((x) => x.what).sort()).toEqual(["charlie", "doppelkopf"]);
  });
});

test.describe("simulations", () => {
  /** Plays a complete game between bots. */
  function playGame(levels, random, dealer) {
    const state = E.createGame({ dealer, random });
    while (state.phase === "reserve") {
      const p = E.reserveTurn(state);
      E.declare(state, p, chooseReserve(state, p, levels[p], random));
    }
    while (state.phase === "play") {
      const p = state.turn;
      if (chooseAnnounce(state, p, levels[p])) E.announce(state, p);
      E.playCard(state, p, chooseCard(state, p, levels[p], random));
    }
    return state;
  }

  test("600 games: legal moves only, 240 card points, points add up to zero", () => {
    const random = seeded(42);
    for (let i = 0; i < 600; i++) {
      const state = playGame(["normal", "easy", "normal", "easy"], random, i % 4);
      const r = state.result;
      expect(r.eyes.re + r.eyes.kontra).toBe(240);
      expect(r.points.reduce((a, b) => a + b, 0)).toBe(0);
      expect(state.players.every((p) => p.hand.length === 0)).toBe(true);
    }
  });

  test("normal bots beat easy bots", () => {
    const random = seeded(7);
    const total = [0, 0, 0, 0];
    for (let i = 0; i < 800; i++) playGame(["normal", "easy", "normal", "easy"], random, i % 4).result.points.forEach((v, p) => (total[p] += v));
    expect(total[0] + total[2]).toBeGreaterThan(total[1] + total[3] + 200);
  });

  test("bots only know what they can see", () => {
    const random = seeded(3);
    for (let i = 0; i < 200; i++) {
      const state = E.createGame({ dealer: 3, random });
      for (const p of [0, 1, 2, 3]) E.declare(state, p, "healthy");
      if (state.contract.type !== "normal") continue;
      // Before any card: a Re player doesn't know the other Re, a Kontra player knows no one.
      const kontra = [0, 1, 2, 3].find((p) => !state.re.includes(p));
      for (const q of [0, 1, 2, 3]) if (q !== kontra) expect(knownSide(state, kontra, q)).toBeNull();
      // Whatever a bot knows is true.
      while (state.phase === "play") {
        for (const p of [0, 1, 2, 3]) for (const q of [0, 1, 2, 3]) {
          const side = knownSide(state, p, q);
          if (side) expect(side).toBe(E.sideOf(state, q));
        }
        E.playCard(state, state.turn, chooseCard(state, state.turn, "normal", random));
      }
    }
  });
});
