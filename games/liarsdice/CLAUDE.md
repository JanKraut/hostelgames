# Liar’s Dice

## Spielregeln
- Keine offiziellen Regeln. Grundfassung hier: 5 Würfel und ein Becher pro Person, 2 bis 8 Leute, **Einsen sind Joker**.
- Gebot = Mindestanzahl einer Zahl unter allen Würfeln am Tisch. Höher heißt: mehr Würfel mit beliebiger Zahl oder gleich
  viele mit höherer Zahl. Die 1 ist die kleinste Zahl; bei Geboten auf Einsen zählen nur echte Einsen.
- Nur wer dran ist, bietet höher oder zweifelt an, kein Passen. Mindestens so viele Würfel wie geboten → der Zweifler verliert
  einen Würfel, sonst der Bieter. Er beginnt die nächste Runde. Wer als Letzter Würfel hat, gewinnt.
- Nur Varianten: ohne Joker, „Genau!“ (Spot on, Calza), alle dürfen zweifeln, Differenz verlieren (Bluff), Trinkspiel. Halbieren und
  Verdoppeln bei Einsen sowie Palo fijo gehören zu Perudo und stehen nur auf „Mehr“.

## Besonderheiten
- Chancen rechnet `bids.js` (`chance`, 1/3 je Würfel). Die Zahlen in den Strategietexten (79 %, „ein Drittel“) prüft `tests/site.spec.js`.
- Perudo, Bluff und Call My Bluff sind gekaufte Ausgaben: nennen, aber ihre Anleitung nicht nacherzählen.
- „Cacho“ nicht als anderen Namen aufnehmen: In Bolivien ist das ein anderes Würfelspiel.

## Begriffe
- Ohne Übersetzung, in allen Sprachen gleich: „Liar’s Dice“, Perudo, Dudo.
- bid / Gebot, bieten
- challenge / anzweifeln, “Liar!” / „Lüge!“
- wild (ones) / Joker (Einsen)
- spot on / „Genau!“
- cup / Becher (umgedreht über den Würfeln)
