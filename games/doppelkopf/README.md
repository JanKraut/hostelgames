# Doppelkopf

Webseite zum deutschen Kartenspiel Doppelkopf, Teil des Monorepos [hostelgames](../../README.md).

## Besonderheiten

| Pfad | Inhalt |
| --- | --- |
| `src/play.njk`, `src/assets/game/` | Spiel gegen drei Bots (`engine.js`, `bots.js`, `ui.js`, `game.css`) |
| `tests/play.spec.js`, `tests/engine.spec.js` | Bot-Spiel-UI-Tests und Regel-, Wertungs- und Bot-Simulationen |

## Gegen Bots spielen

Die Spielseite läuft komplett im Browser, ohne Server, auch offline. Du spielst immer mit drei Bots
eine Runde von 4, 8 oder 12 Spielen; der Geber wandert jedes Spiel einen Platz weiter.

- `engine.js` enthält nur die Regeln, genau wie auf der Regelseite, ohne Oberfläche (läuft auch in
  Node): Vorbehalt (gesund, Hochzeit, Damen-, Buben-, Farbsolo, Fleischloser), stilles Solo, Hochzeit
  mit Fremdstich in den ersten drei Stichen, Ansagen mit Fristen (Re/Kontra bei 11 Karten, jede weitere
  eine Karte später, bei der Hochzeit verschoben), Wertung nach Turnierregeln mit Sonderpunkten.
- `bots.js`: **Leicht** sagt gesund (Hochzeit mit beiden Kreuz-Damen), sagt nie an und legt eine
  zufällige erlaubte Karte. **Normal** spielt die Strategieseite: Solo nur mit starkem Blatt (Grenzen
  per Simulation ermittelt), Re/Kontra mit gutem Blatt, Asse zuerst, Re zieht Trumpf, Kontra spielt
  Fehl, schmiert dem Partner nur, wenn dessen Stich sicher ist, rettet den Fuchs. Bots wissen nur,
  was man am Tisch wissen kann (`knownSide`: eigene Karten, gespielte Kreuz-Damen, Ansagen).
- **Namen** wie bei Shithead: `game.botNames` mit vier Paaren `Name/Ersatzname`.
- **Speicher:** Einstellungen und Statistik (Runden, gewonnene Runden, Spiele, gewonnene Spiele pro
  Schwierigkeit) nur im `localStorage` (`doppelkopf-settings`, `doppelkopf-stats`) – eigene Schlüssel,
  weil alle Spiele auf hostelgames.com denselben Speicher teilen.
- **Layout:** Während einer Partie füllt der Tisch genau einen Bildschirm (`100dvh`). Feste Höhen,
  nur der Filz in der Mitte nimmt den Rest; Kartengröße hängt von der Bildschirmhöhe ab, 12 Handkarten
  überlappen in einer Reihe. Ein Test prüft das auf dem kleinsten Handy (320 × 568) und einem Tablet.
- **Animationen:** nur CSS (Karte kommt von der Seite des Spielers, voller Stich rutscht zum Gewinner),
  mit „Bewegung reduzieren“ keine.
