# Bridge

Webseite zum Kartenspiel Bridge (Kontrakt- / Rubber-Bridge), Teil des Monorepos
[hostelgames](../../README.md).

## Besonderheiten

- `tests/pages.spec.js` – zusätzliche Tests für Strategie- und Quickstart-Seite.
- `src/assets/quiz.js`, `src/_includes/quiz-data.njk` – Übungsquiz „Darf ich das bieten?“ mit Geboten statt Karten (Stil `.quiz-bid` in `styles.css`, SA/NT aus `rules.sNtSym`; Rahmen und Ablauf aus dem Core).
