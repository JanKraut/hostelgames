// Online score sheet for Yahtzee (hub page "yahtzeeSheet"): the 13 boxes of the core's dice score sheet
// plus the Yahtzee bonus. Saved only in this browser (hostelgames:yahtzee:scoresheet).

import { startSheet } from "./core/scoresheet.js";
import { diceRules } from "./core/scoresheet-dice.js";

startSheet(diceRules({ id: "yahtzee", extraBonus: 100 }));
