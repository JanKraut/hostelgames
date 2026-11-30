# Doppelkopf

## Spielregeln
- 4 Spieler, 48 Karten (jede Karte 9, 10, B, D, K, A in vier Farben doppelt), je 12 Karten.
  Augen: A 11, 10 = 10, K 4, D 3, B 2, 9 = 0 → 240; Re braucht 121, Kontra gewinnt mit 120.
- Normalspiel: 26 Trümpfe (13 verschiedene, je doppelt), von hoch nach niedrig: Herz-10 (Dulle),
  Kreuz-, Pik-, Herz-, Karo-Dame, Kreuz-, Pik-, Herz-, Karo-Bube, Karo-A, -10, -K, -9.
  Fehlfarben Kreuz und Pik: A, 10, K, 9; Herz: A, K, 9. Gleiche Karten: die zuerst gespielte gewinnt
  (zweite Dulle sticht die erste = Variante).
- Parteien: Wer eine Kreuz-Dame hat, ist Re. Beide Kreuz-Damen = Hochzeit (Partner: wer den ersten
  Fremdstich der ersten drei Stiche macht) oder stilles Solo. Vorbehalt: Solo, Hochzeit.
- Ansagen nach Turnierregeln (DDV): Re/Kontra bis zur Ausgabe der 2. Karte (noch 11 Karten),
  danach je eine Karte später: keine 90, keine 60, keine 30, schwarz.
- Wertung (DDV): gewonnen 1, je Stufe (unter 90/60/30, schwarz) 1, Re/Kontra angesagt je +2,
  jede Absage +1, gegen die Alten +1; Sonderpunkte Doppelkopf (Stich ≥ 40 Augen), Fuchs gefangen,
  Karlchen (letzter Stich mit Kreuz-Bube) je +1. Solo: einer gegen drei, keine Sonderpunkte,
  Solist bekommt/zahlt dreifach. Solos: Damen-, Buben-, Farbsolo, Fleischloser.
- Nur Varianten: ohne Neunen, Schweinchen, zweite Dulle sticht die erste, Armut, Pflichtsolo,
  Bockrunden, Schmeißen.

## Besonderheiten
- Karten zeigen die internationalen Buchstaben aus dem Core (Q = Dame, J = Bube), auch auf Deutsch.
- Ändern sich Trümpfe oder Augen, die Tests in `tests/site.spec.js` mit anpassen (zählen 26 Trümpfe
  und 240 Augen nach).
- Spiel gegen Bots (Dateien siehe `README.md`): `engine.js` muss genau die Regeln der Regelseite
  spielen. Ändert sich eine Regel oder Wertung, Engine, Texte und `tests/engine.spec.js` zusammen
  ändern. Nicht umgesetzt (wie auf der Regelseite nicht erklärt): Extrapunkte „gegen eine Absage“,
  Varianten. Nach Änderungen an Engine oder Bots immer `engine`- und `play`-Tests laufen lassen.

## Begriffe
- Ohne Übersetzung: Doppelkopf, Re, Kontra, Dulle, Fuchs, Karlchen, Hochzeit, Solo, Vorbehalt.
- plain suit / Fehlfarbe, card points / Augen, announcement / Ansage, extra point / Sonderpunkt.
