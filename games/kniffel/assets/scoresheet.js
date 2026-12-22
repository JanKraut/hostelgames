// Online-Block für Kniffel (Seite scoresheet/). Die 13 Felder, Bonus und Eingabe stehen im Core
// (./core/scoresheet-dice.js, auch für Yahtzee), Speicher und Ansichten in ./core/scoresheet.js.

import { startSheet } from "./core/scoresheet.js";
import { diceRules } from "./core/scoresheet-dice.js";

startSheet(diceRules({ id: "kniffel" }));
