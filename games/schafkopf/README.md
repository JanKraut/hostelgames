# Schafkopf

Webseite zum bayerischen Kartenspiel Schafkopf, Teil des Monorepos [hostelgames](../../README.md).

## Besonderheiten

- `src/scoresheet.njk`, `src/assets/scoresheet.js` – Online-Block (ohne Server, nur `localStorage`). Rundenblock: Spielart, Spieler und Partner, Schneider/Schwarz, Laufende, Verdopplung; verteilt den Spielwert auf vier Spieler (`roundsRules` aus dem Core, Tarif 1 / 5 einstellbar).
- `tests/scoresheet.spec.js` – Tests für den Block.
- `src/assets/quiz.js`, `src/_includes/quiz-data.njk` – Übungsquiz „Trumpf oder nicht?“ fürs Sauspiel; Rang-Buchstaben aus `rules.rO`/`rU`/`rK`/`rA` (Rahmen und Ablauf aus dem Core).
