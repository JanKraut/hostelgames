# Never Have I Ever

Webseite zum Spiel Never Have I Ever (Ich hab noch nie), Teil des Monorepos [hostelgames](../../README.md).

Besonderheiten:

- `assets/deck.js` und `art/hero-art.astro`: Kartenstapel zum Ziehen im Kopfbereich (Themen, Schlucke oder Finger, eigene Karten).
- `art/topics.astro`: Listen aller Fragen nach Thema, genutzt von `figures/rules.astro` und `figures/adults.astro`.
- `figures.js`: welche Themen auf welcher Seite stehen.
- `i18n/<code>/questions.json` und `deck.json`: Fragen und Texte des Stapels.
- Seite `adults` („Ab 18“) mit Fragen nur für Erwachsene.
