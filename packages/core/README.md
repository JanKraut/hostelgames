# @hostelgames/core

Gemeinsamer Kern aller Seiten im Monorepo (Spiele und Hub). Was hier liegt, sieht und verhält sich in
jedem Spiel gleich. Ein Spiel ersetzt Teile nur über die Steckplätze (`art/<steckplatz>.astro`, `lib/slots.js`).
Gebaut wird alles von einem Astro-Projekt im Root (`astro/`); der Core liefert die Komponenten, das Layout und
alles, was unabhängig vom Generator ist (`lib/`).

| Pfad | Inhalt |
| --- | --- |
| `components/` | Astro-Komponenten aller Seiten, eine pro Datei, Import über `@hostelgames/core/components` (`index.js`); Props und Zweck stehen oben in jeder Datei, Übersicht in [`docs/core-components.md`](../../docs/core-components.md). Kopf jeder Seite: `SiteHead.astro` (Menü „Alle Spiele“, QR-Button, Hell/Dunkel, Sprachmenü; bei Spielen Name, Anhänger und Links zu den Seiten aus `pages` der game.json; Steckplätze `logo`, `nav`, `menu` für den Hub), `GameLogo.astro`, `LangMenu.astro`, `ThemeSwitch.astro`, `Flag.astro`, `GameFooter.astro` (Spielseiten: Logo mit Zeile über Hostelgames, „Nicht schon wieder <Spiel>?“ mit Würfel und „Alle Spiele A–Z“, Seiten des Spiels, Impressum/Datenschutz, Cookie-Einstellungen, Sprachmenü; hostelgames.com hat `hub/components/HubFooter.astro`), `TrackingHead.astro`, `ConsentBanner.astro` (Einwilligungsbanner), `CookieSettings.astro` (Knopf „Cookie-Einstellungen“ für die Footer, öffnet den Banner wieder; nur mit Tracking), `LangRedirect.astro` (englische Startseite → gespeicherte Sprache), `ShareSection.astro` + `ShareContent.astro` (Teilen-Box mit QR-Code). Unter der Kopfzeile je nach Seite (`head` aus `lib/routes.js`) `HeadHero.astro` (Regeln, Strategie, Kurzanleitung: Titel, Einleitung, Bild aus `art/hero-art.astro` des Spiels, Ziel, auf der Regelseite der Steckbrief `Factsheet.astro`), `HeadScoreSheet.astro`, `HeadBotGame.astro`, `GameHeadNotFound.astro` (404). Steckbrief-Teile `FactsheetPlayers.astro`, `FactsheetGear.astro` kann ein Spiel ersetzen. `Quiz.astro` (Übungsquiz am Ende der Regelseite und Kurzanleitung; Bild der Frage `QuizStage.astro`, ersetzbar über `art/quiz-stage.astro`; Daten aus anderen Texten über `art/quiz-data.astro`). Karten und Würfel: `Card`, `CardBack`, `CardStack`, `CardRow`, `AnyCard`, `CheatCard` (Mini-Karte), `Suit` (eine Farbe, auch bayerisch), `DiceFace` (ein Würfel), `Dice` (Würfelreihe), `ScoreSheetIcon`, `Cup`, `ShitheadCard`. Bausteine: `ContentSection`, `SectionBar`, `GameSectionBar` (vom Layout), `Steps`, `Variants`, `Faq`, `StrategyTips`, `Mistakes`, `NextSteps` (vom Layout), `DecisionTree`, `ScoreSheetCta`, Kurzanleitung `CheatSheet`, `CheatRule`, `CheatBlock`, `CheatRows`, `CheatVals`, `CheatSpecials`, `CheatPowers`, `CheatTrumps`, `CheatLegend`, `CheatNote`. Bilder: `SpecialCards`, `RuleCards`, `CardPoints`, `ScoreTable`, `TrumpRows`, `ExampleHands`, `DiceRolls`, `DiceOdds`, `DealScene`, `PhaseSteps`, `CardSquare`, `ScoreRows`, `CardSum`, `DrawPiles`, `TopCardCheck`, `ExampleMove`, `PointScale`, `HandPoints`, `Finesse`, `RankLadder`, `SwapCards`. Seiten aus Daten: `ContentPage.astro` + `ContentBlock.astro`. Logo: `Logomark.astro`, `LogomarkLine.astro` (erzeugt von `scripts/build-logo.py`) |
| `layouts/Game.astro` | Seitenrahmen jeder Spielseite: Kopf (`gameHead` in `lib/view.js`), Kopfzeile, Abschnittsleiste, `<main>` (Attribute je Seite: `mainAttributes` in `lib/view.js`) mit dem Inhalt der Seite und am Ende den Weiter-Kästen und der Teilen-Box, Footer; erkennt optionale Dateien (`favicon.ico`, `apple-touch-icon.png`, `manifest.webmanifest`, `og-image.png`). Werkzeug-Seiten eines Spiels setzen ihren Inhalt hinein (`styles`, `scripts`, `classicScripts`) |
| `assets/css/` | Gemeinsames Design, aufgeteilt nach Bereichen: `01-tokens` (Farben hell/dunkel, Schrift), `02-base` (Basis, Layout), `03-game-pieces` (Spielmaterial: Spielkarten, Shithead-Karte, Holztisch, Becher, Würfel, Steckbrief-Symbole), `04-hero`, `05-sitehead` (Kopfzeile, Menüs, Anhänger, Sprachmenü, Flaggen), `06-footer-consent`, `07-switch-share-cta` (Hell/Dunkel, Teilen-Box, QR-Popup, CTA-Knöpfe), `08-factsheet`, `09-blocks` (Kartenfächer, Ziel, Abschnittsnavigation, Schritte, Entscheidung, FAQ …), `10-quickstart`, `11-quiz`, `12-figures`. Nach jedem Build zu `/assets/core/core.css` zusammengefügt (`lib/output.js`). `sheet.css` (Online-Block) wird einzeln veröffentlicht und nur auf `scoresheet/` geladen. Nur die Datei des Bereichs öffnen, den man ändert. Ein Spiel ändert Styles in seiner `styles.css` |
| `assets/core.js` | Hell/Dunkel-Schalter, Menüs der Kopfzeile (Sprache merkt es sich), zufälliges Spiel, öffnet die Suche, registriert den Service Worker |
| `assets/browser.js` | Browser-Helfer (veröffentlicht als `assets/core/browser.js`): sicherer `localStorage`-Zugriff (`readStorage`, `writeStorage`, `readJson`, `writeJson`) und Screen Wake Lock (`createWakeLock`) mit Re-Acquire bei Tab-Wechsel (genutzt von Online-Block, „Wer fängt an?“ und „Würfel online“) |
| `assets/dice.js` | Gemeinsamer Würfel-Baustein (veröffentlicht als `assets/core/dice.js`): fairer Zufall über `crypto.getRandomValues` (`randomInt`, `rollDie`), DOM-Würfel wie `DiceFace.astro` (`makeDie`, `setDie`) und Wurf-Animation mit Rücksicht auf „Bewegung reduzieren“ (`animateDice`, `reducedMotion`; genutzt von „Wer fängt an?“ und „Würfel online“) |
| `assets/service-worker-template.js` | Vorlage des Service Workers (offline), wird pro Seite mit Dateiliste und Hash gefüllt und als `sw.js` geschrieben (Name bleibt, Browser der Besucher haben ihn registriert) |
| `assets/scoresheet.js` | Online-Block (veröffentlicht als `assets/core/scoresheet.js`): Speicher in `localStorage`, Ansichten „Neues Spiel“, Block und Endstand, Spielerliste, Letzte Spiele, Rückgängig, Eingabe-Dialog, Hilfen (`el`, `fill`, `choices` …). Das Spiel liefert in seinem `assets/scoresheet.js` nur seine Regeln und ruft `startSheet(...)` auf (Vertrag oben in der Datei), Beispiel: Kniffel. Rahmen der Seite: `components/ScoreSheet.astro` (Zusatztexte per Prop `extra`) |
| `assets/scoresheet-rounds.js` | Blöcke mit Runden: `roundsRules(config)` (allgemein, Beispiel: Schafkopf) und `cardRoundsRules(config)` (alle schreiben die Kartensumme auf, der Niedrigste gewinnt, Ansager mit Strafe, Punktegrenze, optional „genau 100 → 50“; Beispiele: Cabo, Cambio) |
| `components/BotGame.astro`, `assets/play.js`, `assets/css/play.css` | Rahmen des Spiels gegen Bots (Seite `pages/play.astro` eines Spiels, nur wenn `play` in `pages` steht): Einstellungen (Name, Bots, Schwierigkeit), Kopfzeile am Tisch, Spielende, Statistik. Das Spiel liefert den Tisch (Inhalt der Komponente), Engine, Bots und sein `assets/game/ui.js`, das `startPlay({ stats, start, stop })` aus `/assets/core/play.js` aufruft (Vertrag oben in der Datei); Einstellungen und Statistik im `localStorage`. Standardtexte `game.*` in `i18n/standard/`. Beispiel: Shithead |
| `assets/quiz.js` | Ablauf des Übungsquiz (veröffentlicht als `assets/core/quiz.js`): Buttons, Rückmeldung, nächste Frage, Punktestand, dazu `cardHTML`, `pick`, `fill`, `RANKS`, `SUITS`. Dazu für das Bild `cardsHTML` (mehrere Karten), `dieHTML`, `claim` (Behauptung unter der Karte) und `quizData` (`#quiz-data`). Das Spiel liefert in seinem `assets/quiz.js` nur `deal` (neue Frage) und `judge` (richtig?) und ruft `startQuiz({ deal, judge })` auf, Beispiele: Shithead (zwei Karten), King’s Cup (Karte mit Behauptung), Jule (Würfel) |
| `assets/quiz-list.js` | Quiz ohne JavaScript im Spiel (veröffentlicht als `assets/core/quiz-list.js`): stellt die Fragen aus `quiz.questions` in zufälliger Reihenfolge (jede einmal, bevor eine wiederkommt). Frage: `q`, `a` (true = Ja), `why`, Bild `cards` (`"10♥"`), `dice` (1–6), `claim`. `a`, `cards`, `dice` sind in jeder Sprache gleich (`npm run check`) |
| `assets/quiz-types.js` | Fertige Quiztypen für mehrere Spiele (veröffentlicht als `assets/core/quiz-types.js`): `beatQuiz` (Asshole, President), `claimQuiz` (Cabo, Cambio), `trumpQuiz` (Doppelkopf, Schafkopf); das Spiel gibt nur Karten und Regeln an |
| `assets/share.js` | Auf jeder Seite: QR-Popup oben, Teilen-Box: QR-Code (mit `qrcode-generator`, veröffentlicht als `assets/core/qrcode.js`), Link kopieren, Teilen |
| `assets/search.js` | Suchfenster (`components/SearchBox.astro`), von `core.js` beim ersten Öffnen geladen: liest den Suchindex dieser Domain und der anderen Domains, siehe [Suche](../../README.md#suche) |
| `lib/sitemap.js` | `sitemap.xml` und `robots.txt` nur für den Hub (inkl. Live-Spiele ohne eigene Domain, Option `sitemap` in `astro/target.js`) und Live-Spiele mit eigener Domain; geschrieben von `lib/output.js` |
| `lib/manifest.js` | Erzeugt `/manifest.webmanifest` automatisch aus `game.json` (Name), `tagline` der englischen Texte (Beschreibung) und vorhandenen App-Icons (`scripts/generate-icons.js`), sofern das Spiel kein eigenes `manifest.webmanifest` in seinem Ordner hat |
| `lib/game.js` | `@hostelgames/core/game`: `site` und `languages` des Spiels im aktuellen Ordner (aus `game.json` und `i18n/`), für check-i18n und Tests |
| `config/playwright.js` | Playwright-Konfiguration jedes Spiels. Spiele haben keine eigene: `scripts/run.js` startet Playwright im Ordner des Spiels mit `--config` auf diese Datei (Pfade relativ zum Spielordner) |
| `data/fonts.js` | Schrift (Manrope, selbst gehostet), Schnitte und Zeichensätze |
| `data/tracking.js` | Tracking per Umgebungsvariablen, siehe Root-README |
| `data/legal.js` | Links zu Impressum und Datenschutz (mut-im-rucksack.de); Texte dazu und des Einwilligungsbanners: `legal.*` in `i18n/standard/` |
| `lib/next.js` | Weiter-Kästen am Ende jeder Spielseite (Regeln, Strategie, Quickstart, Online-Block, Spielen): welche zwei Seiten, in welcher Reihenfolge, und wo die Texte `cta<Ziel>H/P/Btn` gesucht werden (erst die Seite selbst, dann Standard `next.*`, dann die anderen Seiten). Das Layout setzt sie, `check-i18n` verbietet eigene, `siteTests` prüft die Links jeder Seite |
| `lib/nav.js` | Texte (`i18n/<sprache>.json`, Rest Englisch) und Ziele des Menüs „Alle Spiele“ (Übersichtsseiten des Hubs, Ordner aus `<key>.slug` in `hub/i18n/`, Zuordnung in `HUB_PAGES`; Sprache ohne Hub-Fassung → Englisch); `POPULAR` (Liste „Beliebt“), `SEARCH` (Suche ein-/ausschalten, Grundgerüst ist da), `similar()` (verlinkt sichtbare Hostelgames-Spiele im Steckbrief) |
| `i18n/` | Texte des Kopfes und Menüs, eine Datei pro Sprache (es-419 und pt-br nur Abweichungen), in allen Sprachen vollständig |
| `i18n/standard/` | Standardtexte aller Seiten: Teilen-Box (`sh…`), Online-Block (`sheet.…`: Spielerliste, Letzte Spiele, Endstand, Runden, Setup-Felder), Seitennamen (`pgLabel`, `pgRules`, `pgStrategy`, `pgQuick`, `pgSheet`, `pgAdults`), `navLabel`, Hell/Dunkel (`themeSwitch`), 404 (`nf…`), Quiz (`quiz.yesBtn`, `quiz.noBtn`, `quiz.right`, `quiz.wrong`, `quiz.yes`, `quiz.no`, `quiz.score`), Beschriftungen des Steckbriefs (`info.…`), Standardüberschriften der Seiten (`rules.nav.setup`/`setupH`, `dealH`, `nav.variants`/`varH`, `nav.faq`/`faqH`, `nav.practice` (Quiz in der Leiste), `sheetCtaBtn`; `strategy.principleNav`/`principleH`, `mistakesNav`/`mistakesH`; Weiter-Kästen `strategy.ctaRulesH`/`ctaRulesBtn`/`ctaQuickH`/`ctaQuickBtn`, `quick.ctaStratH`/`ctaStratBtn`/`ctaRulesH`/`ctaRulesBtn`; `sheet.h1`). `createLanguages` legt sie unter die Texte der Seite, die Seite gewinnt. Alle 15 Sprachen vollständig (`es-419` und `pt-br` nur Abweichungen) |
| `lib/site.js` | `createSite(game.json, { origin, pathPrefix })`: Adresse und Pfad-Präfix (Standard aus `SITE_ORIGIN` / `SITE_PATH_PREFIX`) |
| `lib/games.js` | Liste aller Spiele aus `games/*/game.json`, prüft jede `game.json` (Felder: Root-README) und ihre Seitendateien (`PAGES`), `visibleGames(site)` blendet Entwürfe live aus, `gameTitle(game, code)` Name und Tagline eines Spiels in einer Sprache (`name`/`h1` und `tagline` aus `common.json`, Rückfall Englisch, dann `game.json`) – daraus füllt der Hub `t.games` |
| `lib/languages.js` | Alle Sprachen (Flagge, Name, Fallback, Menü-Reihenfolge); `createLanguages(site, i18nDir)` baut daraus die Sprachen eines Spiels |
| `test/` | Tests ohne Browser: `npm test -w @hostelgames/core`; `components.test.js` rendert einzelne Komponenten (`test/render.js`, Astros Container-API) |
| `testing/playwright.js` | `@hostelgames/core/testing` für die Playwright-Tests der Spiele: `test` (scheitert bei JavaScript-Fehlern), `pathOf`, `open`, `siteTests({ languages, site, quiz })` – alles, was jedes Spiel braucht, gesteuert über `game.json` (Kopf, Menüs, Flaggen, externe Links, Asset-Versionierung, QR-Popup, Footer, Self-Contained/Icons/Manifest, Offline-Smoketest, Ohne-JS, Teilen-Box, #-Links, schmale Handys, Reiter, Steckbrief, FAQ, Sprach-Weiterleitung, 404, Structured Data) und das Übungsquiz auf den Seiten in `quiz` |
| `lib/figures.js` | `@hostelgames/core/figures`: Helfer für die Daten der Sonderfälle eines Spiels (`games/<slug>/figures.js`): `cardValues`, `numberedRows`, `textCards`, `oddsItems`, `escapeHtml`. Die Seitendateien bekommen die Daten als `figures` (`Astro.locals.hg.figures`) |
| `lib/view.js` | Was die Komponenten zeigen, ohne Komponente berechnet: Kopf einer Spielseite (`gameHead`: noindex, Canonical, Sprachen, og:image, JSON-LD aus `gameStructuredData` – WebSite je Sprache, Article auf Regeln, Strategie und Kurzanleitung, BreadcrumbList –, Stylesheets, Abschnittsleiste), Seiten-Reiter (`pageTabs`), Sprachmenü und Weiterleitung, Titel des Kopfbereichs (`heroTexts`), Steckbrief (`factsheetOf`), Abschnittsleisten (`secnavLinks`, `sectionNavItems`), Quiz (`quizOf`), Bot-Spiel-Einstellungen, rote Farben (`isRed`), Würfelaugen (`diePips`), vorgeladene Schriften (`CORE_FONTS`). Regel: Komponenten geben nur aus – Listen bauen, Texte über berechnete Keys suchen, Entscheidungen über mehrere Werte gehören hierher |
| `lib/content.js` | Inhalt von Regeln, Strategie, Kurzanleitung, „Mehr“ und Varianten als Daten (`sections`, `strategySections`, `quickstart`, `moreSections`, `variantsSections`, `adultsSections` der game.json): Aufbau oben in der Datei, Prüfung (`contentProblems`), Texte (`sectionsOf`, `quickOf`), Sonderfälle (`figuresOf`). Die Seite baut `components/ContentPage.astro`; Sonderfälle sind Teile der Seitendatei des Spiels (`figures/<seite>.astro`) |
| `lib/slots.js` | Steckplätze: welche Core-Bausteine ein Spiel mit `art/<steckplatz>.astro` ersetzen darf (`SLOTS`); `slotProblems` meldet Dateien in `art/`, die weder Steckplatz sind noch vom Spiel genutzt werden (`npm run check`, Core-Test) |
| `lib/routes.js` | Alle Seiten mit Adresse, unabhängig vom Generator: `gameRoutes` (Seiten eines Spiels je Sprache, Titel/Beschreibung aus `seo`), `hubRoutes` (Startseite und Hub-Seiten mit übersetztem Ordner aus `<key>.slug`), `SUBPATHS`, `translatedSubpaths`; daraus baut `astro/target.js` die Seiten des Builds |
| `lib/output.js` | Was ein Build außer den Seiten enthält, unabhängig vom Generator: `siteFilesOf` (optionale Dateien einer Seite), `copiedFiles` (Core-Assets, Schriften, QR-Bibliothek, `assets/`, `favicon.ico`, Manifest/`.htaccess`), `writtenFiles` (`core.css`, Sitemap, Manifest), `finishBuild` schreibt sie nach dem Build und zuletzt den Service Worker (`astro/assets.js`) |
| `lib/urls.js` | Eine Adresse mit dem Pfad-Präfix ihrer Seite (`prefixUrl`), genutzt von `withPrefix` (`lib/site.js`, in Komponenten aus `Astro.locals.hg`) |
| `lib/fonts-css.js` | Erzeugt die `@font-face`-Regeln (Teil von `core.css`) aus den `@fontsource`-Paketen |
| `scripts/check-i18n.js` | prüft die Übersetzungen eines Spiels oder des Hubs (`npm run check -- <slug|hub>`) |
| `scripts/serve.js` | `node packages/core/scripts/serve.js <ordner> <präfix>`: kleiner Server für Tests und Vorschau |

Veröffentlicht wird alles unter `/assets/core/` jeder Seite (`core.css`, `sheet.css`, `play.css`, `core.js`, `browser.js`, `dice.js`, `share.js`, `search.js`,
`quiz.js`, `quiz-list.js`, `quiz-types.js`, `play.js`, `qrcode.js`, `fonts/`; `sheet.css` nur mit `scoresheet`, `play.css`/`play.js` nur mit `play` in `pages`). Die Texte für Schalter, Teilen-Box, Quiz und
Seitenreiter kommen aus `i18n/standard/`; ein Spiel kann jeden davon in seinen eigenen i18n-Dateien
überschreiben (z. B. `shH`). Der Footer zeigt `foot` eines Spiels nicht mehr (seit dem neuen Footer, Dez. 2026).

Was eine Komponente über die Seite weiß, steht in `Astro.locals.hg` (gesetzt von `astro/page.astro`): `site`
(aus `lib/site.js`), `lang` (mit `t` = Texte), `t`, `languages`, `subpath`, `nav`, `siteFiles`, `assetVersion`, bei
Spielen `game`, `figures` (Daten aus `figures.js`), `art` (Steckplätze) und `special` (Seitendatei), beim Hub
`views`, `route` und `textKey`. Reine Bausteine (Karten, Listen, Bilder) bekommen alles über Props.

## Spielkarten und Würfel

- Karten (`Card.astro`) haben französische Farben (♣ ♠ ♥ ♦) und internationale Buchstaben
  (A, K, Q, J) – in allen Spielen gleich, auch wenn die Texte deutsche Namen nutzen (Bube, Dame …).
  Ein Spiel mit anderen Rangnamen setzt nur die Buchstaben über seine Texte (z. B. Schafkopf
  `rules.rO`/`rU`).
- Bayerische Karten (Schafkopf): `suit` ist der Name der Farbe – `eichel`, `gras`, `herz`, `schellen`. Diese Farben
  haben kein Schriftzeichen; `Suit.astro` (und `suitHTML` im Quiz) setzt ein leeres Element `.bav bav-<farbe>`,
  das CSS (`03-game-pieces.css`) zeichnet die Form (SVG als Maske) in ihrer festen Farbe: Eichel `--card-brown`,
  Gras `--card-green`, Herz `--card-red`, Schellen `--card-gold`. Ränge wie bei den französischen Karten über
  die Texte (Ober, Unter: `rules.rO`/`rU`).
- Würfel (`DiceFace.astro`, `Dice.astro`) zeigen 1–6 Augen.

## Offene Punkte

Was ein einzelnes Spiel selbst gebaut hat und in den Core kommt, sobald ein zweites Spiel es braucht:

- **Bereits verschoben:** geworfene Würfel im Kopf (`.throw`), Würfel/Block im Steckbrief
  (`.fs-dice`, `.die.fs`, `.fs-sheet`, `ScoreSheetIcon`), offener Würfel (`.die.open`), Prüfbox „Was darf drauf?“ (`.check`),
  Mini-Karte (`CheatCard`), Tabellen (`.tariff`), Trumpfreihen & Beispielhände (`.trumps`, `.hands`, `.ch-trumps`),
  Würfe & Chancen (`.rolls`, `.odds`), Info-Kacheln (`.decks`), `.rulecards.two` / `.rulecard.wide`, `.note` und `.rules strong`,
  die Grafiken der Regel- und Strategieseiten mit ihrem bisherigen Aussehen (Komponenten + `12-figures.css`: `DealScene`,
  `PhaseSteps`, `CardSquare`, `ScoreRows`, `CardSum`, `DrawPiles`, `TopCardCheck`, `ExampleMove`, `PointScale`, `HandPoints`,
  `Finesse`, `RankLadder`, `SwapCards`, `DiceRolls` mit Ziel), der Becher (`Cup`, King’s Cup und Hub).

## Keine externen Ressourcen

Die Seiten laden nichts von fremden Servern (kein Google Fonts, kein CDN):

- **Schriften** kommen aus dem npm-Paket `@fontsource/manrope` (SIL Open Font License 1.1).
  Ausgeliefert werden nur die in `data/fonts.js` gelisteten Schnitte und Zeichensätze; dank
  `unicode-range` lädt der Browser nur, was eine Sprache wirklich braucht.
- **QR-Code** erzeugt `qrcode-generator` (MIT), veröffentlicht als `/assets/core/qrcode.js`.
- **Suche:** liest neben dem eigenen Suchindex den der anderen eigenen Domain (hostelgames.com, shitheadgame.de), erst wenn
  jemand die Suche öffnet.

Einzige Ausnahme ist ein Tracking, falls es beim Build über Umgebungsvariablen eingeschaltet wird
(siehe [Root-README](../../README.md#tracking)).

## Offline

Nach dem ersten Besuch funktionieren die Spielseiten auch ohne Netz (inklusive aller Sprachen,
Quiz und QR-Code):

- Nach jedem Build schreibt `lib/output.js` (`finishBuild`, aufgerufen von `astro/assets.js`) `sw.js` aus der Vorlage `assets/service-worker-template.js` und
  trägt die Liste aller gebauten Dateien sowie einen Hash über deren Inhalt ein (ohne den Suchindex, der erst danach entsteht). Ändert sich etwas,
  bekommt der nächste Besuch eine neue Cache-Version und der alte Speicher wird gelöscht.
- HTML-Seiten kommen zuerst aus dem Netz (Updates sind sofort da) und nur offline aus dem Cache;
  CSS, JavaScript, Schriften und Icons kommen aus dem Cache.
- Beim Entwickeln mit `npm start` (Astro-Dev-Server) gibt es keinen Service Worker: Assets kommen direkt aus den
  Quellen (`astro/assets.js`), Änderungen an Texten, `game.json` und `figures.js` laden die Seite neu.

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
automatisch alle `.astro`-Dateien des Spiels (bzw. Hubs) und des Cores. Streng für jede Sprache, die das Spiel
(bzw. der Hub) hat: fehlende oder überzählige Texte sind ein Fehler. Platzhalter (`{mine}` …),
unbalancierte/abweichende HTML-Tags, tote `#abschnitt`-Links und Abweichungen zwischen `game.json`
und den JSON-Dateien sind in allen Sprachen Fehler. Nummerierte Texte (`faq1q`, `var1`, `playS1h` …)
sind ein Fehler; Werte, die kein Text sind (Antwort und Bild einer Quizfrage), müssen in jeder Sprache
gleich sein. Für Regeln, Strategie und Kurzanleitung prüft es den Inhalt in der `game.json`: jeder
Abschnitt hat `rules.nav.<id>` / `strategy.nav.<id>`, jeder Text-Key existiert, jeder Sonderfall
(`{ "figure" }`) ist ein Teil `{name === "<name>" && …}` der Seitendatei und jeder Teil dort wird genutzt; `{ "steps": "<abschnitt>S" }`
braucht den Abschnitt.
