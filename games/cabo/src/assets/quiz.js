// Cabo's practice quiz "Is that right?": one card and a claim about its points or its power.
// The questions come from the core (/assets/core/quiz-types.js), here only the points and powers.
import { claimQuiz, isRed } from "./core/quiz-types.js";

const POINTS = { A: 1, J: 11, Q: 12 };
const TEXTS = { A: "ace", J: "jack", Q: "queen" };
const POWERS = { 7: "peek", 8: "peek", 9: "spy", 10: "spy", J: "swap", Q: "swap" };

claimQuiz({
  // Red king 0, black king 13, number cards their number.
  points: (rank, suit) => (rank === "K" ? (isRed(suit) ? 0 : 13) : POINTS[rank] ?? Number(rank)),
  pointsText: (rank, suit) => (rank === "K" ? (isRed(suit) ? "redKing" : "blackKing") : TEXTS[rank] ?? "number"),
  power: (rank) => POWERS[rank] ?? "none",
  powers: ["peek", "spy", "swap", "none"],
});
