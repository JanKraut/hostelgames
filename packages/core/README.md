# @hostelgames/core

Gemeinsamer Kern aller Seiten im Monorepo (Spiele und Hub). Was hier liegt, sieht und verhält sich in
jedem Spiel gleich. Ein Spiel kann eine Include-Datei überschreiben, indem es eine gleichnamige in
seinem eigenen `_includes/` anlegt.

| Pfad | Inhalt |
| --- | --- |
| `eleventy.js` | Eleventy-Plugin, bindet alles unten ein (siehe Kommentar oben in der Datei) |
| `assets/css/` | Gemeinsames Design, aufgeteilt nach Bereichen: `01-tokens` (Farben hell/dunkel, Schrift), `02-base` (Basis, Layout), `03-cards-dice` (Spielkarten, Holztisch, Würfel), `04-hero`, `05-sitehead` (Kopfzeile, Menüs, Anhänger, Sprachmenü, Flaggen), `06-footer-consent`, `07-switch-share-cta` (Hell/Dunkel, Teilen-Box, QR-Popup, CTA-Knöpfe), `08-factsheet`, `09-blocks` (Kartenfächer, Ziel, Abschnittsnavigation, Schritte, Entscheidung, FAQ …), `10-quickstart`, `11-quiz`. Das Plugin fügt die `NN-*.css` nach jedem Build zu `/assets/core/core.css` zusammen. `sheet.css` (Online-Block) wird einzeln veröffentlicht und nur auf `scoresheet/` geladen. Nur die Datei des Bereichs öffnen, den man ändert. Ein Spiel ändert Styles in seiner `styles.css` |
| `assets/core.js` | Hell/Dunkel-Schalter, Menüs der Kopfzeile (Sprache merkt es sich), zufälliges Spiel, registriert den Service Worker |
| `assets/sw.js` | Vorlage des Service Workers (offline), wird pro Seite mit Dateiliste und Hash gefüllt |
| `includes/` | `sitehead.njk` (Kopf jeder Seite: Menü „Alle Spiele“, QR-Button, Hell/Dunkel, Sprachmenü; bei Spielen Name, Anhänger und Links zu den Seiten aus `pages` der game.json), `gamelogo.njk`, `langmenu.njk`, `themeswitch.njk`, `flags.njk`, `footer.njk` (Spielseiten, mit Impressum/Datenschutz; hostelgames.com hat `hub/src/_includes/hubfooter.njk`), `tracking-head.njk`, `tracking-body.njk` (Einwilligungsbanner), dazu für die Spiele: `card.njk` (Spielkarten-Makros), `share.njk` + `sharebox.njk` (Teilen-Box mit QR-Code, setzt das Layout auf Regeln, Strategie und Kurzanleitung), `redirect.njk` (englische Startseite → gespeicherte Sprache), Kopf jeder Spielseite: Rahmen und Kopfzeile (`sitehead.njk`) setzt nur das Layout, darunter je nach Seite (`head` aus `lib/routes.js`) `head-hero.njk` (Regeln, Strategie, Kurzanleitung: Titel, Einleitung, Bild aus `hero-art.njk` des Spiels, Ziel, auf der Regelseite der Steckbrief), `head-sheet.njk` (Online-Block), `head-play.njk` (Bot-Spiel) oder `head-notfound.njk` (404), `factsheet.njk` (Steckbrief, gesteuert über `factsheet` in der game.json; Teile `factsheet-players.njk`, `factsheet-gear.njk`, `factsheet-art.njk` kann ein Spiel ersetzen), `quiz.njk` (Übungsquiz als Block am Ende der Regelseite, nur mit `src/assets/quiz.js` des Spiels: Rahmen mit Frage, Ja/Nein, Rückmeldung, Punktestand; Bild der Frage aus `quiz-stage.njk`: zwei Plätze „liegt oben“/„deine Karte“ (`quiz.top`/`quiz.mine`) oder eine Karte/ein Würfel mit Behauptung darunter (`quiz.card`); ein Spiel kann es ersetzen; Daten aus anderen Texten über `_includes/quiz-data.njk` des Spiels), `dice.njk` (Würfel-Makros), `blocks.njk` (Makros `secnav`, `steps`, `variants`, `faq`, `strats`, `mistakes`, `nextSteps`, `standardNextSteps` (vom Layout), `cheatSheet`, `chRule` (Kurzanleitung), `sheetCta`: Abschnittsnavigation, nummerierte Schritte, Varianten, FAQ, Strategielisten, Fehler-Abschnitt, CTA-Karten, Block-CTA; Listen sind Arrays in den Texten: `faq: [{ q, a }]`, `variants: […]`, Schritte `<abschnitt>S: [{ h, p }]`, Aufruf `steps(r.playS)`) |
| `assets/scoresheet.js` | Online-Block (veröffentlicht als `assets/core/scoresheet.js`): Speicher in `localStorage`, Ansichten „Neues Spiel“, Block und Endstand, Spielerliste, Letzte Spiele, Rückgängig, Eingabe-Dialog, Hilfen (`el`, `fill`, `choices` …). Das Spiel liefert in seinem `assets/scoresheet.js` nur seine Regeln und ruft `startSheet(...)` auf (Vertrag oben in der Datei), Beispiel: Kniffel |
| `assets/scoresheet-rounds.js` | Blöcke mit Runden: `roundsRules(config)` (allgemein, Beispiel: Schafkopf) und `cardRoundsRules(config)` (alle schreiben die Kartensumme auf, der Niedrigste gewinnt, Ansager mit Strafe, Punktegrenze, optional „genau 100 → 50“; Beispiele: Cabo, Cambio) |
| `includes/figures.njk` | Bild-Blöcke mit Karten und Würfeln: `specials` (Sonderkarten/Kräfte), `ruleCards` (eine Box pro Karte), `cardPoints` (Kartenwerte), `tariff` (Wertungstabelle), `trumpRows` (Trumpfreihen), `hands` (Beispielhände), `rolls` (Beispielwürfe), `odds` (Chancen); Styles in `09-blocks.css`. Dazu in `blocks.njk`: `section` (Abschnitt mit Überschrift und Einleitung), `decide` (Entscheidung auf Filz, Zweige „ja“/„nein“, Hinweis), `chBlock` (Block der Kurzanleitung), `chRows` (Zeilen mit Abzeichen in der Kurzanleitung), `chVals`, `chSpecials`, `chPowers`, `chTrumps`, `chLegend`, `chNote` (Listen mit Mini-Karten im Spickzettel). Alle Spiele nutzen sie; `npm run check` erkennt `section("id", …)` als Abschnitt |
| `includes/play.njk`, `assets/play.js`, `assets/css/play.css` | Rahmen des Spiels gegen Bots (Seite `play.njk` eines Spiels, nur wenn `play` in `pages` steht): Kopf mit Zurück-Link, Einstellungen (Name, Bots, Schwierigkeit), Kopfzeile am Tisch, Spielende, Statistik. Das Spiel liefert den Tisch (`playTable`), Engine, Bots und sein `assets/game/ui.js`, das `startPlay({ stats, start, stop })` aus `/assets/core/play.js` aufruft (Vertrag oben in der Datei); Einstellungen und Statistik im `localStorage`. Standardtexte `game.*` in `i18n/standard/`. Beispiel: Shithead |
| `includes/sheet.njk` | Rumpf der Seite `scoresheet.njk` jedes Spiels (Kopf, Setup, Block, Endstand, Dialog, Texte als JSON für das Skript); die Seite des Spiels bindet ihn nur ein (`scripts` im Front Matter), Zusatztexte per `sheetExtra` |
| `pages/404.njk` | 404-Seite jedes Spiels (fügt das Plugin als `/404.html` hinzu; Texte `nf…`, Bild aus `notfound-art.njk` des Spiels; Layout über die Option `notFoundLayout`) |
| `includes/layouts/game.njk` | Seitenrahmen für alle Spiele (`layout: game`); erkennt optionale Dateien automatisch (`favicon.ico`, `apple-touch-icon.png`, `manifest.webmanifest`, `og-image.png`, `.htaccess`) |
| `assets/quiz.js` | Ablauf des Übungsquiz (veröffentlicht als `assets/core/quiz.js`): Buttons, Rückmeldung, nächste Frage, Punktestand, dazu `cardHTML`, `pick`, `fill`, `RANKS`, `SUITS`. Dazu für das Bild `cardsHTML` (mehrere Karten), `dieHTML`, `claim` (Behauptung unter der Karte) und `quizData` (`#quiz-data`). Das Spiel liefert in seinem `assets/quiz.js` nur `deal` (neue Frage) und `judge` (richtig?) und ruft `startQuiz({ deal, judge })` auf, Beispiele: Shithead (zwei Karten), King’s Cup (Karte mit Behauptung), Jule (Würfel) |
| `assets/quiz-list.js` | Quiz ohne JavaScript im Spiel (veröffentlicht als `assets/core/quiz-list.js`): stellt die Fragen aus `quiz.questions` in zufälliger Reihenfolge (jede einmal, bevor eine wiederkommt). Frage: `q`, `a` (true = Ja), `why`, Bild `cards` (`"10♥"`), `dice` (1–6), `claim`. `a`, `cards`, `dice` sind in jeder Sprache gleich (`npm run check`) |
| `assets/quiz-types.js` | Fertige Quiztypen für mehrere Spiele (veröffentlicht als `assets/core/quiz-types.js`): `beatQuiz` (Asshole, President), `claimQuiz` (Cabo, Cambio), `trumpQuiz` (Doppelkopf, Schafkopf); das Spiel gibt nur Karten und Regeln an |
| `assets/share.js` | Auf jeder Seite: QR-Popup oben, Teilen-Box: QR-Code (mit `qrcode-generator`, veröffentlicht als `assets/core/qrcode.js`), Link kopieren, Teilen |
| `lib/sitemap.js` | `sitemap.xml` und `robots.txt` nur für den Hub (inkl. Live-Spiele ohne eigene Domain, Option `sitemap` in `hub/eleventy.config.js`) und Live-Spiele mit eigener Domain; geschrieben von `lib/output.js` |
| `lib/manifest.js` | Erzeugt `/manifest.webmanifest` automatisch aus `game.json` (Name), `tagline` der englischen Texte (Beschreibung) und vorhandenen App-Icons (`scripts/generate-icons.js`), sofern das Spiel kein eigenes `src/manifest.webmanifest` anlegt |
| `lib/game.js` | `@hostelgames/core/game`: `site` und `languages` des Spiels im aktuellen Ordner (aus `game.json` und `i18n/`), für Konfiguration, check-i18n und Tests |
| `config/eleventy.js`, `config/playwright.js` | Konfiguration jedes Spiels. Spiele haben keine eigene: `scripts/run.js` startet Eleventy und Playwright im Ordner des Spiels mit `--config` auf diese Dateien (Pfade relativ zum Spielordner) |
| `data/fonts.js` | Schrift (Manrope, selbst gehostet), Schnitte und Zeichensätze |
| `data/tracking.js` | Tracking per Umgebungsvariablen, siehe Root-README |
| `data/legal.js` | Links zu Impressum und Datenschutz (mut-im-rucksack.de); Texte dazu und des Einwilligungsbanners: `legal.*` in `i18n/standard/` |
| `lib/next.js` | Weiter-Kästen am Ende jeder Spielseite (Regeln, Strategie, Quickstart, Online-Block, Spielen): welche zwei Seiten, in welcher Reihenfolge, und wo die Texte `cta<Ziel>H/P/Btn` gesucht werden (erst die Seite selbst, dann Standard `next.*`, dann die anderen Seiten). Das Layout setzt sie, `check-i18n` verbietet eigene, `siteTests` prüft die Links jeder Seite |
| `lib/nav.js` | Texte (`i18n/<sprache>.json`, Rest Englisch) und Ziele des Menüs „Alle Spiele“ (Übersichtsseiten des Hubs, Ordner aus `<key>.slug` in `hub/i18n/`, Zuordnung in `HUB_PAGES`; Sprache ohne Hub-Fassung → Englisch); `POPULAR` (Liste „Beliebt“), `SEARCH` (Suche ein-/ausschalten, Grundgerüst ist da), `similar()` (verlinkt sichtbare Hostelgames-Spiele im Steckbrief) |
| `i18n/` | Texte des Kopfes und Menüs, eine Datei pro Sprache (es-419 und pt-br nur Abweichungen), in allen Sprachen vollständig |
| `i18n/standard/` | Standardtexte aller Seiten: Teilen-Box (`sh…`), Online-Block (`sheet.…`: Spielerliste, Letzte Spiele, Endstand, Runden, Setup-Felder), Seitennamen (`pgLabel`, `pgRules`, `pgStrategy`, `pgQuick`, `pgSheet`), `navLabel`, Hell/Dunkel (`themeSwitch`), 404 (`nf…`), Quiz (`quiz.yesBtn`, `quiz.noBtn`, `quiz.right`, `quiz.wrong`, `quiz.yes`, `quiz.no`, `quiz.score`), Beschriftungen des Steckbriefs (`info.…`), Standardüberschriften der Seiten (`rules.nav.setup`/`setupH`, `dealH`, `nav.variants`/`varH`, `nav.faq`/`faqH`, `nav.practice` (Quiz in der Leiste), `sheetCtaBtn`; `strategy.principleNav`/`principleH`, `mistakesNav`/`mistakesH`; Weiter-Kästen `strategy.ctaRulesH`/`ctaRulesBtn`/`ctaQuickH`/`ctaQuickBtn`, `quick.ctaStratH`/`ctaStratBtn`/`ctaRulesH`/`ctaRulesBtn`; `sheet.h1`). `createLanguages` legt sie unter die Texte der Seite, die Seite gewinnt. Alle 15 Sprachen vollständig (`es-419` und `pt-br` nur Abweichungen) |
| `lib/site.js` | `createSite(game.json)`: Adresse und Pfad-Präfix aus `SITE_ORIGIN` / `SITE_PATH_PREFIX` |
| `lib/games.js` | Liste aller Spiele aus `games/*/game.json`, prüft jede `game.json` (Felder: Root-README), `visibleGames(site)` blendet Entwürfe live aus, `gameTitle(game, code)` Name und Tagline eines Spiels in einer Sprache (`name`/`h1` und `tagline` aus `common.json`, Rückfall Englisch, dann `game.json`) – daraus füllt der Hub `t.games` |
| `lib/languages.js` | Alle Sprachen (Flagge, Name, Fallback, Menü-Reihenfolge); `createLanguages(site, i18nDir)` baut daraus die Sprachen eines Spiels |
| `test/` | Tests ohne Browser: `npm test -w @hostelgames/core` |
| `testing/playwright.js` | `@hostelgames/core/testing` für die Playwright-Tests der Spiele: `test` (scheitert bei JavaScript-Fehlern), `pathOf`, `open`, `siteTests({ languages, site, quiz })` – alles, was jedes Spiel braucht, gesteuert über `game.json` (Kopf, Menüs, Flaggen, externe Links, Asset-Versionierung, QR-Popup, Footer, Self-Contained/Icons/Manifest, Offline-Smoketest, Ohne-JS, Teilen-Box, #-Links, schmale Handys, Reiter, Steckbrief, FAQ, Sprach-Weiterleitung, 404, Structured Data) und das Übungsquiz auf den Seiten in `quiz` |
| `lib/figures.js` | `@hostelgames/core/figures`: Helfer für die Daten der Sonderfälle eines Spiels (`games/<slug>/figures.js`): `cardValues`, `numberedRows`, `textCards`, `oddsItems`, `escapeHtml`. `figures.js` lädt `lib/game.js`, das Core-Plugin gibt es den Vorlagen als `figures` |
| `lib/view.js` | Was die Vorlagen zeigen, ohne Vorlage berechnet: Kopf einer Spielseite (`gameHead`: noindex, Canonical, Sprachen, og:image, JSON-LD, Stylesheets, Abschnittsleiste), Seiten-Reiter (`pageTabs`), Sprachmenü und Weiterleitung, Titel des Kopfbereichs (`heroTexts`), Steckbrief (`factsheetOf`), Abschnittsleisten (`secnavLinks`, `sectionNavItems`), Quiz (`quizOf`), Bot-Spiel-Einstellungen, rote Farben (`isRed`), Würfelaugen (`diePips`). Das Core-Plugin gibt jede Funktion den Vorlagen unter ihrem Namen. Regel: Vorlagen geben nur aus – Listen bauen, Texte über berechnete Keys suchen, Entscheidungen über mehrere Werte gehören hierher |
| `lib/content.js` | Inhalt von Regeln, Strategie und Kurzanleitung als Daten (`sections`, `strategySections`, `quickstart` der game.json): Aufbau oben in der Datei, Prüfung (`contentProblems`), Texte (`sectionsOf`, `quickOf`), Sonderfälle (`figuresOf`). Die Seite baut `pages/content.njk`; Sonderfälle sind Makros in der Seitendatei des Spiels |
| `lib/slots.js` | Steckplätze: welche Core-Bausteine ein Spiel in `src/_includes/` ersetzen darf (`SLOTS`); `slotProblems` meldet andere ersetzte Core-Bausteine (`npm run check`, Core-Test) |
| `lib/routes.js` | Alle Seiten mit Adresse, unabhängig vom Generator: `gameRoutes` (Seiten eines Spiels je Sprache, Titel/Beschreibung aus `seo`), `hubRoutes` (Startseite und Hub-Seiten mit übersetztem Ordner aus `<key>.slug`), `SUBPATHS`, `translatedSubpaths` |
| `lib/output.js` | Was ein Build außer den Seiten enthält, unabhängig vom Generator: `copiedFiles` (Core-Assets, Schriften, QR-Bibliothek, `src/assets/`, `favicon.ico`, Manifest/`.htaccess` eines Spiels), `writtenFiles` (`core.css`, `fonts.css`, Sitemap, Manifest), `finishBuild` schreibt sie nach dem Build und zuletzt den Service Worker |
| `lib/fonts-css.js` | Erzeugt `fonts.css` aus den `@fontsource`-Paketen |
| `scripts/check-i18n.js` | prüft die Übersetzungen eines Spiels oder des Hubs (`npm run check -- <slug|hub>`) |
| `scripts/serve.js` | `node packages/core/scripts/serve.js <ordner> <präfix>`: kleiner Server für Tests und Vorschau |

Veröffentlicht wird alles unter `/assets/core/` jeder Seite (`core.css`, `sheet.css`, `play.css`, `core.js`, `share.js`,
`quiz.js`, `quiz-list.js`, `quiz-types.js`, `play.js`, `qrcode.js`, `fonts.css`, `fonts/`; `sheet.css` nur mit `scoresheet`, `play.css`/`play.js` nur mit `play` in `pages`). Die Texte für Schalter, Teilen-Box, Quiz und
Seitenreiter kommen aus `i18n/standard/`; ein Spiel kann jeden davon in seinen eigenen i18n-Dateien
überschreiben (z. B. `shH`). `foot` (Zeile über dem Footer) hat nur ein Spiel, das eine eigene will.

Erwartete Daten einer Seite: `site` (aus `lib/site.js`), für Sprachmenü und Footer außerdem `lang`
(mit `t` = Texte) und `languages`; bei Spielen setzt das Plugin `site` und `languages` als globale
Daten (aus `lib/game.js`).

## Spielkarten und Würfel

- Karten (`card.njk`) haben französische Farben (♣ ♠ ♥ ♦) und internationale Buchstaben
  (A, K, Q, J) – in allen Spielen gleich, auch wenn die Texte deutsche Namen nutzen (Bube, Dame …).
  Ein Spiel mit anderen Rangnamen setzt nur die Buchstaben über seine Texte (z. B. Schafkopf
  `rules.rO`/`rU`).
- Würfel (`dice.njk`) zeigen 1–6 Augen.

## Offene Punkte

Was ein einzelnes Spiel selbst gebaut hat und in den Core kommt, sobald ein zweites Spiel es braucht:

- **Bayerische Kartenbilder** (Eichel, Gras, Herz, Schellen; Ober, Unter, Sau) gibt es noch nicht.
  Schafkopf nutzt deshalb die französischen Farben.
- **Bereits verschoben:** geworfene Würfel im Kopf (`.throw`), Würfel/Block im Steckbrief
  (`.fs-dice`, `.die.fs`, `.fs-sheet`, `sheetIcon()`), offener Würfel (`.die.open`), Prüfbox „Was darf drauf?“ (`.check`),
  Mini-Karte (`chCard()`), Tabellen (`.tariff`), Trumpfreihen & Beispielhände (`.trumps`, `.hands`, `.ch-trumps`),
  Würfe & Chancen (`.rolls`, `.odds`), Info-Kacheln (`.decks`), `.rulecards.two` / `.rulecard.wide`, `.note` und `.rules strong`,
  die Grafiken der Regel- und Strategieseiten mit ihrem bisherigen Aussehen (`figures.njk` + `12-figures.css`: `dealScene`,
  `phaseSteps`, `cardSquare`, `scoreRows`, `cardSum`, `drawPiles`, `check`, `playExample`, `pointScale`, `handPoints`,
  `finesse`, `rankLadder`, `swapCards`, `rolls` mit Ziel).
- **Becher** (King’s Cup, Makro `cup()` in `games/kingscup/src/_includes/ring.njk`): beim zweiten
  Trinkspiel hierher verschieben.

## Keine externen Ressourcen

Die Seiten laden nichts von fremden Servern (kein Google Fonts, kein CDN):

- **Schriften** kommen aus dem npm-Paket `@fontsource/manrope` (SIL Open Font License 1.1).
  Ausgeliefert werden nur die in `data/fonts.js` gelisteten Schnitte und Zeichensätze; dank
  `unicode-range` lädt der Browser nur, was eine Sprache wirklich braucht.
- **QR-Code** erzeugt `qrcode-generator` (MIT), veröffentlicht als `/assets/core/qrcode.js`.

Einzige Ausnahme ist ein Tracking, falls es beim Build über Umgebungsvariablen eingeschaltet wird
(siehe [Root-README](../../README.md#tracking)).

## Offline

Nach dem ersten Besuch funktionieren die Spielseiten auch ohne Netz (inklusive aller Sprachen,
Quiz und QR-Code):

- Das Eleventy-Plugin schreibt nach jedem Build `_site/sw.js` aus der Vorlage `assets/sw.js` und
  trägt die Liste aller gebauten Dateien sowie einen Hash über deren Inhalt ein. Ändert sich etwas,
  bekommt der nächste Besuch eine neue Cache-Version und der alte Speicher wird gelöscht.
- HTML-Seiten kommen zuerst aus dem Netz (Updates sind sofort da) und nur offline aus dem Cache;
  CSS, JavaScript, Schriften und Icons kommen aus dem Cache.
- Beim Entwickeln mit `npm start` ist der Service Worker ebenfalls aktiv: geänderte CSS- oder
  JS-Dateien erscheinen deshalb ggf. erst nach einem zweiten Neuladen (oder in den DevTools
  „Update on reload“ aktivieren).

## Sprachen und Fallbacks

Englisch ist Standard und liegt unter `/`, jede andere Sprache unter `/<code>/`. Eine Sprache muss
nur die Texte enthalten, die sie wirklich braucht: fehlende Texte kommen der Reihe nach aus ihren
`fallback`-Sprachen (`lib/languages.js`) und zuletzt aus Englisch (`es-419` enthält z. B. nur die
Abweichungen von `es`).

**Aufbau:** ein Ordner pro Sprache, eine Datei pro Seite (`lib/texts.js`): `i18n/<code>/common.json`
(Texte der obersten Ebene) und je Seite eine Datei, die wie ihr Key heißt (`rules.json` → `rules`,
ebenso `strategy`, `quick`, `sheet`, `quiz`; im Hub je Hub-Seite, z. B. `offline.json`). Beim Lesen ergeben sie
zusammen ein Objekt; ein Key darf nur in einer Datei stehen. `check-i18n` lehnt Seiten-Keys in `common.json` ab.

**Neue Sprache:** Ordner `i18n/<code>/` anlegen und den Code in `languages` der `game.json`
eintragen (Ablauf: [`docs/alle-sprachen.md`](../../docs/alle-sprachen.md)).

**Prüfung:** `npm run check` (Teil von `npm run build`, `scripts/check-i18n.js`) prüft
automatisch alle `.njk`-Dateien in `src/` und im Core. Streng für `en` und `de` (Fehler bei
fehlenden oder überzähligen Texten), für weitere Sprachen als Warnung. Platzhalter (`{mine}` …),
unbalancierte/abweichende HTML-Tags, tote `#abschnitt`-Links und Abweichungen zwischen `game.json`
und den JSON-Dateien sind in allen Sprachen Fehler. Nummerierte Texte (`faq1q`, `var1`, `playS1h` …)
sind ein Fehler; Werte, die kein Text sind (Antwort und Bild einer Quizfrage), müssen in jeder Sprache
gleich sein. Für Regeln, Strategie und Kurzanleitung prüft es den Inhalt in der `game.json`: jeder
Abschnitt hat `rules.nav.<id>` / `strategy.nav.<id>`, jeder Text-Key existiert, jeder Sonderfall
(`{ "figure" }`) ist ein Makro der Seitendatei und jedes Makro dort wird genutzt; `{ "steps": "<abschnitt>S" }`
braucht den Abschnitt.
