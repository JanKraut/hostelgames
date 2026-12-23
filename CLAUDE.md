# Hostelgames

Monorepo für Spiel-Webseiten (Astro 7, ein Astro-Projekt für Hub und alle Spiele, JavaScript ohne TypeScript, npm-Workspace für den Core, Node 24).
Hub hostelgames.com, jedes Spiel optional auf eigener Domain. Details: `README.md`.

- `astro/` das Astro-Projekt (`astro.config.mjs` → `astro/config.js`): welche Seiten ein Build enthält (`target.js`),
  die eine Route für alle Seiten (`page.astro`), Dateien neben den Seiten (`assets.js`).
- `packages/core/` Gemeinsames (`@hostelgames/core`): Design (`assets/css/`, je Bereich eine Datei, wird zu `core.css`),
  Layout (`layouts/Game.astro`), Komponenten (`components/*.astro`, Import über `@hostelgames/core/components`):
  Hero, Steckbrief, Karten (`Card.astro`), Würfel (`DiceFace.astro`), Bausteine, Bilder, Quiz (`Quiz.astro`), 404-Seite,
  Teilen-Box, Sprachmenü, Footer, Tracking; dazu `site`/`languages`/Sitemap, Playwright-Konfiguration für alle Spiele
  (`config/playwright.js`), `check-i18n` und `siteTests`. Gemeinsames gehört hierher, nicht ins Spiel.
- `hub/` hostelgames.com, listet `games/*/game.json`. **Neue Hub-Seite:** Eintrag im Seitenregister `hub/lib/pages.js` (Typ, Abschnitte, Menü/Footer) und Texte `hub/i18n/<code>/<key>.json` – keine eigene Seitendatei (eine pro Typ in `hub/pages/`). **Artikel im Guide:** `hub/guide/<id>/<code>.md`, Aufbau in `docs/vorlage-guide-artikel.md`.
- **Markenspiele** (UNO, Skyjo …): `hub/commercial/<id>/<code>.md` – nur Link zu den Originalregeln und eigener Text,
  nie Regeln nacherzählen. Aufbau in `docs/vorlage-markenspiel.md`.
- `games/<slug>/` ein Spiel mit eigener `CLAUDE.md` (nur Spielregeln, feste Begriffe und
  Regeln für Besonderheiten). Welche Dateien besonders sind, steht nur im `README.md` des Spiels.
  `game.json` ist die einzige Quelle für `category`, `domain`, `status`, `languages`, `pages` und
  `related`. Ändern sich `status` oder `domain`: `npm run readme` (Tabelle „Alle Spiele“ im Root-`README.md`).
  `related` immer gegenseitig eintragen (A nennt B, B nennt A).
- Aufbau der `CLAUDE.md` eines Spiels: Vorlage `docs/vorlage-spiel-claude.md`.
- Ordner = Domain ohne Endung (`shitheadgame.de` → `shitheadgame`, ohne Domain: `slug`).

Neues Spiel: `npm run new-game -- <slug> --name "Name" [--family trick|shedding|climbing|golf|dice|drinking] [--domain https://…]`
(Familien: `npm run new-game -- --families`), dann nur die
`TODO`-Texte (de + en, `npm run check -- <slug>` listet sie), `CLAUDE.md` und Bilder füllen. Kein anderes Spiel als Vorlage lesen.
Verfügbare Core-Komponenten, CSS-Klassen, Tokens, Standard-Keys und Quiz-/Block-Helfer: `docs/core-components.md` (statt `packages/core/` einzeln zu lesen).

Vor jedem Commit: `npm run check -- <slug>`, `npm run build -- <slug>`, `npm test -- <slug>` (am Hub: `hub` statt `<slug>`).

Lesesperre (`.claude/settings.json`): `package-lock.json`, `_site/`, Bilder (`*.png`, `*.ico`) und die
erzeugten `Logomark*.astro` nicht lesen (Logo neu: `packages/core/scripts/build-logo.py`).

## Feste Regeln
- **Bei Arbeit an einem Spiel nur Dateien in `games/<slug>/` ändern.** Fehlt etwas im Core, Jan fragen.
- **Komponenten geben nur aus:** Listen bauen, Texte über berechnete Keys suchen und Entscheidungen über mehrere Werte gehören in JavaScript – Core: `packages/core/lib/view.js`, Hub: `hub/lib/` (`data.js`, `view.js`), Sonderfälle eines Spiels: `games/<slug>/figures.js` (aufgerufen als `figures.<name>(t)`), nicht in `.astro`.
- **Adressen ab der Wurzel der Seite schreiben, im Attribut eines HTML-Elements immer über `withPrefix()`** (aus `Astro.locals.hg`): `href={withPrefix(lang.path + "scoresheet/")}`, `src={withPrefix("/assets/…")}` – nur so kommt der Pfad-Präfix (Vorschau, hostelgames.com/<ordner>/) dazu, nichts schreibt das fertige HTML um (`npm run check` meldet Adressen ohne). An Komponenten (`<ScoreSheetCta href={lang.path + "scoresheet/"} />`) ohne `withPrefix`, in Texten nur relativ (`strategy/`) oder `#anker`.
- **Core-Bausteine nur über die Steckplätze ersetzen** (`art/<steckplatz>.astro`, Liste in `packages/core/lib/slots.js`: `hero-art`, `factsheet-*`, `quiz-stage`, `quiz-data`, `notfound-art`); andere Dateien in `art/` sind eigene Teile und müssen vom Spiel importiert werden (`npm run check`).
- **Eigene Styles nur in `assets/styles.css`** (Ausnahme: Bot-Spiel in `assets/game/`).
- **Neue Seite:** in `pages` der `game.json` eintragen; Regeln, Strategie und Kurzanleitung entstehen aus `sections`, `strategySections` und `quickstart` der `game.json`, Werkzeug-Seiten brauchen ihre Datei (`pages/scoresheet.astro`, `pages/play.astro`, im Core-Layout `@hostelgames/core/layouts/Game.astro`).
- **Eigene Seite eines Spiels:** ein Name in `pages`, den der Core nicht kennt (z. B. `ideas`), mit `ideasSections`, `ideas.json` (`tab` = Name im Menü) und `seo.ideasT/D`. Nur, wenn es keine der bekannten Seiten ist.
- **Seitendateien (`figures/rules.astro`, `strategy.astro`, `quickstart.astro`) nur für Sonderfälle**, eine Datei pro Seite: je Sonderfall ein Teil `{name === "<name>" && …}`, aufgerufen mit `{ "figure": "<name>" }` in der `game.json` (Aufbau: `docs/core-components.md`, Übersicht `docs/sonderfaelle.md`, `npm run readme` aktualisiert sie). Absätze, Listen, Unterüberschriften, Schritte und Tipps nie als HTML, sondern als Baustein in der `game.json`.
- **Weiter-Kästen und Teilen-Box** setzt der Core auf jeder Seite (`packages/core/lib/next.js`) – nie selbst bauen.
- **Live gehen:** Neue Spiele bleiben `draft`, bis Jan sie freigibt (`status` in `game.json` nur auf Wunsch von Jan ändern).
- **Kein Spiel gegen Bots (`play`, Engine, Bots), solange Jan es nicht ausdrücklich für dieses Spiel sagt** – auch nicht als Entwurf oder Vorbereitung.
- **Eigene Grafik oder Funktion eines Spiels** (z. B. der Kartenring bei King’s Cup) bleibt
  im Spiel. Braucht ein zweites Spiel dasselbe, Jan vorschlagen, es in den Core zu verschieben
  (offene Punkte: `packages/core/README.md`).

## Einheitliches Spiel
- **Regelseite** mit festen Anker-IDs in dieser Reihenfolge: `setup`, `how-to-play`, spielspezifische
  Abschnitte (eigene IDs), `scoring` (falls es eine Wertung/ein Spielende gibt), `variants`, `faq`,
  danach das Quiz (`practice`, steht bei jedem Spiel in `sections`; Ausnahmen: `neverhaveiever`, `whiteelephant`). Abweichen nur mit gutem Grund, z. B.
  Grundlagen, ohne die man den Ablauf nicht versteht, vor `how-to-play` (Kartenwerte, Trümpfe, Reizen),
  oder was erst nach der Wertung passiert (Kartentausch vor der nächsten Runde) nach `scoring`. **Die Abschnitte stehen nur in `sections` der `game.json`** – mit ihrem Inhalt; daraus entstehen Seite und
  Abschnittsleiste (Beschriftung `rules.nav.<anker-id>`). Neuer Abschnitt: `{ "id", "h", "lead"?, "content" }` in `sections`, Text in `rules.nav`.
- **Strategieseite** genauso: Abschnitte mit Inhalt nur in `strategySections` der `game.json` (Beschriftung
  `strategy.nav.<anker-id>`, Standard für `principle` und `mistakes`), keine Mindestanzahl.
- **Kopfbild:** jedes Spiel hat ein eigenes (`art/hero-art.astro`).
- **Quiz:** Block am Ende der Regelseite und der Kurzanleitung, kein eigener Reiter (nicht bei `neverhaveiever` und `whiteelephant`: Partyspiele ohne Regelwissen zum Üben). Feste Fragen nur in `quiz.json`
  (`questions`: `q`, `a` true/false, `why`, Bild `cards`/`dice`/`claim`), ohne JavaScript; nur für
  Fragen, die das Spiel selbst erzeugt, `assets/quiz.js`.
- **Design:** keine Akzentfarbe pro Spiel oder Kategorie, keine neuen Farben – nur Core-Tokens, auch für
  Schatten und halbdurchsichtige Flächen (`--shade-NN`, `--light-NN`); `npm run check` warnt bei festen Farbwerten.

## Sprachen
- Englisch ist Referenz. Jede Textänderung in **allen Sprachen, die das Spiel (bzw. der Hub) schon hat** – erst `en`, dann `de`
  und die übrigen aus dem Englischen übersetzen; darin nur die Datei der Seite öffnen (`npm run check` bricht ab, solange ein Text fehlt):
  `i18n/<code>/` hat `common.json` (oberste Ebene) und je Seite eine Datei, die wie ihr Key heißt
  (`rules.json`, `strategy.json`, `quick.json`, `sheet.json`, `quiz.json`; Hub: je Hub-Seite, z. B. `offline.json`).
- **Neue Sprachen** außer `en` und `de` nur, wenn Jan es sagt (Ablauf: `docs/alle-sprachen.md`). `es-419` und `pt-br` enthalten nur Abweichungen von `es` bzw. `pt`.
- Feste Begriffe unter „Begriffe“ in der `CLAUDE.md` eines Spiels gelten in allen Sprachen: Ein
  Begriff ohne Übersetzung bleibt überall gleich (nicht übersetzen). Bei Paaren `en / de` die übrigen
  Sprachen aus dem englischen Begriff übersetzen und auf allen Seiten gleich verwenden.
- Einheitliches Key-Schema in jedem Spiel: oben `h1`, `tagline` (Zeile auf hostelgames.com), `sub`, `goal`, `seo`, `info`;
  Name und Tagline auf dem Hub kommen aus `h1` (bzw. `name`, wenn `h1` mehr als der Name ist) und `tagline` – nicht im Hub pflegen;
  alle Texte der Regelseite unter `rules` (Abschnittsleiste `nav.<anker-id>`, Standard für `setup`, `variants`, `faq`, `practice`;
  Abschnitte `setupH`, `setupLead` …; Listen sind Arrays, keine nummerierten Keys: `variants: ["…"]`,
  `faq: [{ "q", "a" }]`, Schritte `<abschnitt>S: [{ "h", "p" }]` mit der Anker-ID des Abschnitts (`setupS`, `playS` für `how-to-play`, `swapS` …,
  Baustein `{ "steps": "playS" }`); neuer Eintrag = neues Element im Array, in jeder Sprache gleich viele; in Seitendateien
  `r = t.rules`); weitere Seiten unter `strategy`, `quick`, `sheet`; Quiz alles unter `quiz` (`h`, `lead`, `q`, `next` …), 404 `nf…`.
- Standardtexte (Überschriften wie Aufbau, Varianten, FAQ, Fehler, Weiter-Kästen usw.) kommen aus
  `packages/core/i18n/standard/`. Im Spiel nur eintragen, wenn es etwas anderes sagt.
