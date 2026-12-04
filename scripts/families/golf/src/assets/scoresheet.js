// Online-Block für __NAME__ (Seite scoresheet/): Rundenblock aus dem Core (./core/scoresheet-rounds.js).
// Pro Runde schreibt jeder die Summe seiner Karten auf; der Niedrigste gewinnt.
// TODO: an die Regeln anpassen (Spielerzahl, Grenze, Strafe für den Ansager, „genau 100 → 50“).
// Alle Einstellungen: Kommentar oben in packages/core/assets/scoresheet-rounds.js.

import { startSheet } from "./core/scoresheet.js";
import { cardRoundsRules } from "./core/scoresheet-rounds.js";

startSheet(cardRoundsRules({
  id: "__SLUG__",
  minPlayers: 2,
  maxPlayers: 6,
  defaultPlayers: 3,
  min: 0,
  max: 200,
  limit: 100,
  penalty: 10,
  callerZero: true,
  reset: false,
}));
