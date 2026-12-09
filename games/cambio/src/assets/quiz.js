// Cambio's practice quiz "Is that right?": one card and a claim about its points or its power.
// The questions come from the core (/assets/core/quiz-types.js), here only the points and powers.
import { claimQuiz, isRed } from "./core/quiz-types.js";

const POINTS = { A: 1, J: 10, Q: 10 };
const TEXTS = { A: "ace", J: "face", Q: "face" };
const POWERS = { 7: "peek", 8: "peek", 9: "spy", 10: "spy", J: "blind", Q: "blind" };

claimQuiz({
  // Red king −1, black king 10, number cards their number.
  points: (rank, suit) => (rank === "K" ? (isRed(suit) ? -1 : 10) : POINTS[rank] ?? Number(rank)),
  pointsText: (rank, suit) => (rank === "K" ? (isRed(suit) ? "redKing" : "blackKing") : TEXTS[rank] ?? "number"),
  // Only the black king may look and swap.
  power: (rank, suit) => (rank === "K" && !isRed(suit) ? "look" : POWERS[rank] ?? "none"),
  powers: ["peek", "spy", "blind", "look", "none"],
});
