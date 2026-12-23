# Sonderfälle

Erzeugt aus den `game.json`-Dateien (`npm run readme`, geprüft von `npm run check`), nicht von Hand ändern.

Regeln, Strategie, Kurzanleitung, Mehr, Varianten und „Ab 18“ eines Spiels entstehen aus seinem Inhalt in der `game.json`
(`sections`, `strategySections`, `quickstart`, `moreSections`, `variantsSections`, `adultsSections`, bei eigenen Seiten `<seite>Sections`; Aufbau: `packages/core/lib/content.js`). Was nicht aus den
Standard-Bausteinen entsteht, ist ein Sonderfall: `{ "figure": "<name>" }` in der `game.json` zeigt den Teil
`{name === "<name>" && …}` der Seitendatei des Spiels (`figures/<seite>.astro`). Ein Spiel ohne Sonderfälle auf einer
Seite hat keine Seitendatei.

| Spiel | Seite | Abschnitt | Sonderfall | Art | Datei |
| --- | --- | --- | --- | --- | --- |
| Asshole | Regeln | `#setup` | `decks` | eigenes HTML | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Regeln | `#how-to-play` | `check` | Core-Baustein `TopCardCheck` mit Daten des Spiels | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Regeln | `#how-to-play` | `trick` | eigenes HTML | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Regeln | `#scoring` | `rankLadder` | Core-Baustein `RankLadder` mit Daten des Spiels | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Regeln | `#swap` | `swapCards` | Core-Baustein `SwapCards` mit Daten des Spiels | [figures/rules.astro](../games/asshole/figures/rules.astro) |
| Asshole | Strategie | `#swap` | `swap` | eigenes HTML | [figures/strategy.astro](../games/asshole/figures/strategy.astro) |
| Asshole | Strategie | `#key-cards` | `keyCards` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/strategy.astro](../games/asshole/figures/strategy.astro) |
| Asshole | Kurzanleitung | – | `chRanks` | eigenes HTML | [figures/quickstart.astro](../games/asshole/figures/quickstart.astro) |
| Asshole | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/asshole/figures/quickstart.astro) |
| Blackjack | Regeln | `#values` | `values` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/blackjack/figures/rules.astro) |
| Blackjack | Regeln | `#values` | `hands` | Core-Baustein `ExampleHands` mit Daten des Spiels | [figures/rules.astro](../games/blackjack/figures/rules.astro) |
| Bridge | Regeln | `#setup` | `compass` | eigenes HTML | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Regeln | `#bidding` | `suits` | eigenes HTML | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Regeln | `#bidding` | `auctionWrap` | eigenes HTML | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Regeln | `#how-to-play` | `trick` | eigenes HTML | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Regeln | `#scoring` | `scoring` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/bridge/figures/rules.astro) |
| Bridge | Strategie | `#hand-eval` | `handEval` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/strategy.astro](../games/bridge/figures/strategy.astro) |
| Bridge | Strategie | `#hand-eval` | `pointScale` | Core-Baustein `PointScale` mit Daten des Spiels | [figures/strategy.astro](../games/bridge/figures/strategy.astro) |
| Bridge | Strategie | `#bidding-basics` | `handPoints` | Core-Baustein `HandPoints` mit Daten des Spiels | [figures/strategy.astro](../games/bridge/figures/strategy.astro) |
| Bridge | Strategie | `#declarer-play` | `finesse` | Core-Baustein `Finesse` mit Daten des Spiels | [figures/strategy.astro](../games/bridge/figures/strategy.astro) |
| Bridge | Kurzanleitung | – | `chSuits` | eigenes HTML | [figures/quickstart.astro](../games/bridge/figures/quickstart.astro) |
| Bridge | Kurzanleitung | – | `chVals` | eigenes HTML | [figures/quickstart.astro](../games/bridge/figures/quickstart.astro) |
| Bridge | Kurzanleitung | – | `chScore` | eigenes HTML | [figures/quickstart.astro](../games/bridge/figures/quickstart.astro) |
| Bridge | Kurzanleitung | – | `chRanks` | eigenes HTML | [figures/quickstart.astro](../games/bridge/figures/quickstart.astro) |
| Cabo | Regeln | `#setup` | `setup` | Core-Baustein `CardSquare` mit Daten des Spiels | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#values` | `values` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#how-to-play` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#how-to-play` | `row` | eigenes HTML | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#powers` | `specials` | eigenes HTML | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#scoring` | `scoreRows` | Core-Baustein `ScoreRows` mit Daten des Spiels | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Regeln | `#scoring` | `sheetCta` | Core-Baustein `ScoreSheetCta` mit Daten des Spiels | [figures/rules.astro](../games/cabo/figures/rules.astro) |
| Cabo | Strategie | `#memory` | `memvis` | eigenes HTML | [figures/strategy.astro](../games/cabo/figures/strategy.astro) |
| Cabo | Strategie | `#powers` | `specials` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/strategy.astro](../games/cabo/figures/strategy.astro) |
| Cabo | Kurzanleitung | – | `chVals` | Core-Baustein `CheatVals` mit Daten des Spiels | [figures/quickstart.astro](../games/cabo/figures/quickstart.astro) |
| Cabo | Kurzanleitung | – | `chPowers` | Core-Baustein `CheatPowers` mit Daten des Spiels | [figures/quickstart.astro](../games/cabo/figures/quickstart.astro) |
| Cabo | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/cabo/figures/quickstart.astro) |
| Cambio | Regeln | `#setup` | `setup` | Core-Baustein `CardSquare` mit Daten des Spiels | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#values` | `cardPoints` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#how-to-play` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#powers` | `specials` | eigenes HTML | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#stacking` | `stackvis` | eigenes HTML | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#scoring` | `cardSum` | Core-Baustein `CardSum` mit Daten des Spiels | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Regeln | `#scoring` | `sheetCta` | Core-Baustein `ScoreSheetCta` mit Daten des Spiels | [figures/rules.astro](../games/cambio/figures/rules.astro) |
| Cambio | Strategie | `#powers` | `specials` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/strategy.astro](../games/cambio/figures/strategy.astro) |
| Cambio | Strategie | `#stacking` | `crossvis` | eigenes HTML | [figures/strategy.astro](../games/cambio/figures/strategy.astro) |
| Cambio | Kurzanleitung | – | `chVals` | Core-Baustein `CheatVals` mit Daten des Spiels | [figures/quickstart.astro](../games/cambio/figures/quickstart.astro) |
| Cambio | Kurzanleitung | – | `chPowers` | Core-Baustein `CheatPowers` mit Daten des Spiels | [figures/quickstart.astro](../games/cambio/figures/quickstart.astro) |
| Cambio | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/cambio/figures/quickstart.astro) |
| Canasta | Regeln | `#card-values` | `values` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/canasta/figures/rules.astro) |
| Canasta | Regeln | `#melds` | `firstMeld` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/canasta/figures/rules.astro) |
| Canasta | Regeln | `#scoring` | `scoring` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/canasta/figures/rules.astro) |
| Categories | Regeln | `#ideas` | `ideas` | eigenes HTML | [figures/rules.astro](../games/categories/figures/rules.astro) |
| Doppelkopf | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#trumps` | `trumpRows` | eigenes HTML | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#trumps` | `plain` | eigenes HTML | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#points` | `points` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#teams` | `teams` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#how-to-play` | `trick` | eigenes HTML | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#announcements` | `announcements` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#solos` | `solos` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#scoring` | `scoring` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Regeln | `#scoring` | `scoring2` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/doppelkopf/figures/rules.astro) |
| Doppelkopf | Strategie | `#hand` | `hand` | Core-Baustein `ExampleHands` mit Daten des Spiels | [figures/strategy.astro](../games/doppelkopf/figures/strategy.astro) |
| Doppelkopf | Strategie | `#solo` | `solo` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/strategy.astro](../games/doppelkopf/figures/strategy.astro) |
| Doppelkopf | Kurzanleitung | – | `chTrumps` | Core-Baustein `CheatTrumps` mit Daten des Spiels | [figures/quickstart.astro](../games/doppelkopf/figures/quickstart.astro) |
| Doppelkopf | Kurzanleitung | – | `chVals` | Core-Baustein `CheatVals` mit Daten des Spiels | [figures/quickstart.astro](../games/doppelkopf/figures/quickstart.astro) |
| Doppelkopf | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/doppelkopf/figures/quickstart.astro) |
| Doppelkopf | Kurzanleitung | – | `chRows2` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/doppelkopf/figures/quickstart.astro) |
| Durak | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/durak/figures/rules.astro) |
| Durak | Regeln | `#how-to-play` | `check` | Core-Baustein `TopCardCheck` mit Daten des Spiels | [figures/rules.astro](../games/durak/figures/rules.astro) |
| Jule | Regeln | `#how-to-play` | `rolls` | Core-Baustein `DiceRolls` mit Daten des Spiels | [figures/rules.astro](../games/jule/figures/rules.astro) |
| Jule | Regeln | `#back` | `jsheet` | eigenes HTML | [figures/rules.astro](../games/jule/figures/rules.astro) |
| Jule | Regeln | `#silent` | `silent` | eigenes HTML | [figures/rules.astro](../games/jule/figures/rules.astro) |
| Jule | Strategie | `#odds` | `odds` | Core-Baustein `DiceOdds` mit Daten des Spiels | [figures/strategy.astro](../games/jule/figures/strategy.astro) |
| Jule | Kurzanleitung | – | `chPath` | eigenes HTML | [figures/quickstart.astro](../games/jule/figures/quickstart.astro) |
| Jule | Kurzanleitung | – | `chRule` | Core-Baustein `CheatRule` mit Daten des Spiels | [figures/quickstart.astro](../games/jule/figures/quickstart.astro) |
| King’s Cup | Regeln | `#cards` | `cards` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/kingscup/figures/rules.astro) |
| King’s Cup | Regeln | `#kings` | `kings` | eigenes HTML | [figures/rules.astro](../games/kingscup/figures/rules.astro) |
| King’s Cup | Regeln | `#safe` | `safe` | eigenes HTML | [figures/rules.astro](../games/kingscup/figures/rules.astro) |
| King’s Cup | Strategie | `#cards` | `cards` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/strategy.astro](../games/kingscup/figures/strategy.astro) |
| King’s Cup | Strategie | `#pace` | `notup` | eigenes HTML | [figures/strategy.astro](../games/kingscup/figures/strategy.astro) |
| King’s Cup | Kurzanleitung | – | `cards` | Core-Baustein `CheatSpecials` mit Daten des Spiels | [figures/quickstart.astro](../games/kingscup/figures/quickstart.astro) |
| King’s Cup | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/kingscup/figures/quickstart.astro) |
| King’s Cup | Kurzanleitung | – | `sheet` | eigenes HTML | [figures/quickstart.astro](../games/kingscup/figures/quickstart.astro) |
| Kniffel | Regeln | `#setup` | `sheetCta` | Core-Baustein `ScoreSheetCta` mit Daten des Spiels | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Regeln | `#how-to-play` | `rolls` | Core-Baustein `DiceRolls` mit Daten des Spiels | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Regeln | `#upper` | `upper` | eigenes HTML | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Regeln | `#upper` | `bonus` | eigenes HTML | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Regeln | `#lower` | `boxes` | eigenes HTML | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Regeln | `#scoring` | `sum` | eigenes HTML | [figures/rules.astro](../games/kniffel/figures/rules.astro) |
| Kniffel | Kurzanleitung | – | `chUpper` | eigenes HTML | [figures/quickstart.astro](../games/kniffel/figures/quickstart.astro) |
| Kniffel | Kurzanleitung | – | `chLower` | eigenes HTML | [figures/quickstart.astro](../games/kniffel/figures/quickstart.astro) |
| Kniffel | Strategie | `#bonus` | `par` | eigenes HTML | [figures/strategy.astro](../games/kniffel/figures/strategy.astro) |
| Kniffel | Strategie | `#keep` | `keep` | Core-Baustein `DiceOdds` mit Daten des Spiels | [figures/strategy.astro](../games/kniffel/figures/strategy.astro) |
| Kniffel | Strategie | `#strike` | `strikeOrder` | eigenes HTML | [figures/strategy.astro](../games/kniffel/figures/strategy.astro) |
| Liar’s Dice | Regeln | `#raise` | `raise` | eigenes HTML | [figures/rules.astro](../games/liarsdice/figures/rules.astro) |
| Liar’s Dice | Regeln | `#doubt` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/liarsdice/figures/rules.astro) |
| Liar’s Dice | Regeln | `#doubt` | `example` | eigenes HTML | [figures/rules.astro](../games/liarsdice/figures/rules.astro) |
| Liar’s Dice | Strategie | `#odds` | `odds` | eigenes HTML | [figures/strategy.astro](../games/liarsdice/figures/strategy.astro) |
| Liar’s Dice | Kurzanleitung | – | `bids` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/liarsdice/figures/quickstart.astro) |
| Mau-Mau | Regeln | `#setup` | `decks` | eigenes HTML | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Regeln | `#setup` | `drawPiles` | Core-Baustein `DrawPiles` mit Daten des Spiels | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Regeln | `#how-to-play` | `check` | Core-Baustein `TopCardCheck` mit Daten des Spiels | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Regeln | `#special` | `special` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Regeln | `#mau` | `calls` | eigenes HTML | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Regeln | `#scoring` | `scoring` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/maumau/figures/rules.astro) |
| Mau-Mau | Strategie | `#hand` | `hand` | Core-Baustein `ExampleMove` mit Daten des Spiels | [figures/strategy.astro](../games/maumau/figures/strategy.astro) |
| Mau-Mau | Strategie | `#specials` | `ruleCards` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/strategy.astro](../games/maumau/figures/strategy.astro) |
| Mau-Mau | Kurzanleitung | – | `chSpecials` | Core-Baustein `CheatSpecials` mit Daten des Spiels | [figures/quickstart.astro](../games/maumau/figures/quickstart.astro) |
| Mau-Mau | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/maumau/figures/quickstart.astro) |
| Mau-Mau | Kurzanleitung | – | `sc` | Core-Baustein `CheatVals` mit Daten des Spiels | [figures/quickstart.astro](../games/maumau/figures/quickstart.astro) |
| Mäxchen | Regeln | `#values` | `normal` | eigenes HTML | [figures/rules.astro](../games/maexchen/figures/rules.astro) |
| Mäxchen | Regeln | `#values` | `doubles` | eigenes HTML | [figures/rules.astro](../games/maexchen/figures/rules.astro) |
| Mäxchen | Regeln | `#values` | `maexchen` | eigenes HTML | [figures/rules.astro](../games/maexchen/figures/rules.astro) |
| Mäxchen | Regeln | `#how-to-play` | `throw` | eigenes HTML | [figures/rules.astro](../games/maexchen/figures/rules.astro) |
| Mäxchen | Regeln | `#doubt` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/maexchen/figures/rules.astro) |
| Mäxchen | Strategie | `#odds` | `odds` | Core-Baustein `DiceOdds` mit Daten des Spiels | [figures/strategy.astro](../games/maexchen/figures/strategy.astro) |
| Mäxchen | Kurzanleitung | – | `order` | eigenes HTML | [figures/quickstart.astro](../games/maexchen/figures/quickstart.astro) |
| Mäxchen Trinkspiel | Regeln | `#values` | `normal` | eigenes HTML | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Regeln | `#values` | `doubles` | eigenes HTML | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Regeln | `#values` | `maexchen` | eigenes HTML | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Regeln | `#how-to-play` | `throw` | eigenes HTML | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Regeln | `#doubt` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Regeln | `#safe` | `safe` | eigenes HTML | [figures/rules.astro](../games/maexchen-trinkspiel/figures/rules.astro) |
| Mäxchen Trinkspiel | Strategie | `#odds` | `odds` | Core-Baustein `DiceOdds` mit Daten des Spiels | [figures/strategy.astro](../games/maexchen-trinkspiel/figures/strategy.astro) |
| Mäxchen Trinkspiel | Kurzanleitung | – | `order` | eigenes HTML | [figures/quickstart.astro](../games/maexchen-trinkspiel/figures/quickstart.astro) |
| Never Have I Ever | Regeln | `#questions` | `questions` | eigenes HTML | [figures/rules.astro](../games/neverhaveiever/figures/rules.astro) |
| Never Have I Ever | Ab 18 | `#questions` | `questions` | eigenes HTML | [figures/adults.astro](../games/neverhaveiever/figures/adults.astro) |
| President | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/president/figures/rules.astro) |
| President | Regeln | `#how-to-play` | `combos` | eigenes HTML | [figures/rules.astro](../games/president/figures/rules.astro) |
| President | Regeln | `#how-to-play` | `check` | Core-Baustein `TopCardCheck` mit Daten des Spiels | [figures/rules.astro](../games/president/figures/rules.astro) |
| President | Regeln | `#scoring` | `rankLadder` | Core-Baustein `RankLadder` mit Daten des Spiels | [figures/rules.astro](../games/president/figures/rules.astro) |
| President | Regeln | `#swap` | `swap` | Core-Baustein `SwapCards` mit Daten des Spiels | [figures/rules.astro](../games/president/figures/rules.astro) |
| President | Strategie | `#swap` | `swap` | eigenes HTML | [figures/strategy.astro](../games/president/figures/strategy.astro) |
| President | Strategie | `#key-cards` | `keyCards` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/strategy.astro](../games/president/figures/strategy.astro) |
| President | Kurzanleitung | – | `chRanks` | eigenes HTML | [figures/quickstart.astro](../games/president/figures/quickstart.astro) |
| President | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/president/figures/quickstart.astro) |
| Ride the Bus | Regeln | `#pyramid` | `pyramid` | eigenes HTML | [figures/rules.astro](../games/ridethebus/figures/rules.astro) |
| Ride the Bus | Strategie | `#odds` | `odds` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/strategy.astro](../games/ridethebus/figures/strategy.astro) |
| Schafkopf | Regeln | `#setup` | `suits` | eigenes HTML | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#trumps` | `trumpRows` | eigenes HTML | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#trumps` | `ranks` | eigenes HTML | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#points` | `points` | Core-Baustein `CardPoints` mit Daten des Spiels | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#games` | `games` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#how-to-play` | `trick` | eigenes HTML | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#scoring` | `scoring` | Core-Baustein `ScoreTable` mit Daten des Spiels | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Regeln | `#scoring` | `sheetCta` | Core-Baustein `ScoreSheetCta` mit Daten des Spiels | [figures/rules.astro](../games/schafkopf/figures/rules.astro) |
| Schafkopf | Strategie | `#hand` | `hand` | Core-Baustein `ExampleHands` mit Daten des Spiels | [figures/strategy.astro](../games/schafkopf/figures/strategy.astro) |
| Schafkopf | Strategie | `#wenz-solo` | `wenzSolo` | Core-Baustein `RuleCards` mit Daten des Spiels | [figures/strategy.astro](../games/schafkopf/figures/strategy.astro) |
| Schafkopf | Kurzanleitung | – | `chTrumps` | Core-Baustein `CheatTrumps` mit Daten des Spiels | [figures/quickstart.astro](../games/schafkopf/figures/quickstart.astro) |
| Schafkopf | Kurzanleitung | – | `chVals` | Core-Baustein `CheatVals` mit Daten des Spiels | [figures/quickstart.astro](../games/schafkopf/figures/quickstart.astro) |
| Schafkopf | Kurzanleitung | – | `chRows` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/schafkopf/figures/quickstart.astro) |
| Schafkopf | Kurzanleitung | – | `chRows2` | Core-Baustein `CheatRows` mit Daten des Spiels | [figures/quickstart.astro](../games/schafkopf/figures/quickstart.astro) |
| Shithead | Regeln | `#setup` | `ranks` | eigenes HTML | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Regeln | `#setup` | `setup` | Core-Baustein `DealScene` mit Daten des Spiels | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Regeln | `#swap` | `swap` | Core-Baustein `DealScene` mit Daten des Spiels | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Regeln | `#how-to-play` | `decide` | Core-Baustein `DecisionTree` mit Daten des Spiels | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Regeln | `#special-cards` | `specials` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Regeln | `#scoring` | `scoring` | Core-Baustein `PhaseSteps` mit Daten des Spiels | [figures/rules.astro](../games/shithead/figures/rules.astro) |
| Shithead | Strategie | `#swap` | `swap` | eigenes HTML | [figures/strategy.astro](../games/shithead/figures/strategy.astro) |
| Shithead | Strategie | `#using-special-cards` | `usingSpecialCards` | Core-Baustein `SpecialCards` mit Daten des Spiels | [figures/strategy.astro](../games/shithead/figures/strategy.astro) |
| Shithead | Kurzanleitung | – | `chSpecials` | eigenes HTML | [figures/quickstart.astro](../games/shithead/figures/quickstart.astro) |
| Shithead | Kurzanleitung | – | `chRanks` | eigenes HTML | [figures/quickstart.astro](../games/shithead/figures/quickstart.astro) |
| White Elephant | Regeln | `#how-to-play` | `ways` | eigenes HTML | [figures/rules.astro](../games/whiteelephant/figures/rules.astro) |
| White Elephant | extras | `#story` | `story` | eigenes HTML | [figures/extras.astro](../games/whiteelephant/figures/extras.astro) |
| White Elephant | extras | `#missions` | `missions` | eigenes HTML | [figures/extras.astro](../games/whiteelephant/figures/extras.astro) |
| White Elephant | extras | `#bomb` | `bomb` | eigenes HTML | [figures/extras.astro](../games/whiteelephant/figures/extras.astro) |
| White Elephant | extras | `#bingo` | `bingo` | eigenes HTML | [figures/extras.astro](../games/whiteelephant/figures/extras.astro) |
| White Elephant | extras | `#award` | `award` | eigenes HTML | [figures/extras.astro](../games/whiteelephant/figures/extras.astro) |

## Eigenes HTML mit gleichem Namen in mehreren Spielen

Hinweis auf Teile, die vielleicht ein gemeinsamer Core-Baustein werden könnten (gleicher Name heißt nicht gleicher Inhalt).
Sonderfälle der Art „Core-Baustein mit Daten des Spiels“ sind schon gemeinsam; nur ihre Daten gehören dem Spiel.

- `decks`: Asshole, Mau-Mau
- `ranks`: Asshole, Bridge, Doppelkopf, Durak, President, Schafkopf, Shithead
- `trick`: Asshole, Bridge, Doppelkopf, Schafkopf
- `swap`: Asshole, President, Shithead
- `chRanks`: Asshole, Bridge, President, Shithead
- `suits`: Bridge, Schafkopf
- `specials`: Cabo, Cambio
- `trumpRows`: Doppelkopf, Schafkopf
- `safe`: King’s Cup, Mäxchen Trinkspiel
- `normal`: Mäxchen, Mäxchen Trinkspiel
- `doubles`: Mäxchen, Mäxchen Trinkspiel
- `maexchen`: Mäxchen, Mäxchen Trinkspiel
- `throw`: Mäxchen, Mäxchen Trinkspiel
- `order`: Mäxchen, Mäxchen Trinkspiel
