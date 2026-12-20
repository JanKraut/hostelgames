# Jule

Webseite zum Würfelspiel Jule (mit der Variante Stumme Jule), Teil des Monorepos
[hostelgames](../../README.md).

## Besonderheiten

- `assets/quiz.js` – Übungsquiz „Zählt der Wurf?“ (Zettel bisher und ein Würfel; Rahmen und Ablauf aus dem Core).
- `pages/play.astro` + `assets/game/` – Spiel gegen 1–4 Bots im Core-Rahmen (`BotGame.astro`, `play.js`):
  `engine.js` (Regeln als reine Funktionen: Hin- und Rückweg, Strafpunkte), `ui.js` (Zettel, Würfel, Ablauf),
  `game.css` (Tisch). Die Bots haben bei Jule nichts zu entscheiden, sie würfeln nur; die „Schwierigkeit“
  des Rahmens ist deshalb die Spielweise (`classic`, `three` = bis zu drei Würfe, `streak` = nach Treffer weiterwürfeln),
  Texte unter `game`. Stumme Jule gibt es online nicht.
