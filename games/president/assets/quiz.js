// President's practice quiz "Can I play this?": what lies on top and what you want to play.
// The questions come from the core (/assets/core/quiz-types.js), here only the order of the cards.
import { beatQuiz } from "./core/quiz-types.js";

beatQuiz({ ranks: ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"] }); // low to high
