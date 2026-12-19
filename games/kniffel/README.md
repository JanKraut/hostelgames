# Kniffel

Webseite zum Würfelspiel Kniffel, Teil des Monorepos [hostelgames](../../README.md).

## Besonderheiten

- `pages/scoresheet.astro`, `assets/scoresheet.js` – Online-Spielblock (ohne Server, nur `localStorage`). Rahmen, Ansichten und Styles kommen aus dem Core (`components/ScoreSheet.astro`, `assets/scoresheet.js`, `assets/css/sheet.css`); hier liegen nur die Kniffel-Regeln (13 Felder, Bonus, Eingabe je Feldart).
- `art/quiz-stage.astro`, `assets/quiz.js` – Würfel-Übungsquiz auf Regeln und Quickstart (Rahmen und Ablauf aus dem Core).
- `tests/pages.spec.js`, `tests/scoresheet.spec.js` – zusätzliche Tests für Strategie, Quickstart und Spielblock.
