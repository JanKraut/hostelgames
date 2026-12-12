// Doppelkopf's practice quiz "Trump or not?": one card, is it a trump in a normal game?
// The questions come from the core (/assets/core/quiz-types.js), here only the trumps.
import { trumpQuiz } from "./core/quiz-types.js";

trumpQuiz({
  ranks: ["9", "10", "J", "Q", "K", "A"],
  // Normal game: 10 of hearts (Dulle), all queens, all jacks and all diamonds are trumps.
  trump: (rank, suit) =>
    rank === "10" && suit === "♥" ? "dulle" : rank === "Q" ? "queen" : rank === "J" ? "jack" : suit === "♦" ? "diamond" : null,
});
