# Vorlage: Markenspiel (UNO, Skyjo …)

Markenspiele sind Spiele eines Verlags. Die Seite verlinkt die Originalregeln und bringt eigenen Text, damit Leute
das Spiel finden und einschätzen können. **Keine Regeln nacherzählen**, keine Bilder, Logos oder Zitate des Verlags.

Neues Spiel: Ordner `hub/commercial/<id>/` mit `en.md`, `de.md`, `es.md`. Übersicht, Seite, Sitemap und Tests
folgen daraus. Die Kategorie ist im Preview sichtbar, solange der Eintrag `commercial` in `hub/lib/pages.js`
`draft: true` trägt.

```markdown
---
slug: uno
title: "UNO: offizielle Regeln und Infos"
tagline: "Eine Zeile unter der Überschrift und auf der Karte"
description: "Meta-Beschreibung, höchstens 155 Zeichen"
seoT: "Seitentitel, höchstens 60 Zeichen"
answer: "Kurzantwort oben auf der Seite, 40 bis 60 Wörter: Verlag, Spielerzahl, Alter, was man braucht."
rules: "https://… Regelwerk beim Verlag"
rulesLang: "en"        # nur, wenn das Regelwerk nicht in der Sprache der Datei ist
publisherUrl: "https://… Spielseite des Verlags"   # optional
# nur in en.md, gilt für alle Sprachen:
name: UNO
publisher: Mattel
category: cards        # cards, dice oder drinking
players: { min: 2, max: 10 }  # ohne max, wenn der Verlag keins nennt ("2+")
age: 7
minutes: 15            # nur, wenn der Verlag eine Dauer nennt
date: 2026-12-21
checked: 2026-12-21    # Tag, an dem Angaben und Links zuletzt geprüft wurden
games: [maumau]        # unsere Spiele, die als Kacheln darunter stehen
---
## Eignet sich … fürs Hostel?

## Was in den Rucksack muss
```

- Angaben (Spielerzahl, Alter, Dauer, Kartenzahl) nur aus Regelwerk oder Verlagsseite.
- Nur Links zum Verlag, keine Kopien auf fremden Seiten.
- Nach jeder Prüfung der Links `checked` in `en.md` setzen.
