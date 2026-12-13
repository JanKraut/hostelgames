# Mäxchen

## Spielregeln
- Zwei Würfel, ein Becher; jeder startet mit 6 Leben.
- Rangfolge (niedrig → hoch): normale Würfe 31 … 65 (höherer Würfel zuerst), dann Pasche 11 … 66, dann das Mäxchen (21).
- Zug: heimlich würfeln, höher als die letzte Ansage ansagen (Lügen erlaubt), geschlossenen Becher nach links geben.
- Der Nächste glaubt (neu würfeln, höher ansagen) oder deckt auf: Wurf mindestens so hoch wie die Ansage → Aufdecker verliert 1 Leben, sonst der Ansager. Echtes Mäxchen angezweifelt → 2 Leben.
- Wer ein Leben verliert, beginnt die nächste Runde frei. Ohne Leben ist man raus, der Letzte gewinnt.
- Nur Varianten: Trinkspiel (eigenes Spiel `games/maexchen-trinkspiel`, Regeln dort nachziehen), Mäxchen blind weitergeben (1 Leben ohne Aufdecken), Weitergeben ohne Würfeln, gleiche Zahl erlaubt, offen nachwürfeln, 31 als „kleines Mäxchen“ (dänisches Mia), andere Anzahl Leben.

## Besonderheiten
- Rangfolge und Chancen stehen einmal in `figures.js`; Prozentwerte in den Strategie-Texten (50 % ab 61, 6 % nach 66, 1 von 18 für das Mäxchen) bei Regeländerungen neu rechnen.
- Kein Online-Spielblock: Leben werden am Tisch gezählt (Bierdeckel, Würfel).

## Begriffe
- Ohne Übersetzung, in allen Sprachen gleich: „Mäxchen“.
- cup / Becher
- announce / ansagen, announcement / Ansage
- lift the cup / aufdecken
- double / Pasch
- life / Leben
