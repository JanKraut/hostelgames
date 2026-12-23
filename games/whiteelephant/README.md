# White Elephant

Webseite zum Spiel White Elephant (Schrottwichteln), Teil des Monorepos [hostelgames](../../README.md).

Besonderheiten:

- Drei eigene Seiten (`backpack`, `ideas`, `extras`), Inhalt in `<seite>Sections` der `game.json`.
- `assets/master.js`, `art/master.astro`: Spielleiter im Kopfbereich von „Spielen“ und „Rucksack-Wichteln“ (Würfeln mit Ereignissen und
  geheimem Wecker, Klau-Modus mit Zähler, ein Schritt zurück, läuft nach Neuladen weiter).
- `assets/generator.js`, `art/generator.astro`: Ideen-Generator auf „Geschenkideen“.
- `assets/extras.js`, `figures/extras.astro`: Links-rechts-Geschichte, Geheimaufträge, tickende Bombe, Schrott-Bingo, Urkunde.
- `assets/alarm.js`, `art/alarm.astro`: Leiste auf den übrigen Seiten, solange eine Runde mit Wecker läuft; er klingelt auch dort.
- `assets/lib.js`: was die Skripte teilen (Speicher mit einer Runde je Spielleiter, Namen, Töne, Bombe).
- `figures.js`: Daten der Werkzeuge und Reihenfolge der beiden Spielweisen je Sprache.
