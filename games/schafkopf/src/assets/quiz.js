// Schafkopf's practice quiz "Trump or not?": one card, is it a trump in the Sauspiel?
// The questions come from the core (/assets/core/quiz-types.js), here only the trumps.
// Rank letters come from the rules page (_includes/quiz-data.njk: de O/U, en Q/J).
import { quizData } from "./core/quiz.js";
import { trumpQuiz } from "./core/quiz-types.js";

trumpQuiz({
  ranks: ["7", "8", "9", "10", "U", "O", "K", "A"],
  letters: quizData(), // { O, U, K, A } in the language of the page
  // Sauspiel: all Ober, all Unter and all hearts are trumps.
  trump: (rank, suit) => (rank === "O" ? "ober" : rank === "U" ? "unter" : suit === "♥" ? "heart" : null),
});
