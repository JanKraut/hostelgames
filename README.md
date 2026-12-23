# Hostel Games

Kartenspiele aus jedem Hostel der Welt: Regeln, Strategie, Spickzettel und Spiele gegen Bots,
mehrsprachig und offline-fähig. Ein Monorepo: alle Spiele teilen sich einen Core, damit Design und
Verhalten überall gleich sind. Pro Spiel gibt es einen Unterordner.

Hauptdomain **hostelgames.com** (Startseite + jedes Live-Spiel unter `/<path>/`) und zusätzlich
eine eigene Domain pro Spiel (z. B. shitheadgame.de). Für Entwürfe und PRs gibt es eine Vorschau
auf GitHub Pages: `https://jankraut.github.io/hostelgames/`, jedes Spiel in seinem Unterordner,
z. B. `https://jankraut.github.io/hostelgames/shitheadgame/`.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `packages/core/` | **`@hostelgames/core`**: gemeinsamer Kern aller Seiten, siehe [README](packages/core/README.md) |
| `astro/`, `astro.config.mjs` | **Ein Astro-Projekt** für Hub und alle Spiele: `target.js` (welche Seiten ein Build enthält: alles, nur der Hub oder ein Spiel), `page.astro` (die eine Route für alle Seiten, setzt den Kontext `Astro.locals.hg` mit `withPrefix`), `assets.js` (Dateien neben den Seiten: Core-Assets, `core.css`, Sitemap, Manifest, Service Worker), `search.js` (Suchindex, siehe [Suche](#suche)), `config.js` |
| `games/<slug>/` | Ein Spiel mit `game.json`, Texten, Sonderfällen, Bildern und Tests. |
| `hub/` | Startseite von hostelgames.com, listet automatisch alle Spiele aus `games/*/game.json` |
| `hub/lib/pages.js` | **Seitenregister** von hostelgames.com: jede Hub-Seite einmal mit ihrem Typ (`info-page`, `games-with-tag`, `games-in-category`, `games-a-z`, `games-by-players`, `games-by-language`, `games-with-scoresheet`, `guide-overview`, `commercial-overview`; Typ = Name der Seitendatei), optional `draft: true` (nur in der Vorschau) und was der Typ braucht (Tag, Abschnitte einer Infoseite …); dazu die Menüs „Finden“ (`FIND_MENU`) und „Mehr“ (`MORE_MENU`), Footer (`FOOTER`) und Schnellfilter der Startseite. Menü, Footer, „Weitere Spiele finden“, Sitemap, Adressen und Tests ergeben sich daraus. **Neue Hub-Seite:** Eintrag hier + Texte `hub/i18n/<code>/<key>.json`, keine neue Seitendatei |
| `hub/guide/` | **Guide**: ein Ordner pro Artikel, eine Markdown-Datei pro Sprache mit Kopfdaten (`slug`, `title`, `description`, `date`, `games`, `draft`). Übersicht (`hub/pages/guide-overview.astro`), Artikelseiten (`hub/pages/guide-article.astro`), Adressen, Sitemap und Tests entstehen daraus (`hub/lib/guide.js`). Vorlage: `docs/vorlage-guide-artikel.md`. Die Übersicht steht als Entwurf im Register (`draft: true`): nur in der Vorschau, auf hostelgames.com im Menü mit „bald“ |
| `hub/lib/combos.js` | **Kombi-Seiten** für Suchmaschinen (z. B. „Kartenspiele für 3 Personen“, `/de/kartenspiele/3-personen/`): jede Kombination ein Eintrag in `COMBOS`, Texte in `hub/i18n/<code>/combos.json`, eine Seitendatei für alle (`hub/pages/games-combo.astro`). Nicht im Header-Menü, verlinkt von Kategorie- und Filterseiten. `draft: true` hält eine Seite in der Vorschau |
| `hub/commercial/` | **Markenspiele** (UNO, Skyjo …): ein Ordner pro Spiel, eine Markdown-Datei pro Sprache – Link zu den Originalregeln des Verlags und eigener Text, keine nacherzählten Regeln. Übersicht (`hub/pages/commercial-overview.astro`) und Spielseiten (`hub/pages/commercial-game.astro`) entstehen daraus (` `category` in `en.md` (`cards`/`dice`/`drinking`) ordnet das Spiel ein: Abschnitt „Markenspiele“ auf der Kategorieseite, Filter „Markenspiele“ in „Alle Spiele A–Z“, gruppierte Übersicht. hub/lib/commercial.js`). Vorlage: `docs/vorlage-markenspiel.md`. Derzeit Entwurf (`draft: true` im Register): nur in der Vorschau |
| `hub/hub.json` | Domain und Sprachen (jede vollständig – `npm run check -- hub` bricht sonst ab) |
| `hub/lib/` | Daten und Ansichten des Hubs als reine Funktionen, unabhängig vom Generator: `data.js` (`hubData(site)`: Sprachen, Seiten aus dem Register mit `byType`, Kategorien, Spiele je Filter, Menü `MENU`), `view.js` (was jede Seite zeigt, in den Komponenten als `views.<name>(…)`, auch die strukturierten Daten jeder Seite: WebSite, FAQPage, ItemList, Article, BreadcrumbList), `site.js` und `languages.js` (Adresse und Sprachen für Tests und Übersetzungsprüfung). Tests: `hub/test/` (Unit-Tests, laufen mit `npm test -w @hostelgames/core`), `hub/tests/site.spec.js` (Browser-Tests aller Hub-Seiten in allen Sprachen, `npm test -- hub`, Config `hub/playwright.config.js`) |
| `hub/pages/<typ>.astro` | Eine Seitendatei pro Seitentyp, sie baut alle Seiten dieses Typs (`hubpages.byType.<typ>`), Inhalt aus `views.<typ in camelCase>` (`hub/lib/view.js`): `hub-home.astro` (Startseite), `info-page.astro` (Infoseiten wie „Offline spielen“ und „Wer fängt an?“ aus ihren Abschnitten im Register, Sonderteile in `components/HubFigures.astro`), die Listenseiten im gemeinsamen Rahmen `components/ListPage.astro` – `games-a-z.astro` (alle Spiele mit Filterknöpfen), `games-with-tag.astro` (Spiele mit einem Merkmal, z. B. „Schnelle Spiele“), `games-in-category.astro` (Karten-, Würfel-, Trinkspiele), `games-by-players.astro`, `games-by-language.astro`, `games-with-scoresheet.astro` (Online-Spielblöcke) – sowie `guide-overview.astro` und `guide-article.astro`. Adressen aus `hubRoutes` (`packages/core/lib/routes.js`), Rahmen `layouts/Hub.astro` (Kopf nur dort: `HeadStart.astro` / `HeadPage.astro`), Texte im i18n des Hubs. Der Ordner ist pro Sprache übersetzt (`<key>.slug`, z. B. `/who-goes-first/`, `/de/wer-faengt-an/`) |
| `hub/components/HubNav.astro`, `HubMenu.astro` | Menü von hostelgames.com (breit: Finden, Karten-, Würfel-, Trinkspiele, Mehr; Handy: Burger). Inhalt der Spielkategorien `MENU` in `hub/lib/data.js`, Texte in `menu.json`; Einträge ohne fertige Seite haben noch keinen Link |
| `scripts/new-game/` | Legt ein neues Spiel an (`npm run new-game`): `index.js`, Vorlage `template/`, Spielfamilien `families.js` und `families/` |
| `scripts/run.js`, `scripts/build-all.js` | Starten Prüfung, Build, Dev-Server und Tests eines Spiels oder des Hubs (`npm run build -- <slug|hub>` usw.) bzw. bauen alles nach `_site/`; Befehle gemeinsam in `scripts/lib/sites.js`, Astro über `scripts/astro.js` |
| `scripts/printables/` | Druckvorlagen (`npm run printables`): Spielblöcke als PDF mit Vorschaubild nach `hub/assets/print/`, Texte in `texts.js` |
| `scripts/compare/` | Vergleichsstand (`npm run compare`): baut einen älteren Stand und den Arbeitsstand und vergleicht beide |
| `scripts/readme-games.js` | Schreibt die Tabelle „Alle Spiele“ aus den `game.json`-Dateien |
| `scripts/ci/` | `plan.js` (mit Tests) bestimmt, welche Spiele getestet und deployt werden (geänderte Dateien) |
| `.github/workflows/ci.yml` | Build und Tests bei jedem Push und Pull Request; auf `main` danach **automatisches Deployment** auf Github Pages |

Einziger Workspace (npm) ist `packages/core`. Spiele und Hub sind keine eigenen Pakete: Sie haben keine
`package.json` und keine Konfiguration. Ein Astro-Projekt (`astro/`) baut alle; `scripts/run.js` startet Astro
für ein Spiel, den Hub oder alles und Playwright mit der Konfiguration aus dem Core (`packages/core/config/playwright.js`)
bzw. `hub/playwright.config.js`. Abhängigkeiten werden einmal im Root installiert. JavaScript, kein TypeScript.

### Aufbau eines Spiels

Alle Ordner unter `games/<slug>/` folgen demselben Grundgerüst. Alles Gemeinsame – Design, Schrift,
Seitenrahmen (`layouts/Game.astro`), Kopf/Footer, Sprachmenü, Seitenreiter, Teilen-Box, Steckbrief,
Quiz-Rahmen, 404-Seite, Sitemap, Offline-Service-Worker, `site`/`languages`, `check-i18n` und
Basis-Tests (`siteTests`) – kommt aus [`@hostelgames/core`](packages/core/README.md). Im Spiel selbst
liegen nur seine eigenen Inhalte:

| Pfad | Inhalt |
| --- | --- |
| `game.json` | Einzige Quelle für Name, Kategorie, Domain, Status, Sprachen, Seiten, Steckbrief, ähnliche Spiele |
| `figures/rules.astro`, `strategy.astro`, `quickstart.astro`, `more.astro`, `variants.astro`, `adults.astro` | nur die **Sonderfälle** der Seite, eine Datei pro Seite: je Sonderfall ein Teil `{name === "<name>" && …}`, aufgerufen mit `{ "figure": "<name>" }` in der `game.json`; ohne Sonderfälle keine Datei. Den Inhalt der Seite (Abschnitte, Absätze, Listen …) baut der Core aus `sections`, `strategySections`, `quickstart`, `moreSections` und `variantsSections` der `game.json` ([Aufbau](docs/core-components.md#inhalt-der-seiten-gamejson-packagescorelibcontentjs), Übersicht: [`docs/sonderfaelle.md`](docs/sonderfaelle.md)) |
| `figures.js` | optional: **Daten der Sonderfälle** (welche Karten, Werte und Texte eine Grafik zeigt, z. B. Kartenwerte, Tarif-Tabellen aus nummerierten Texten). Die Seitendateien (`figures/rules.astro` usw.) rufen sie als `figures.<name>(t)` auf und geben nur aus; Helfer in `@hostelgames/core/figures` (`cardValues`, `numberedRows`, `textCards`, `oddsItems`, `escapeHtml`) |
| `pages/scoresheet.astro`, `play.astro` | optionale Werkzeug-Seiten (ganze Seiten im Core-Layout), müssen zu `pages` in `game.json` passen |
| `art/hero-art.astro`, `factsheet-art.astro` | eigene Grafiken für Kopfbereich und Steckbrief, die **Steckplätze** (optional: `notfound-art`, `quiz-stage`, `quiz-data`, `factsheet-players`, `factsheet-gear`; Liste in `packages/core/lib/slots.js`); andere Dateien in `art/` sind eigene Teile des Spiels |
| `i18n/<code>/` | Texte pro Sprache, Referenz `en/`; eine Datei pro Seite: `common.json` (oberste Ebene: `h1`, `sub`, `goal`, `seo`, `info`, `nf…` …), `rules.json`, `strategy.json`, `quick.json`, `more.json`, `variants.json`, `adults.json`, `sheet.json`, `quiz.json` (Dateiname = Key) |
| `assets/favicon.svg`, `styles.css` | Favicon und eigene Styles zusätzlich zu `core.css`, veröffentlicht unter `/assets/` (optional z. B. `quiz.js`, `scoresheet.js`, App-Icons, `game/`) |
| `favicon.ico`, `.htaccess` | Dateien für die Wurzel der Seite (`.htaccess` nur auf der eigenen Domain) |
| `tests/site.spec.js` | Playwright-Tests (`siteTests` aus dem Core + spielspezifische Checks) |

Das `README.md` eines Spiels enthält nur, was es vom Standard-Aufbau abhebt (eigene Dateien, Tests,
Build-Befehle). Aktive Seiten, Sprachen und Status stehen in seiner `game.json`.

### Alle Spiele

Stand der `game.json`-Dateien. Entwürfe (`draft`) gibt es nur in der Vorschau auf GitHub Pages.

<!-- games:start -->
| Spiel | Status | Adresse |
| --- | --- | --- |
| [Asshole](games/asshole/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/asshole/) |
| [Blackjack](games/blackjack/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/blackjack/) |
| [Bridge](games/bridge/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/bridge/) |
| [Cabo](games/cabo/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/cabo/) |
| [Cambio](games/cambio/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/cambio/) |
| [Canasta](games/canasta/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/canasta/) |
| [Categories](games/categories/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/categories/) |
| [Doppelkopf](games/doppelkopf/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/doppelkopf/) |
| [Durak](games/durak/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/durak/) |
| [Jule](games/jule/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/jule/) |
| [King’s Cup](games/kingscup/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/kingscup/) |
| [Kniffel](games/kniffel/) | Live | https://hostelgames.com/kniffel/ |
| [Liar’s Dice](games/liarsdice/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/liarsdice/) |
| [Mau-Mau](games/maumau/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/maumau/) |
| [Mäxchen](games/maexchen/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/maexchen/) |
| [Mäxchen Trinkspiel](games/maexchen-trinkspiel/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/maexchen-trinkspiel/) |
| [Never Have I Ever](games/neverhaveiever/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/neverhaveiever/) |
| [President](games/president/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/president/) |
| [Ride the Bus](games/ridethebus/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/ridethebus/) |
| [Schafkopf](games/schafkopf/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/schafkopf/) |
| [Shithead](games/shithead/) | Live | https://shitheadgame.de (auch https://hostelgames.com/shitheadgame/) |
| [White Elephant](games/whiteelephant/) | Entwurf | [Vorschau](https://jankraut.github.io/hostelgames/whiteelephant/) |
<!-- games:end -->

Die Tabelle entsteht aus den `game.json`-Dateien (`npm run readme`, geprüft von `npm run check`), nicht von Hand ändern.

## Entwickeln

```sh
npm install                  # einmal, im Root
npm start -- shithead        # Dev-Server eines Spiels: http://localhost:8080/hostelgames/shitheadgame/
npm start -- hub             # Dev-Server der Startseite: http://localhost:8080/hostelgames/
npm run build -- shithead    # nur ein Spiel bauen (Ausgabe games/shithead/_site/)
npm run build                # alles nach _site/ (Hub + alle Spiele)
npm run serve                # _site/ ansehen: http://localhost:8080/hostelgames/
npm run check -- shithead    # Übersetzungen eines Spiels prüfen (ohne Namen: alle + README-Tabelle)
npm test -- shithead         # Tests eines Spiels (vorher bauen); npm test -- hub für hostelgames.com; ohne Namen: alle
npm run new-game -- skat --name "Skat"   # neues Spiel anlegen, siehe unten
npm run printables           # Spielblöcke zum Ausdrucken neu erzeugen (PDF + Vorschau)
npm run compare              # Build von main gegen den Arbeitsstand vergleichen, siehe unten
```

### Vergleichsstand

Für Umbauten, bei denen sich für Besucher nichts ändern soll (Aufräumen, Paket-Updates, Umstieg auf ein
anderes Framework), und als Überblick, welche Seiten eine Änderung trifft:

```sh
npm run compare                    # main gegen den Arbeitsstand
npm run compare -- <ref>           # beliebiger Branch, Tag oder Commit als Referenz
npm run compare -- --shots=none    # ohne Screenshots
npm run compare -- --shots=all     # Screenshots aller Seiten statt der Startseiten (en + de)
SITE_ORIGIN=https://hostelgames.com SITE_PATH_PREFIX=/ npm run compare   # wie auf der Hauptdomain (mit Sitemap)
```

Die Referenz wird in einem eigenen Git-Worktree gebaut (`.compare/base`, nicht im Repo) und wiederverwendet,
solange der Ref auf denselben Commit zeigt. Verglichen werden alle Dateien des Builds: neue, entfernte und
geänderte, HTML bereinigt (neu eingelesen und ausgegeben mit parse5, ohne Asset-Version und Service-Worker-Version;
Schreibweise und Reihenfolge von Attributen zählen nicht, Leerraum nur, wo ein Browser ihn zeigt: neben Block-Elementen
nicht, zwischen Inline-Elementen und Text als ein Leerzeichen). Seiten, die sich nur im Leerraum zwischen Inline-Elementen
unterscheiden, stehen in einer eigenen Liste – ob man das sieht, hängt am CSS (z. B. nicht in einer Flex-Zeile), das
entscheiden die Screenshots (bei vielen solchen Seiten mit `--shots=all`). Dazu Screenshots und der sichtbare Text
(Titel und `innerText`) von Desktop und Handy. Ergebnis: `.compare/report.md` (mit Diff) und abweichende Bilder in
`.compare/shots/`. Exit-Code 1 bei Unterschieden. Der Vergleich sagt, *was* sich ändert, nicht ob es richtig ist.

## Adressen und Builds

Jede Seite bekommt Adresse und Pfad-Präfix beim Build über Umgebungsvariablen
(`packages/core/lib/site.js`, welche Seiten ein Build enthält: `astro/target.js`):

| Ziel | `SITE_ORIGIN` | `SITE_PATH_PREFIX` | Befehl |
| --- | --- | --- | --- |
| Vorschau GitHub Pages (Standard, `noindex`) | `https://jankraut.github.io` | `/hostelgames/` | `npm run build` |
| Hauptdomain | `https://hostelgames.com` | `/` | `npm run build` |
| Eigene Domain eines Spiels | z. B. `https://shitheadgame.de` | `/` | `npm run build -- shithead` |

`npm run build` legt in **einem** Astro-Build die Startseite nach `_site/` und jedes Spiel nach `_site/<path>/`,
mit passendem Präfix (Entwürfe nur in der Vorschau). Eine Spiel-Domain baut nur dieses Spiel (Ausgabe in
`games/<slug>/_site/`); stimmt die Adresse mit `domain` aus seiner `game.json` überein, kommt seine `.htaccess`
dazu. Ebenso bekommt der Hub seine `hub/.htaccess` nur beim Build für `https://hostelgames.com`. Ein Build
übersetzt nur die Astro-Dateien seiner Seiten: Ein kaputter Entwurf hält den Build eines Live-Spiels nicht auf.
Komponenten und `lib/` arbeiten mit Adressen, als läge die Seite an der Wurzel ihrer Domain (`/de/`, `/assets/…`);
wo eine Komponente eine Adresse in ein Attribut schreibt, setzt `withPrefix()` den Präfix davor (`packages/core/lib/site.js`,
`lib/urls.js`) – einmal, nichts schreibt das fertige HTML um. `npm run check` meldet Adressen ohne `withPrefix` und
Links ab `/` in Texten; Links in Guide-Artikeln (Markdown) bekommen den Präfix beim Umwandeln.
Alles auf `github.io` bekommt `noindex` und keine Sitemap.

## Suche

Volltextsuche auf jeder Seite (Lupe oben, Knopf im Menü „Alle Spiele“) ohne Suchserver: Der Suchindex entsteht nach jedem Build
(`astro/search.js`, [Pagefind](https://pagefind.app)), das Suchfenster liest ihn im Browser. Im Dev-Server gibt es keinen Index, dort
meldet die Suche einen Fehler. Ausschalten: `SEARCH = false` in `packages/core/lib/nav.js`.

- **Suchfenster:** `packages/core/components/SearchBox.astro`; Script (`assets/search.js`) und Index lädt der Browser erst beim Öffnen.
  Reihenfolge: Sprache der Seite, Englisch, übrige Sprachen; darin zuerst die Regeln eines Spiels, das so heißt. Jede Seite nur
  einmal. Auf einer eigenen Domain (shitheadgame.de) stehen die Treffer des Hubs in einem eigenen Kasten.
- **Ein Index pro Domain** im Ordner `pagefind/`: hostelgames.com (Hub und alle Spiele ohne eigene Domain) und jedes Spiel mit
  eigener Domain. Damit die Suche auch den Index der anderen Domain laden kann, erlauben ihn beide `.htaccess` (CORS). Ist die andere
  Domain nicht erreichbar, sucht sie ohne sie weiter.
- **Ein Index für alle Sprachen.** Jeder Treffer nennt seine Sprache (Filter `lang`) und eine Kennung, die in allen Sprachen
  gleich ist (`id`). Wortstämme gibt es nur für Englisch.
- Durchsucht werden Kopfbereich und `<main>`, ohne Menüs, Spielelisten und Bedienelemente (`NOT_SEARCHED`).
- **Später:** Der Index steht nur deshalb nicht in der Dateiliste des Service Workers, weil er nach ihm geschrieben wird. Ihn dort
  ausdrücklich ausnehmen und entscheiden, ob die Suche auch offline gehen soll (bis dahin nur mit Netz).

## Neues Spiel anlegen

```sh
npm run new-game -- <slug> --name "Name" [--family trick|shedding|climbing|golf|dice|drinking]
                   [--category cards|dice|drinking] [--domain https://…] [--tagline "…"]
npm run new-game -- --families    # Familien mit Kurzbeschreibung
```

Das Script (`scripts/new-game/index.js`, Vorlage in `scripts/new-game/template/`, Familien in `scripts/new-game/families.js`)
legt `games/<slug>/` fertig an: `game.json` (`draft`, `en` + `de`, Seiten, `sections`),
`CLAUDE.md`, `README.md`, die Seiten in der einheitlichen Gliederung, Texte de/en,
Kopf- und Steckbrief-Bild, ein Platzhalter-Favicon mit den App-Icons und `tests/site.spec.js`.

Die **Familie** bestimmt die Regelseite: Abschnitte mit passenden Bausteinen und ersten Texten, Quizfragen
(nur in `quiz.json`, ohne JavaScript), Steckbrief-Werte und Zusatzseiten. Ohne `--family`: Aufbau,
Spielablauf, Wertung (`--category dice`/`drinking` = Familie `dice`/`drinking`).

| Familie | Für | Abschnitte und Bausteine |
| --- | --- | --- |
| `trick` | Stichspiele (Schafkopf, Doppelkopf, Bridge) | Kartenreihenfolge, Trümpfe, Spielablauf mit Beispiel-Stich, Wertung |
| `shedding` | Karten loswerden (Mau-Mau, Shithead) | Kartenreihenfolge, Spielablauf, Sonderkarten, Wertung |
| `climbing` | Höher legen, Ränge (Arschloch, President) | Kartenreihenfolge, Spielablauf, Ränge, Tauschen |
| `golf` | Wenigste Punkte, Fähigkeiten (Cabo, Cambio) | Kartenwerte, Spielablauf, Fähigkeiten, Rundenende, Wertung mit Online-Block (Seite `scoresheet`) |
| `dice` | Würfelspiele (Kniffel, Jule) | Spielablauf mit Beispielwurf, Wertung, Würfel im Kopf und im Quiz |
| `drinking` | Trinkspiele (King’s Cup) | Spielablauf, Kartenregeln, Verantwortungsvoll spielen |

Ein neuer Baustein oder eine neue Familie: `SECTIONS` bzw. `FAMILIES` in `scripts/new-game/families.js`. Danach aktualisiert es die Tabelle
„Alle Spiele“. Im Root muss sonst nichts geändert werden, auch nicht `package.json`, `package-lock.json` oder `ci.yml`.

Danach nur noch Inhalt:

1. Texte in `i18n/de/` und `en/` (eine Datei pro Seite): Jeder offene Text beginnt mit `TODO`,
   `npm run check -- <slug>` listet sie. Spielregeln und Begriffe in die `CLAUDE.md`
   (Aufbau: [`docs/vorlage-spiel-claude.md`](docs/vorlage-spiel-claude.md)), Tagline für die Startseite
   in `common.json` (`tagline`, de + en; `--tagline` füllt en), Steckbrief in `game.json` (Felder siehe unten).
2. Bilder: `art/hero-art.astro` (Kopf), `art/factsheet-art.astro` (Steckbrief), Favicon
   `assets/favicon.svg` (danach `node scripts/generate-icons.js <slug> --force`).
3. Spielspezifische Abschnitte der Regelseite kommen zwischen Spielablauf (`how-to-play`) und
   Wertung (`scoring`): ein Eintrag `{ "id", "h", "content" }` in `sections` der `game.json`, die
   Beschriftung in `rules.nav.<id>` – sonst nichts (Leiste und Tests kommen von selbst). Was nicht aus
   den Bausteinen entsteht, als Teil `{name === "<name>" && …}` in `figures/rules.astro` (`{ "figure": "<name>" }`).
   Eigene Styles nur in `assets/styles.css`.
4. `npm run build -- <slug>` und `npm test -- <slug>`.

Regeln, Strategie und Kurzanleitung baut der Core aus der `game.json` (`packages/core/components/ContentPage.astro`);
Werkzeug-Seiten (`pages/scoresheet.astro`, `pages/play.astro`) setzen nur ihren Inhalt ins Core-Layout und binden Kopf,
Teilen-Box und Footer nicht selbst ein: `astro/page.astro` macht jede Seite aus `pages` einmal pro Sprache, mit Adresse,
Titel/Beschreibung aus `seo.<seite>T`/`D` und dem Layout, das Kopf (`HeadHero.astro`), `<main>` um den Inhalt, darin am Ende
die Weiter-Kästen (immer aus dem Core, `packages/core/lib/next.js`, auf jeder Seite – auch Online-Block und Spielen) und
die Teilen-Box sowie den Footer ergänzt. Das Quiz
(`"practice"` in `sections`, nach der FAQ; auf der Kurzanleitung immer am Ende) erscheint, sobald
`quiz.json` Fragen hat (`questions`, ohne JavaScript; Format oben in `packages/core/assets/quiz-list.js`)
oder es `assets/quiz.js` gibt (Fragen, die das Spiel selbst erzeugt).

Alles Gemeinsame – Layout (`layouts/Game.astro`), Kopf (`HeadHero.astro`), Sprachmenü, Seitenreiter, Karten
(`Card.astro`), Würfel (`DiceFace.astro` ein Würfel, `Dice.astro` eine Reihe), Bausteine (Abschnittsnavigation, Schritte, Varianten, FAQ,
Weiter-Kästen, Bilder wie `SpecialCards` oder `ScoreTable`; alle in `packages/core/components/`, Übersicht
[`docs/core-components.md`](docs/core-components.md)), Teilen-Box, Quiz, 404-Seite, Footer und Tracking – kommt aus dem
Core. Standardtexte (Teilen-Box, Seitennamen, Quiz, 404, Steckbrief-Beschriftungen,
Standardüberschriften, Weiter-Kästen) stehen in `packages/core/i18n/standard/`; in die Texte des
Spiels gehört nur, was es anders sagt. Tests: `siteTests({ languages, site })` aus
`@hostelgames/core/testing` prüft alles, was jedes Spiel braucht – auch Überschriften,
Abschnittsleiste, Standard-Anker der Regelseite, FAQ, Varianten und Fehler (gezählt aus den Texten)
und das Quiz (findet es selbst); die eigene Spec testet nur, was das Spiel besonders macht.

### `game.json`

Beschreibt das Spiel und ist die einzige Stelle für diese Angaben. Geprüft wird sie bei jedem Build
(`packages/core/lib/games.js`); ein Fehler nennt Datei und Feld.

| Feld | Beispiel | Bedeutung |
| --- | --- | --- |
| `slug` | `"shithead"` | Kurzname: Ordner im Repo, Paket `@hostelgames/<slug>`, Offline-Cache |
| `name` | `"Shithead"` | englischer Name (Sortierung, Rückfall). Name und Zeile auf der Startseite je Sprache kommen aus den Texten des Spiels: `h1` (oder `name`, wenn `h1` mehr als der Name ist) und `tagline` in `i18n/<code>/common.json` (`gameTitle()` in `packages/core/lib/games.js`); `tagline` in der `game.json` ist ein Fehler |
| `domain` | `"https://shitheadgame.de"` | eigene Domain (optional); daraus der Ordner `shitheadgame` |
| `category` | `"cards"` / `"dice"` / `"drinking"` | Abschnitt auf der Startseite (Kartenspiele, Würfelspiele, Trinkspiele); Liste und Reihenfolge: `CATEGORIES` in `packages/core/lib/games.js` |
| `status` | `"draft"` / `"live"` | `draft`: nur in der Vorschau (GitHub Pages, mit Hinweis), nicht auf hostelgames.com, kein Deploy auf die eigene Domain |
| `languages` | `["en", "de", "fr"]` | angebotene Sprachen, `en` und `de` immer. Flagge, Name, Fallback und Reihenfolge im Menü: `packages/core/lib/languages.js` |
| `pages` | `["rules", "strategy", "quickstart", "play"]` | vorhandene Seiten, `rules` immer, `scoresheet` = Online-Spielblock, `play` = Spiel gegen Bots, `more` = „Mehr“ (Spiel, Hostel-Regeln, Regeln für Profis, Spielerzahl, Namen, FAQ), `adults` = Inhalte nur für Erwachsene (Reiter „Ab 18“), `variants` = eigene Varianten-Seite (ohne Reiter, nur zusammen mit `more`). Die Reihenfolge ist auch die der Reiter oben auf der Seite. Muss zu den Dateien des Spiels passen (`figures/rules.astro`, `figures/strategy.astro`, `figures/quickstart.astro`, `pages/scoresheet.astro`, `pages/play.astro`) |
| `sections` | `[{ "id": "setup", "h": "setupH", "content": [{ "p": "setupP" }] }, …, "variants", "faq", "practice"]` | Abschnitte der Regelseite mit ihrem Inhalt, in der Reihenfolge der Seite und der Abschnittsleiste (Beschriftung `rules.nav.<id>`) – die einzige Stelle, an der sie stehen ([Aufbau](docs/core-components.md#inhalt-der-seiten-gamejson-packagescorelibcontentjs)). Immer `setup`, `how-to-play`, `variants`, `faq`; `scoring` nach `how-to-play`; `practice` = Quiz |
| `strategySections` | `[{ "id": "principle", "h": "principleH", "content": […] }, …, "mistakes"]` | Abschnitte der Strategieseite mit Inhalt (Beschriftung `strategy.nav.<id>`), nur mit `strategy` in `pages`, keine Mindestanzahl |
| `<seite>Sections` | `"pages": ["rules", "ideas"]`, `"ideasSections": […]` | eigene Seite eines Spiels: ein Name in `pages`, den der Core nicht kennt (nur Kleinbuchstaben). Adresse `<seite>/`, Texte in `i18n/<code>/<seite>.json` (`tab` = Name im Menü, `h1`, `sub`, `nav.<id>`, `faq` …), Titel `seo.<seite>T`, Sonderfälle in `figures/<seite>.astro` |
| `moreSections`, `variantsSections`, `adultsSections` | `[{ "id": "about", "h": "aboutH", "content": […] }, …, "faq"]` | dasselbe für die Seiten `more`, `variants` und `adults` (Beschriftung `more.nav.<id>` / `variants.nav.<id>` / `adults.nav.<id>`) |
| `pageLanguages` | `{ "more": ["en", "de"] }` | optional: Sprachen einer Seite, die noch nicht jede Sprache des Spiels hat (`en` und `de` immer). Die übrigen Sprachen zeigen dafür keinen Reiter und kein hreflang |
| `quickstart` | `{ "content": [{ "rule": ["ruleH", "rule"], "icon": "4" }, …] }` | Inhalt der Kurzanleitung (Spickzettel), nur mit `quickstart` in `pages` |
| `related` | `["president"]` | ähnliche Spiele (Slugs), optional |
| `players`, `duration` | `{ "min": 3, "max": 6 }`, `"20–30 min"` | optional, für die Startseite und die Filterseiten (siehe unten) |
| `tags` | `["nogear"]` | optional: Filter-Tags, die sich nicht ableiten lassen (`MANUAL_TAGS`); `nogear` = braucht weder Karten noch Würfel |
| `dice` | `{ "count": 5, "hold": true, "rolls": 3 }` | optional: Voreinstellung für „Würfel online“ auf dem Hub (`count` 1–6, optional `hold`, `rolls` 1–10, `hidden` für Becher-Modus, `sum: false` blendet die Summe aus, z. B. Mäxchen); verlinkt aus dem Steckbrief direkt mit `?game=<slug>` |
| `factsheet` | `{ "scales": [["luck", "skill", 35], ["easy", "complex", 20], ["kids", "adults", 15]], "people": [2, 3] }` | optional: Steckbrief im Kopf der Regelseite (`packages/core/components/Factsheet.astro`). `scales`: zwei Texte aus `info` und ein Wert 0–100; `people`: Personen im Symbol der beiden Spielergruppen (1–3); `id`: Anker (Standard `factsheet`) |
| `testShards`, `deploy.environment` | `3` | nur für die CI, siehe unten |

**Filter-Tags** (Seiten des Finden-Menüs und Kategorie-Seiten auf hostelgames.com) entstehen automatisch aus diesen Feldern (`gameTags` in
`packages/core/lib/games.js`): Kategorie, `two` (2 Personen möglich), `groups` (ab `GROUP_MIN` = 7 Personen),
`quick` (oberer Wert von `duration` höchstens `QUICK_MAX` = 20 Minuten), `scoresheet`, `online` (`play`),
dazu von Hand `nogear` (Feld `tags`).
Ein neues Spiel erscheint so ohne weitere Arbeit auf allen passenden Seiten (`hubFilters` in `hub/lib/data.js`).
Auf hostelgames.com stehen Spiele im Entwurf dort mit „bald“ und ohne Link.

Eine neue Sprache, die noch kein Spiel hat, kommt zuerst nach `packages/core/lib/languages.js`
(und ihre Flagge nach `packages/core/components/Flag.astro`), dann in `languages` des Spiels.

## Deployment

Ein Workflow (`.github/workflows/ci.yml`) testet und deployt:

- **Jeder Pull Request und Push:** Übersetzungen prüfen und alles bauen; Browser-Tests **nur für
  Spiele, die sich geändert haben** (`scripts/ci/plan.js`). Änderungen in `packages/`, `scripts/`, `astro/`,
  `.github/` oder `package*.json` zählen für alle Spiele – außer `package-lock.json` ändert sich nur beim
  Workspace eines Spiels (`games/<slug>`, z. B. beim Anlegen eines neuen Spiels): dann zählt nur dieses. Die Tests laufen im Playwright-Container
  (Chromium vorinstalliert) und verteilt auf mehrere Runner (`testShards` in `game.json`).
- **Jeder Push auf `main`:** danach automatisch – nur wenn Build und Tests grün sind –
  - **jedes geänderte Spiel mit `domain`** und den **Hub** (hostelgames.com) auf ihre Domains (Hetzner, FTPS mit `lftp`;
    nur geänderte Dateien, was es im Build nicht mehr gibt, wird auch auf dem Server gelöscht),
  - die **Vorschau** (Hub + alle Spiele) auf GitHub Pages: `https://jankraut.github.io/hostelgames/`,
    immer noindex. Einmalig nötig: *Settings → Pages → Source: GitHub Actions*.
- **Von Hand** (*Actions → CI & Deploy → Run workflow*): alles testen und – auf `main` – alles deployen.

### Updates

Versionen stehen fest im `package.json` (z. B. `astro` 7.5.1), damit jeder Build gleich ist. Neue Versionen
schlägt Dependabot jeden Montag als Pull Request vor (`.github/dependabot.yml`, Astro-Pakete zusammen, GitHub
Actions monatlich); die CI baut und testet sie wie jeden PR. Sicherheitsupdates kommen sofort, wenn sie unter
*Settings → Code security → Dependabot security updates* eingeschaltet sind. Die Komponenten-Tests nutzen Astros
Container-API, die noch als experimentell gilt (`experimental_AstroContainer`): ändert ein Update sie, ist nur
`packages/core/test/render.js` anzupassen.

### Ordner und Zugangsdaten

Die Zugangsdaten im Environment **`hetzner-webhosting`** (Secrets `HETZNER_HOST`, `HETZNER_USER`,
`HETZNER_PASSWORD`) gelten für den Hauptordner **`hostelgames.com`** auf dem Webspace. Jede Seite
bekommt darin einen eigenen Unterordner.

**Regel: Der Ordner heißt immer wie die Domain ohne Endung** – überall gleich: als FTP-Unterordner,
auf hostelgames.com (`hostelgames.com/<ordner>/`) und in der Vorschau
(`jankraut.github.io/hostelgames/<ordner>/`). Er wird automatisch aus `domain` abgeleitet
(`folderOf` in `packages/core/lib/games.js`), von Hand gesetzt wird er nicht.

| Seite | Domain | Ordner |
| --- | --- | --- |
| Hub (`hub/hub.json`) | hostelgames.com | `hostelgames` |
| Shithead (`games/shithead/game.json`) | shitheadgame.de | `shitheadgame` |
| Spiel ohne Domain, `live` (z. B. Kniffel) | hostelgames.com/`<slug>`/ | `hostelgames/<slug>` (mit dem Hub) |
| Spiel ohne Domain, `draft` | – | der `slug` (wird nicht deployt) |

Die Domain zeigt im Hetzner-Panel auf ihren Unterordner. Fehlt der Ordner, wird er angelegt.
Ein Spiel kann später ein eigenes Environment mit eigenen Zugangsdaten bekommen:
`"deploy": { "environment": "kniffel-hetzner" }`. Zwei Seiten dürfen nie in denselben Ordner
deployen; `scripts/ci/plan.js` bricht dann ab.

### Tracking

Web-Analyse wird beim Build über Umgebungsvariablen eingeschaltet (`packages/core/data/tracking.js`,
Code in `packages/core/components/Tracking*.astro`). Ohne Variablen – lokal, in den Tests und auf GitHub
Pages – steht kein Tracking-Code in den Seiten.

| Variable | Werte |
| --- | --- |
| `TRACKING_PROVIDER` | `gtm` (Google Tag Manager), `ga4` (Google Analytics direkt), `matomo` oder leer/`none` |
| `TRACKING_ID` | `GTM-…`, `G-…` bzw. die Matomo-Site-ID (Zahl) |
| `MATOMO_URL` | nur Matomo: Adresse der Matomo-Installation, `https://…` |

Für Hetzner trägt man sie unter *Settings → Environments → `hetzner-webhosting` → Environment variables*
ein (Variablen, keine Secrets – die IDs stehen ohnehin in jeder Seite). Eine falsche ID bricht den Build ab.
Ist Tracking an, zeigt jede Seite unten links den Einwilligungsbanner von mut-im-rucksack.de
(„Akzeptieren“ / „Ablehnen“, Texte unter `legal` in `packages/core/i18n/standard/`, Links in `packages/core/data/legal.js`). Das Tracking lädt erst
nach „Akzeptieren“; die Wahl gilt 31 Tage (localStorage `consent`). Über den Knopf „Cookie-Einstellungen“ im
Footer (`packages/core/components/CookieSettings.astro`; auf hostelgames.com und allen Spielseiten) lässt sich die Wahl jederzeit
ändern. Ohne Tracking gibt es weder Banner noch Knopf.

### Impressum und Datenschutz

Der Footer jeder Seite verlinkt Impressum und Datenschutzerklärung von mut-im-rucksack.de
(Links: `packages/core/data/legal.js`, Texte in allen Sprachen: `legal` in `packages/core/i18n/standard/`).
