# Shithead

Gehört inhaltlich zu mut-im-rucksack.de: beim Design hat Mut im Rucksack das letzte Wort.

## Besonderheiten
- `src/quickstart.njk`: Spickzettel muss auf einen Handybildschirm passen, Kopfbereich wie bei den
  Regeln.
- Spiel gegen Bots (Dateien siehe `README.md`): Rahmen (Einstellungen, Spielende, Statistik) kommt aus
  dem Core, im Spiel nur Tisch, Engine, Bots und `ui.js`. Nach Änderungen daran immer die Bot-Tests
  (`engine`, `play`) laufen lassen.
- Übungsquiz: Rahmen und Ablauf kommen aus dem Core; im Spiel nur die Spielregel und die Texte
  `qH`, `qLead`, `qQ`, `qTop`, `qMine`, `qNext`, `quiz.*`.
- Alte deutsche `#abschnitt`-Links müssen weiter funktionieren (Weiterleitung, siehe `README.md`).

## Begriffe
- „Four of a Kind Burn“, nicht „Vierling“.
