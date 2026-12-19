# Vorlage: Artikel im Guide

Ein Artikel ist ein Ordner unter `hub/guide/` mit einer Markdown-Datei pro Sprache. Übersicht, Adressen,
Sprachmenü, hreflang und Sitemap entstehen von selbst (`hub/lib/guide.js`), die Hub-Tests prüfen jeden
Artikel mit.

```
hub/guide/<id>/en.md     Englisch – Pflicht, die Referenz (Datum, Spiele, Entwurf gelten für alle Sprachen)
hub/guide/<id>/de.md     Deutsch; fehlt eine Sprache, steht dort der englische Text mit Hinweis
```

`<id>` ist nur der Ordnername (z. B. `best-hostel-games`), die Adresse kommt aus `slug`.

## Aufbau einer Datei

```markdown
---
slug: die-besten-hostelspiele
title: Die besten Hostelspiele
description: Zehn Spiele, die in jedem Hostel funktionieren – mit wenig Material und schnell erklärt.
date: 2026-12-11
games: [shithead, kingscup, cabo]
draft: true
---
Einstieg in zwei, drei Sätzen.

## 1. Shithead

Warum es in jedes Hostel gehört … [Zu den Regeln](/shitheadgame/de/)

## 2. King’s Cup

…
```

| Feld | Bedeutung |
|---|---|
| `slug` | Ordner unter dem Guide, je Sprache: `/de/guide/die-besten-hostelspiele/`. Nur Kleinbuchstaben, Ziffern, `-` |
| `title` | Überschrift des Artikels und seiner Karte in der Übersicht |
| `description` | ein, zwei Sätze: Einleitung unter der Überschrift, Karte, Meta-Beschreibung |
| `seoT` | optional: Seitentitel (Standard: „`title` \| Hostelgames“) |
| `date` | `JJJJ-MM-TT`, nur in `en.md`; neueste Artikel zuerst |
| `updated` | optional, `JJJJ-MM-TT`, nur in `en.md`: letzte inhaltliche Änderung (`dateModified` im Markup); Standard: `date`. Nur bei echten Änderungen am Text setzen, nicht bei Tippfehlern |
| `games` | optional, nur in `en.md`: Spiele (Slugs) als Kacheln am Ende |
| `draft` | optional, nur in `en.md`: `true` = nur in der Vorschau (GitHub Pages), nie auf hostelgames.com |

## Regeln

- Überschriften im Text mit `##` (und `###`), nie `#` – der Titel ist die einzige Hauptüberschrift.
- Links auf Seiten der Site ohne Pfad-Präfix, ab `/`: `/all-games/`, `/de/alle-spiele/`, Spiele ohne eigene
  Domain `/kniffel/de/`. Der Build setzt das Präfix der Vorschau selbst davor – nur bei
  Markdown-Links (`[Text](/pfad/)`), nicht bei Links in HTML.
- Neue Artikel mit `draft: true` anlegen und erst auf Jans Freigabe entfernen.
- Texte: in allen Sprachen des Hubs wie überall; neue Sprachen nur auf Ansage.
- Vor dem Commit: `npm run build -- hub` und `npm test -- hub` (prüft u. a. jeden Link und jede Sprache).
