# White Elephant (Schrottwichteln)

## Spielregeln
- Keine offiziellen Regeln. Jeder bringt ein eingepacktes Stück Schrott von zu Hause mit, gekauft wird nichts. Zwei Spielweisen:
  - **Mit Würfel** (in Deutschland üblich): verteilen, auspacken, würfeln und tauschen, bis ein geheimer Wecker klingelt.
  - **Mit Klauen** (White Elephant, Yankee Swap): auspacken oder klauen; wer beklaut wird, macht weiter, aber nicht mit demselben
    Geschenk; nach dreimal Klauen ist es sicher (ab 15 Leuten nach zweimal); die Nummer 1 darf am Ende einmal tauschen.
- Welche Spielweise vorn steht und voreingestellt ist, sagt `master.way` in `i18n/<code>/tools.json`: Deutsch `dice`, Englisch `steal`.
- Bewusst ohne Strategie, Kurzanleitung und Quiz. „Rucksack-Wichteln“ (`backpack`) ist die Fassung fürs Hostel und läuft das
  ganze Jahr: kein Weihnachten in den Texten dieser Seite.

## Texte
- `tools.json`: alles, was die Werkzeuge anzeigen. `backpack` darin ersetzt einzelne Texte von `master`. Die Reihenfolge der
  sieben `events` ist fest, `EVENT_KINDS` in `figures.js` hängt daran.
- Geschichten (`tools.story`): `[l:links]` und `[r:rechts]` um **jedes** Wort, das die Geschenke wandern lässt, `{a}`, `{b}`, `{c}` für
  Namen. Ein „links“ oder „left“ ohne Klammer ist ein Fehler (Test).
- `junk.json`: 5 Zimmer mit je 10 Ideen, `backpack` mit 20. Die Zahlen 50 und 20 stehen auch in den Texten (Test).

## Begriffe
- Name: White Elephant / Schrottwichteln. Rucksack-Wichteln / Backpack Swap.
- game host / Spielleiter, alarm / Wecker, steal / klauen, present / Geschenk (auf „Rucksack-Wichteln“: parcel / Päckchen, thing / Ding).
- Golden Bin Bag / Goldener Müllsack, Golden Backpack / Goldener Rucksack.
