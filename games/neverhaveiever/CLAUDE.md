# Never Have I Ever (Ich hab noch nie)

## Spielregeln
- Keine offiziellen Regeln. Reihum ein Satz mit „Ich hab noch nie …“; wer es **schon getan hat**, trinkt einen Schluck
  oder senkt einen von zehn Fingern. Kein Sieger.
- Kein Material (`tags: ["nogear"]`). Bewusst ohne Strategie, Kurzanleitung und Quiz: Gesucht werden Fragen.
- Abschnitt „Fair spielen“ (`#safe`) bleibt immer drin.

## Fragen
- Nur in `i18n/<code>/questions.json`: 10 Themen mit je 30 Fragen, dazu `nights` und `adults` mit je 40. Jede Frage geht
  hinter „Ich hab noch nie …“ weiter, ohne Punkt am Ende, und steht in jeder Sprache an derselben Stelle.
- Die Zahlen 300 und 80 stehen auch in den Texten (`h1sub`, `seo` …). `tests/site.spec.js` vergleicht sie.
- **Fragen für Erwachsene (`nights`, `adults`) nur auf der Seite „Ab 18“,** nie im Stapel oder in den Listen der Seite für alle.
  Das gilt auch für eigene Karten, die jemand dort schreibt (`own-adults` im Speicher).
  Frech, aber nicht derb, nichts über Minderjährige und nichts ohne Einverständnis.

## Begriffe
- Name: Never Have I Ever / Ich hab noch nie (nicht „Ich habe noch nie“, außer in der FAQ).
- Trinken wird in Schlucken angegeben, nie in Shots oder Mengen.
