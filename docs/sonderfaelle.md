# Sonderfälle

Erzeugt aus den `game.json`-Dateien (`npm run readme`, geprüft von `npm run check`), nicht von Hand ändern.

Regeln, Strategie und Kurzanleitung eines Spiels entstehen aus seinem Inhalt in der `game.json`
(`sections`, `strategySections`, `quickstart`; Aufbau: `packages/core/lib/content.js`). Was nicht aus den
Standard-Bausteinen entsteht, ist ein Sonderfall: `{ "figure": "<name>" }` in der `game.json` ruft das Makro
`<name>` in der Seitendatei des Spiels auf. Ein Spiel ohne Sonderfälle auf einer Seite hat keine Seitendatei.

| Spiel | Seite | Abschnitt | Sonderfall | Art | Datei |
| --- | --- | --- | --- | --- | --- |
| Asshole | Regeln | `#setup` | `decks` | eigenes HTML | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Regeln | `#setup` | `ranks` | eigenes HTML | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Regeln | `#how-to-play` | `check` | Core-Baustein `check` mit Daten des Spiels | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Regeln | `#how-to-play` | `trick` | eigenes HTML | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Regeln | `#scoring` | `rankLadder` | Core-Baustein `rankLadder` mit Daten des Spiels | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Regeln | `#swap` | `swapCards` | Core-Baustein `swapCards` mit Daten des Spiels | [src/rules.njk](../games/asshole/src/rules.njk) |
| Asshole | Strategie | `#swap` | `swap` | eigenes HTML | [src/strategy.njk](../games/asshole/src/strategy.njk) |
| Asshole | Strategie | `#key-cards` | `keyCards` | Core-Baustein `specials` mit Daten des Spiels | [src/strategy.njk](../games/asshole/src/strategy.njk) |
| Asshole | Kurzanleitung | – | `chRanks` | eigenes HTML | [src/quickstart.njk](../games/asshole/src/quickstart.njk) |
| Asshole | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/asshole/src/quickstart.njk) |
| Bridge | Regeln | `#setup` | `compass` | eigenes HTML | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Regeln | `#setup` | `ranks` | eigenes HTML | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Regeln | `#bidding` | `suits` | eigenes HTML | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Regeln | `#bidding` | `auctionWrap` | eigenes HTML | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Regeln | `#how-to-play` | `trick` | eigenes HTML | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Regeln | `#scoring` | `scoring` | Core-Baustein `tariff` mit Daten des Spiels | [src/rules.njk](../games/bridge/src/rules.njk) |
| Bridge | Strategie | `#hand-eval` | `handEval` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/strategy.njk](../games/bridge/src/strategy.njk) |
| Bridge | Strategie | `#hand-eval` | `pointScale` | Core-Baustein `pointScale` mit Daten des Spiels | [src/strategy.njk](../games/bridge/src/strategy.njk) |
| Bridge | Strategie | `#bidding-basics` | `handPoints` | Core-Baustein `handPoints` mit Daten des Spiels | [src/strategy.njk](../games/bridge/src/strategy.njk) |
| Bridge | Strategie | `#declarer-play` | `finesse` | Core-Baustein `finesse` mit Daten des Spiels | [src/strategy.njk](../games/bridge/src/strategy.njk) |
| Bridge | Kurzanleitung | – | `chSuits` | eigenes HTML | [src/quickstart.njk](../games/bridge/src/quickstart.njk) |
| Bridge | Kurzanleitung | – | `chVals` | eigenes HTML | [src/quickstart.njk](../games/bridge/src/quickstart.njk) |
| Bridge | Kurzanleitung | – | `chScore` | eigenes HTML | [src/quickstart.njk](../games/bridge/src/quickstart.njk) |
| Bridge | Kurzanleitung | – | `chRanks` | eigenes HTML | [src/quickstart.njk](../games/bridge/src/quickstart.njk) |
| Cabo | Regeln | `#setup` | `setup` | Core-Baustein `cardSquare` mit Daten des Spiels | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#values` | `values` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#how-to-play` | `decide` | Core-Baustein `decide` mit Daten des Spiels | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#how-to-play` | `row` | eigenes HTML | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#powers` | `specials` | eigenes HTML | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#scoring` | `scoreRows` | Core-Baustein `scoreRows` mit Daten des Spiels | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Regeln | `#scoring` | `sheetCta` | Core-Baustein `sheetCta` mit Daten des Spiels | [src/rules.njk](../games/cabo/src/rules.njk) |
| Cabo | Strategie | `#memory` | `memvis` | eigenes HTML | [src/strategy.njk](../games/cabo/src/strategy.njk) |
| Cabo | Strategie | `#powers` | `specials` | Core-Baustein `specials` mit Daten des Spiels | [src/strategy.njk](../games/cabo/src/strategy.njk) |
| Cabo | Kurzanleitung | – | `chVals` | Core-Baustein `chVals` mit Daten des Spiels | [src/quickstart.njk](../games/cabo/src/quickstart.njk) |
| Cabo | Kurzanleitung | – | `chPowers` | Core-Baustein `chPowers` mit Daten des Spiels | [src/quickstart.njk](../games/cabo/src/quickstart.njk) |
| Cabo | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/cabo/src/quickstart.njk) |
| Cambio | Regeln | `#setup` | `setup` | Core-Baustein `cardSquare` mit Daten des Spiels | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#values` | `cardPoints` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#how-to-play` | `decide` | Core-Baustein `decide` mit Daten des Spiels | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#powers` | `specials` | eigenes HTML | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#stacking` | `stackvis` | eigenes HTML | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#scoring` | `cardSum` | Core-Baustein `cardSum` mit Daten des Spiels | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Regeln | `#scoring` | `sheetCta` | Core-Baustein `sheetCta` mit Daten des Spiels | [src/rules.njk](../games/cambio/src/rules.njk) |
| Cambio | Strategie | `#powers` | `specials` | Core-Baustein `specials` mit Daten des Spiels | [src/strategy.njk](../games/cambio/src/strategy.njk) |
| Cambio | Strategie | `#stacking` | `crossvis` | eigenes HTML | [src/strategy.njk](../games/cambio/src/strategy.njk) |
| Cambio | Kurzanleitung | – | `chVals` | Core-Baustein `chVals` mit Daten des Spiels | [src/quickstart.njk](../games/cambio/src/quickstart.njk) |
| Cambio | Kurzanleitung | – | `chPowers` | Core-Baustein `chPowers` mit Daten des Spiels | [src/quickstart.njk](../games/cambio/src/quickstart.njk) |
| Cambio | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/cambio/src/quickstart.njk) |
| Doppelkopf | Regeln | `#setup` | `ranks` | eigenes HTML | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#trumps` | `trumpRows` | eigenes HTML | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#trumps` | `plain` | eigenes HTML | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#points` | `points` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#teams` | `teams` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#how-to-play` | `trick` | eigenes HTML | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#announcements` | `announcements` | Core-Baustein `tariff` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#solos` | `solos` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#scoring` | `scoring` | Core-Baustein `tariff` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Regeln | `#scoring` | `scoring2` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/doppelkopf/src/rules.njk) |
| Doppelkopf | Strategie | `#hand` | `hand` | Core-Baustein `hands` mit Daten des Spiels | [src/strategy.njk](../games/doppelkopf/src/strategy.njk) |
| Doppelkopf | Strategie | `#solo` | `solo` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/strategy.njk](../games/doppelkopf/src/strategy.njk) |
| Doppelkopf | Kurzanleitung | – | `chTrumps` | Core-Baustein `chTrumps` mit Daten des Spiels | [src/quickstart.njk](../games/doppelkopf/src/quickstart.njk) |
| Doppelkopf | Kurzanleitung | – | `chVals` | Core-Baustein `chVals` mit Daten des Spiels | [src/quickstart.njk](../games/doppelkopf/src/quickstart.njk) |
| Doppelkopf | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/doppelkopf/src/quickstart.njk) |
| Doppelkopf | Kurzanleitung | – | `chRows2` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/doppelkopf/src/quickstart.njk) |
| Jule | Regeln | `#how-to-play` | `rolls` | Core-Baustein `rolls` mit Daten des Spiels | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Regeln | `#back` | `jsheet` | eigenes HTML | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Regeln | `#silent` | `silent` | eigenes HTML | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Strategie | `#odds` | `odds` | Core-Baustein `odds` mit Daten des Spiels | [src/strategy.njk](../games/jule/src/strategy.njk) |
| Jule | Kurzanleitung | – | `chPath` | eigenes HTML | [src/quickstart.njk](../games/jule/src/quickstart.njk) |
| Jule | Kurzanleitung | – | `chRule` | Core-Baustein `chRule` mit Daten des Spiels | [src/quickstart.njk](../games/jule/src/quickstart.njk) |
| King’s Cup | Regeln | `#cards` | `cards` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/kingscup/src/rules.njk) |
| King’s Cup | Regeln | `#kings` | `kings` | eigenes HTML | [src/rules.njk](../games/kingscup/src/rules.njk) |
| King’s Cup | Regeln | `#safe` | `safe` | eigenes HTML | [src/rules.njk](../games/kingscup/src/rules.njk) |
| King’s Cup | Strategie | `#cards` | `cards` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/strategy.njk](../games/kingscup/src/strategy.njk) |
| King’s Cup | Strategie | `#pace` | `notup` | eigenes HTML | [src/strategy.njk](../games/kingscup/src/strategy.njk) |
| King’s Cup | Kurzanleitung | – | `cards` | Core-Baustein `chSpecials` mit Daten des Spiels | [src/quickstart.njk](../games/kingscup/src/quickstart.njk) |
| King’s Cup | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/kingscup/src/quickstart.njk) |
| King’s Cup | Kurzanleitung | – | `sheet` | eigenes HTML | [src/quickstart.njk](../games/kingscup/src/quickstart.njk) |
| Kniffel | Regeln | `#setup` | `sheetCta` | Core-Baustein `sheetCta` mit Daten des Spiels | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Regeln | `#how-to-play` | `rolls` | Core-Baustein `rolls` mit Daten des Spiels | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Regeln | `#upper` | `upper` | eigenes HTML | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Regeln | `#upper` | `bonus` | eigenes HTML | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Regeln | `#lower` | `boxes` | eigenes HTML | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Regeln | `#scoring` | `sum` | eigenes HTML | [src/rules.njk](../games/kniffel/src/rules.njk) |
| Kniffel | Strategie | `#bonus` | `par` | eigenes HTML | [src/strategy.njk](../games/kniffel/src/strategy.njk) |
| Kniffel | Strategie | `#keep` | `keep` | Core-Baustein `odds` mit Daten des Spiels | [src/strategy.njk](../games/kniffel/src/strategy.njk) |
| Kniffel | Strategie | `#strike` | `strikeOrder` | eigenes HTML | [src/strategy.njk](../games/kniffel/src/strategy.njk) |
| Kniffel | Kurzanleitung | – | `chUpper` | eigenes HTML | [src/quickstart.njk](../games/kniffel/src/quickstart.njk) |
| Kniffel | Kurzanleitung | – | `chLower` | eigenes HTML | [src/quickstart.njk](../games/kniffel/src/quickstart.njk) |
| Mau-Mau | Regeln | `#setup` | `decks` | eigenes HTML | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Regeln | `#setup` | `drawPiles` | Core-Baustein `drawPiles` mit Daten des Spiels | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Regeln | `#how-to-play` | `check` | Core-Baustein `check` mit Daten des Spiels | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Regeln | `#special` | `special` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Regeln | `#mau` | `calls` | eigenes HTML | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Regeln | `#scoring` | `scoring` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/rules.njk](../games/maumau/src/rules.njk) |
| Mau-Mau | Strategie | `#hand` | `hand` | Core-Baustein `playExample` mit Daten des Spiels | [src/strategy.njk](../games/maumau/src/strategy.njk) |
| Mau-Mau | Strategie | `#specials` | `ruleCards` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/strategy.njk](../games/maumau/src/strategy.njk) |
| Mau-Mau | Kurzanleitung | – | `chSpecials` | Core-Baustein `chSpecials` mit Daten des Spiels | [src/quickstart.njk](../games/maumau/src/quickstart.njk) |
| Mau-Mau | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/maumau/src/quickstart.njk) |
| Mau-Mau | Kurzanleitung | – | `sc` | Core-Baustein `chVals` mit Daten des Spiels | [src/quickstart.njk](../games/maumau/src/quickstart.njk) |
| President | Regeln | `#setup` | `ranks` | eigenes HTML | [src/rules.njk](../games/president/src/rules.njk) |
| President | Regeln | `#how-to-play` | `combos` | eigenes HTML | [src/rules.njk](../games/president/src/rules.njk) |
| President | Regeln | `#how-to-play` | `check` | Core-Baustein `check` mit Daten des Spiels | [src/rules.njk](../games/president/src/rules.njk) |
| President | Regeln | `#scoring` | `rankLadder` | Core-Baustein `rankLadder` mit Daten des Spiels | [src/rules.njk](../games/president/src/rules.njk) |
| President | Regeln | `#swap` | `swap` | Core-Baustein `swapCards` mit Daten des Spiels | [src/rules.njk](../games/president/src/rules.njk) |
| President | Strategie | `#swap` | `swap` | eigenes HTML | [src/strategy.njk](../games/president/src/strategy.njk) |
| President | Strategie | `#key-cards` | `keyCards` | Core-Baustein `specials` mit Daten des Spiels | [src/strategy.njk](../games/president/src/strategy.njk) |
| President | Kurzanleitung | – | `chRanks` | eigenes HTML | [src/quickstart.njk](../games/president/src/quickstart.njk) |
| President | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/president/src/quickstart.njk) |
| Schafkopf | Regeln | `#setup` | `suits` | eigenes HTML | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#trumps` | `trumpRows` | eigenes HTML | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#trumps` | `ranks` | eigenes HTML | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#points` | `points` | Core-Baustein `cardPoints` mit Daten des Spiels | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#games` | `games` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#how-to-play` | `trick` | eigenes HTML | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#scoring` | `scoring` | Core-Baustein `tariff` mit Daten des Spiels | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Regeln | `#scoring` | `sheetCta` | Core-Baustein `sheetCta` mit Daten des Spiels | [src/rules.njk](../games/schafkopf/src/rules.njk) |
| Schafkopf | Strategie | `#hand` | `hand` | Core-Baustein `hands` mit Daten des Spiels | [src/strategy.njk](../games/schafkopf/src/strategy.njk) |
| Schafkopf | Strategie | `#wenz-solo` | `wenzSolo` | Core-Baustein `ruleCards` mit Daten des Spiels | [src/strategy.njk](../games/schafkopf/src/strategy.njk) |
| Schafkopf | Kurzanleitung | – | `chTrumps` | Core-Baustein `chTrumps` mit Daten des Spiels | [src/quickstart.njk](../games/schafkopf/src/quickstart.njk) |
| Schafkopf | Kurzanleitung | – | `chVals` | Core-Baustein `chVals` mit Daten des Spiels | [src/quickstart.njk](../games/schafkopf/src/quickstart.njk) |
| Schafkopf | Kurzanleitung | – | `chRows` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/schafkopf/src/quickstart.njk) |
| Schafkopf | Kurzanleitung | – | `chRows2` | Core-Baustein `chRows` mit Daten des Spiels | [src/quickstart.njk](../games/schafkopf/src/quickstart.njk) |
| Shithead | Regeln | `#setup` | `ranks` | eigenes HTML | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Regeln | `#setup` | `setup` | Core-Baustein `dealScene` mit Daten des Spiels | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Regeln | `#swap` | `swap` | Core-Baustein `dealScene` mit Daten des Spiels | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Regeln | `#how-to-play` | `decide` | Core-Baustein `decide` mit Daten des Spiels | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Regeln | `#special-cards` | `specials` | Core-Baustein `specials` mit Daten des Spiels | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Regeln | `#scoring` | `scoring` | Core-Baustein `phaseSteps` mit Daten des Spiels | [src/rules.njk](../games/shithead/src/rules.njk) |
| Shithead | Strategie | `#swap` | `swap` | eigenes HTML | [src/strategy.njk](../games/shithead/src/strategy.njk) |
| Shithead | Strategie | `#using-special-cards` | `usingSpecialCards` | Core-Baustein `specials` mit Daten des Spiels | [src/strategy.njk](../games/shithead/src/strategy.njk) |
| Shithead | Kurzanleitung | – | `chSpecials` | eigenes HTML | [src/quickstart.njk](../games/shithead/src/quickstart.njk) |
| Shithead | Kurzanleitung | – | `chRanks` | eigenes HTML | [src/quickstart.njk](../games/shithead/src/quickstart.njk) |

## Eigenes HTML mit gleichem Namen in mehreren Spielen

Hinweis auf Teile, die vielleicht ein gemeinsamer Core-Baustein werden könnten (gleicher Name heißt nicht gleicher Inhalt).
Sonderfälle der Art „Core-Baustein mit Daten des Spiels“ sind schon gemeinsam; nur ihre Daten gehören dem Spiel.

- `decks`: Asshole, Mau-Mau
- `ranks`: Asshole, Bridge, Doppelkopf, President, Schafkopf, Shithead
- `trick`: Asshole, Bridge, Doppelkopf, Schafkopf
- `swap`: Asshole, President, Shithead
- `chRanks`: Asshole, Bridge, President, Shithead
- `suits`: Bridge, Schafkopf
- `specials`: Cabo, Cambio
- `trumpRows`: Doppelkopf, Schafkopf
