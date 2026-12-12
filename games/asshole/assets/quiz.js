// Asshole's practice quiz "Can I play this?": what lies on top and what you want to play.
// The questions come from the core (/assets/core/quiz-types.js), here only the order of the cards.
import { beatQuiz } from "./core/quiz-types.js";

beatQuiz({ ranks: ["7", "8", "9", "10", "J", "Q", "K", "A"] }); // low to high
