# Ablauf: „Erstelle mir jetzt zu dem Spiel alle Sprachen“

Gilt genauso für einzelne Sprachen („… Spanisch und Französisch“).

1. Spiel bestimmen (genannt oder aktuelles; sonst nachfragen).
2. Fehlende Sprachen und fehlende/veraltete Texte ermitteln
   (Fehler von `npm run check`).
3. Aus Englisch übersetzen, Deutsch als Abgleich für Sinn und Ton. Eine Datei nach der anderen:
   `i18n/en/<datei>.json` → `<code>/<datei>.json` (gleiche Dateinamen wie in `en/`).
4. Feste Begriffe aus der CLAUDE.md des Spiels beibehalten: ohne Übersetzung = in allen
   Sprachen gleich lassen; bei `en / de` aus Englisch übersetzen und überall einheitlich nutzen.
5. Neue Sprachcodes in `languages` der game.json eintragen. Eine Sprache, die
   es noch in keinem Spiel gibt, zuerst in packages/core/lib/languages.js
   (Flagge in packages/core/components/Flag.astro).
6. check (ohne Fehler), build, Tests – dann committen.
7. Melden: neue/aktualisierte Sprachen + unsicher übersetzte Begriffe.

Standardtexte im Core (`packages/core/i18n/standard/<sprache>.json`) gehören dazu:
fehlt dort eine Sprache, sie mit anlegen bzw. ergänzen (gilt dann für alle Spiele).

Gilt nur für neue Sprachen. Texte vorhandener Sprachen werden bei jeder Textänderung mitgepflegt (CLAUDE.md).
check-i18n: jede vorhandene Sprache muss vollständig sein (Fehler).
Platzhalter, HTML und #Links sind in allen Sprachen Fehler.
