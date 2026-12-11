# Sonderfälle

Erzeugt aus den `game.json`-Dateien (`npm run readme`, geprüft von `npm run check`), nicht von Hand ändern.

Regeln, Strategie und Kurzanleitung eines Spiels entstehen aus seinem Inhalt in der `game.json`
(`sections`, `strategySections`, `quickstart`; Aufbau: `packages/core/lib/content.js`). Was nicht aus den
Standard-Bausteinen entsteht, ist ein Sonderfall: `{ "figure": "<name>" }` in der `game.json` ruft das Makro
`<name>` in der Seitendatei des Spiels auf. Ein Spiel ohne Sonderfälle auf einer Seite hat keine Seitendatei.

| Spiel | Seite | Abschnitt | Sonderfall | Art | Datei |
| --- | --- | --- | --- | --- | --- |
| Jule | Regeln | `#how-to-play` | `rolls` | Core-Baustein `rolls` mit Daten des Spiels | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Regeln | `#back` | `jsheet` | eigenes HTML | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Regeln | `#silent` | `silent` | eigenes HTML | [src/rules.njk](../games/jule/src/rules.njk) |
| Jule | Strategie | `#odds` | `odds` | eigenes HTML | [src/strategy.njk](../games/jule/src/strategy.njk) |
| Jule | Kurzanleitung | – | `chPath` | eigenes HTML | [src/quickstart.njk](../games/jule/src/quickstart.njk) |
| Jule | Kurzanleitung | – | `chRule` | Core-Baustein `chRule` mit Daten des Spiels | [src/quickstart.njk](../games/jule/src/quickstart.njk) |

## Eigenes HTML mit gleichem Namen in mehreren Spielen

Hinweis auf Teile, die vielleicht ein gemeinsamer Core-Baustein werden könnten (gleicher Name heißt nicht gleicher Inhalt).
Sonderfälle der Art „Core-Baustein mit Daten des Spiels“ sind schon gemeinsam; nur ihre Daten gehören dem Spiel.

– keine –

## Noch nicht aus Daten gebaut

Diese Seiten sind noch ganze Seitendateien:

- Asshole (Regeln)
- Asshole (Strategie)
- Asshole (Kurzanleitung)
- Bridge (Regeln)
- Bridge (Strategie)
- Bridge (Kurzanleitung)
- Cabo (Regeln)
- Cabo (Strategie)
- Cabo (Kurzanleitung)
- Cambio (Regeln)
- Cambio (Strategie)
- Cambio (Kurzanleitung)
- Doppelkopf (Regeln)
- Doppelkopf (Strategie)
- Doppelkopf (Kurzanleitung)
- King’s Cup (Regeln)
- King’s Cup (Strategie)
- King’s Cup (Kurzanleitung)
- Kniffel (Regeln)
- Kniffel (Strategie)
- Kniffel (Kurzanleitung)
- Mau-Mau (Regeln)
- Mau-Mau (Strategie)
- Mau-Mau (Kurzanleitung)
- President (Regeln)
- President (Strategie)
- President (Kurzanleitung)
- Schafkopf (Regeln)
- Schafkopf (Strategie)
- Schafkopf (Kurzanleitung)
- Shithead (Regeln)
- Shithead (Strategie)
- Shithead (Kurzanleitung)
