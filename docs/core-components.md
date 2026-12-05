# Core-Spickzettel (`@hostelgames/core`)

Kompakte Übersicht aller Bausteine, die ein Spiel direkt aus dem Core nutzen kann – ohne `packages/core/` einzeln lesen zu müssen. Alles andere gehört erst bei Bedarf in `src/assets/styles.css`.

## Nunjucks-Makros

```njk
{%- from "blocks.njk" import section, steps, decide, variants, faq, strats, mistakes, sheetCta, cheatSheet, chRule, chBlock, chRows, chVals, chSpecials, chPowers, chTrumps, chLegend, chNote -%}
{%- from "figures.njk" import specials, ruleCards, cardPoints, tariff, trumpRows, hands, rolls, odds -%}
{%- from "card.njk" import card, back, stack, cardRow, chCard -%}
{%- from "dice.njk" import die, dice, sheetIcon -%}
```

- Abschnittsleiste der **Regelseite**: kommt vom Layout (`sectionNav`) aus `sections` der `game.json`, Beschriftung `rules.nav.<anker-id>` – nicht selbst einbauen.
- Abschnittsleisten setzt das Layout: Regelseite aus `sections`, Strategieseite aus `strategySections` der `game.json` (Beschriftung `rules.nav.<id>` / `strategy.nav.<id>`). `secnav(…)` nur noch für den Hub.
- `{% call section("swap", r.swapH, r.swapLead) %}…{% endcall %}` – Abschnitt mit `h2` und optionalem `.lead` (statt `<section>` von Hand).
- `decide({ q, sub?, branches: [{ h, kind?: "yes"|"no", p?, steps?, note? }], next? })` – Entscheidung auf Filz (`.decide`, z. B. „passt die Karte?“); `note` = gestrichelter Hinweis am Ende des Zweigs.
- `steps(r.playS)` – nummerierte Liste aus dem Array `[{ h, p }, …]`; Name **immer** `<abschnitt>S` (`setupS`, `playS` für `how-to-play`, `swapS` …).
- `variants(r, id="variants")` – `varH`, optional `varLead`, Array `variants`.
- `faq(r, id="faq")` – `faqH`, Array `faq: [{ q, a }]`.
- `strats(s.tipsItems)` – Strategieliste aus Array von HTML-Strings.
- `mistakes(s, id="mistakes")` – `mistakesH` + `mistakes`-Array.
- **Weiter-Kästen** setzt immer das Layout, auf jeder Seite (Regeln, Strategie, Quickstart, Online-Block, Spielen) zwei Stück; ein Spiel baut nie eigene (`npm run check` bricht sonst ab, `siteTests` prüft die Links jeder Seite). Ziele (`packages/core/lib/next.js`):
  Regeln → Strategie + Online-Block (sonst Spielen, sonst Quickstart); Strategie → Regeln + Online-Block (sonst Spielen, sonst Quickstart);
  Quickstart → Regeln + Online-Block (sonst Strategie); Online-Block und Spielen → Regeln + Quickstart.
  Texte `cta<Ziel>H/P/Btn` (Ziel `Rules`, `Strat`, `Quick`, `Sheet`, `Play`): zuerst die Texte der Seite selbst (`rules`, `strategy`, `quick`, `sheet`, `game`), dann Standard `next.*`, dann die anderen Seiten – jeder Text wird also nur einmal geschrieben.
- `sheetCta(href, text, btn)` – Inline-Hinweis auf `scoresheet/`.
- `cheatSheet(k.h, two=true)` (`{% call %}…{% endcall %}`) + `chRule(icon, heading, text, extra="")` + `chBlock(heading, text="", extra="")` (optional als `{% call %}` für Listen) + `chRows([[badge, text, klasse?], …], round=false)` (Zeilen mit Abzeichen) – Spickzettel auf `quickstart.njk`.
  Listen mit Mini-Karten im Spickzettel (Karten `[rang, farbe, klasse?]`, Rang ohne Farbe = Bereich wie `"2–10"`):
  `chVals([{ card, value, best? }])` (Kartenwerte), `chSpecials([{ cards, text, kind?: "any"|"order", wide? }])` (Sonderkarten, 4 Karten = Fächer),
  `chPowers([{ cards, text }])` (Fähigkeiten), `chTrumps([{ label, cards }], ariaLabel)` (Trumpfreihen),
  `chLegend(text | [[text, "any"|"order"], …])`, `chNote(text)`. Am Ende jeder Kurzanleitung `{% include "quiz.njk" %}`.

**Bild-Blöcke (`figures.njk`)** – Karten als `[rang, farbe, extra?]`, Würfel wie bei `dice()`:
- `specials([{ cards, h, p, tag?: { text, kind: "any"|"order" }, note?, list? }], extra="")` – Sonderkarten/Kräfte (`.specials`): 1 Karte normal, 2–3 überlappend, 4 als Fächer.
- `ruleCards([{ card, id?, h, p, wide? }], two=true)` – eine Box pro Karte (`.rulecards`), `id` → `#card-<id>`, `wide` = ganze Zeile.
- `cardPoints([{ cards, value, label?, best? }], size="xs", pip=true)` – Kartenwerte (`.points`); `size: "sm"` = größere Karten, mit `label` werden die Kästen breiter, `pip=false` = Karten ohne großes Symbol.
- `tariff(["Spiel", "Punkte"], [["Sauspiel", "20"], …])` – Wertungs-/Ansagetabelle (`.tariff`).
- `trumpRows([{ label, cards }], ariaLabel, size="sm")` – Trumpfreihen auf Filz (`.trumps`).
- `hands([{ h, cards, p }], ariaLabel)` – Beispielhände (`.hands`).
- `rolls([{ n, dice, need?, result?, hit? }], ariaLabel)` – Beispielwürfe (`.rolls`, mit Ziel und Treffer wie bei Jule), `odds([{ dice, goal, pct }])` – Chancen (`.odds`).

**Bilder auf Filz (`figures.njk`, Styles `12-scenes.css`)** – überall gleich gestaltet; Karten `[rang, farbe, extra?]`, `["back"]` = verdeckt, Extra `"stack"` = verdeckte Karte mit dieser Karte obendrauf:
- `tableScene({ caption?, size?, arrows?, note?, zones: [{ cards, layout?: "row"|"fan"|"grid"|"pile", h?, p?, below?, under?, step?, arrow?, wide? }] }, ariaLabel?)` – Tisch, Austeilen, Beispielzug, Ablauf in Schritten.
- `swapCards({ from: { icon, name }, to: { icon, name }, give: { cards, text }, back: { cards, text } }, ariaLabel)` – Kartentausch zwischen zwei Spielern.
- `scoreRows({ caption?, rows: [{ h?, p?, cards, values?, result? }], total?: { text, value }, note? }, ariaLabel?)` – Abrechnungsbeispiel.
- `ladder([{ badge, icon?, h?, p? }], caption?)` – Ränge oder Skala (erste Zeile hervorgehoben).
- `check({ q?, top: { cards, text }, options: [{ cards, ok, text }] })` – Prüfbox „Was darf drauf?“.
- `card(rank, suit, size="", extra="", pip=true)` – `size`: `"" | "sm" | "xs"`, `extra`: z. B. `"gold"`; rote Farben (`♥`, `♦`) automatisch `.r`.
- `back(size="sm")`, `stack(rank, suit, extra="")`, `cardRow([[rank, suit, extra?], …], size="")`, `chCard(rank, suit="", extra="", hidden=false)` (Mini-Karte für `quickstart.njk`).
- `die(n, size="", extra="")` – `n = 1..6` (`0` = `.open`, gestrichelt), `size`: `"" | "sm" | "xs" | "fs"`, `extra`: `"held" | "dim"`. `dice([1, [5, "held"], 0], size="")`, `sheetIcon()` (Block-mit-Stift-SVG für `factsheet-art.njk`).

## Core-CSS-Klassen (ohne eigenes CSS nutzbar)

- **Basis (`02-base`):** `.wrap`, `.lead`, `h3.sub`, `h3.sub.first`, `.js-only`.
- **Karten & Würfel (`03-cards-dice`):** `.card` (`--w: 96px`, `.sm` 58px, `.xs` 44px, `.r`, `.gold`, `.back`), `.row`, `.stack`, `.wood`, `.die` (`--d: 52px`, `.sm` 40px, `.xs` 30px, `.fs` 24px, `.held`, `.open`), `.dicerow`, `.throw` (bis 6 Würfel im Hero), `.fs-cards`, `.fs-dice`, `.fs-sheet` (SVG-Stil).
- **Regel- & Strategieblöcke (`09-blocks`):**
  - `.fan` (4 Karten im Hero), `.ranks` + `.rankscale` (`--ranks-n: 13`, `--ranks-gap: -16px`)
  - `.rulecards` (`.two` = 2 Spalten ab 34rem) > `.rulecard` (`.wide` = volle Breite), `.note` (gedämpfter Hinweis), `.rules strong`
  - `.decks` > `li` (`b` + `span`, 2-Spalten-Info-Kacheln z. B. Spielerzahl/Blatt)
  - `.tariff` (Wertungs-/Ansage-Tabelle, `--tariff-col: auto`)
  - `.trumps` > `.tp-row` (`.tp-label`, `.tp-cards`; `--tp-label: 5.5rem`, `--tp-n: 4`)
  - `.hands` > `.hand` (`h3`, `.hand-cards`, `p`; `--hand-n: 12`)
  - `.rolls` > `.roll` (`.roll-n` + Würfel), `.odds` > `li` (`.dicerow`, `.odds-goal`, `.odds-pct`)
  - `.decide` > `.dq` + `.dqs` + `.branches` > `.br` (`.bh`, `.bp`, `ol`) + `.dnext`
  - `.specials` > `.sp` (`--sp-col: auto`, `.sp-cards`, `.sp-triple`, `.four`, `.sp-list`, `.sp-extra`)
  - `.trick` > `li` (`.tr-who`, `.tr-cards`, `.tr-say`, `.tr-win`) + `.tr-note`
  - `.points` > `li` (Karte + `<b>`-Wert), `.notup` (roter Warnkasten)
  - `.swapex` > `figcaption`, `.sx-pair`, `.sx-panel`, `.sx-title`, `.sx-label`, `.sx-hand`, `.sx-hand-row`, `.sx-set`, `.sx-groups`, `.sx-give`, `.sx-arrow`, `.sx-variant`, `.sx-mini`
  - `.check` > `.ck-q` + `.ck-row` > `.ck` (`.ck-top`, `.ck-yes`, `.ck-no`, `.ck-cards`)
- **Quickstart (`10-quickstart`):** `.cheat`, `.cheat2`, `.ch-block`, `.ch-note`, `.ch-rule`, `.ch-icon`, `.ch-card` (`.r`, `.top`), `.ch-ranks` (`--ch-ranks: 13`) + `.ch-rankscale`, `.ch-vals` (`li.best`), `.ch-specials` (`li.any`, `li.order`, `li.wide`), `.ch-powers`, `.ch-pair`, `.ch-rows` (`--ch-col: 2.8rem`, `.ch-badge`, `.ch-badge.round`), `.ch-trumps` (`--ch-trumps-col: 4.6rem`) + `.ch-run`.

## Design-Tokens (`01-tokens.css`) – keine festen Farben in `styles.css`!

- **Flächen & Text:** `--page`, `--surface`, `--ink`, `--ink-strong`, `--muted`, `--line`, `--control-line`, `--summary-hover`, `--paper`.
- **Filz / Kopf / Spickzettel:** `--felt`, `--felt-text`, `--felt-soft`, `--felt-btn`, `--felt-btn-text`, `--felt-chip`, `--felt-chip-hover`, `--head-bg`, `--head-bg-2`, `--head-text`, `--head-soft`, `--head-accent`, `--head-well`, `--head-chip`, `--head-chip-border`, `--cheat-bg`, `--cheat-text`, `--cheat-heading`, `--cheat-dt`.
- **Akzente & Status:** `--gold`, `--gold-line`, `--highlight`, `--red`, `--on-red`, `--ok`, `--ko`, `--on-green`, `--decision-note`.
- **Karten & Holz:** `--card-ink`, `--card-red`, `--card-red-dark`, `--card-green`, `--card-brown`, `--wood-a`, `--wood-b`, `--wood-edge`, `--wood-text`, `--wood-text-shadow`, `--wood-text-55`.
- **Transparenzen (statt `rgba()`):** `--shade-10`, `--shade-12`, `--shade-16`, `--shade-18`, `--shade-20`, `--shade-24`, `--shade-25`; `--light-14`, `--light-25`, `--light-35`, `--light-45`, `--light-70`.
- **Schriften:** `--font-body`, `--font-display`, `--font-display-weight`, `--font-cards`, `--font-cards-weight`, `--font-emoji`.

## Standard-i18n-Keys (`packages/core/i18n/standard/`)

Müssen im Spiel **nicht** angelegt werden (nur bei Abweichung überschreiben):
- **Oberste Ebene (`common.json`):** `themeSwitch`, `shH`, `shLead`, `shBtn`, `shCopy`, `shCopied`, `shClose`, `shAlt`, `pgLabel`, `pgRules`, `pgStrategy`, `pgQuick`, `pgSheet`, `navLabel`, `nfT`, `nfH`, `nfBtn`.
- **`info.*`:** `label`, `luck`, `skill`, `easy`, `complex`, `kids`, `adults`, `playersH`, `timeH`, `timeU`, `similarH`, `introH`, `gearH`.
- **`rules.*`:** `nav.setup`, `nav.variants`, `nav.faq`, `nav.practice`, `setupH`, `dealH`, `varH`, `faqH`, `sheetCtaBtn`.
- **`strategy.*`:** `nav.principle`, `principleH`, `nav.mistakes`, `mistakesH`, `ctaRulesH`, `ctaRulesBtn`, `ctaQuickH`, `ctaQuickBtn`.
- **`quick.*`:** `ctaStratH`, `ctaStratBtn`, `ctaRulesH`, `ctaRulesBtn`.
- **`next.*` (Weiter-Kästen zum Online-Block und zum Spiel gegen Bots):** `ctaSheetH`, `ctaSheetP`, `ctaSheetBtn`, `ctaPlayH`, `ctaPlayP`, `ctaPlayBtn`.
- **`quiz.*`:** `yesBtn`, `noBtn`, `right`, `wrong`, `yes`, `no`, `score`.
- **`game.*` (Spiel gegen Bots):** `h1`, `back`, `setupH`, `yourName`, `you`, `bots`, `level`, `easy`, `normal`, `start`, `overH`, `again`, `settings`, `ctaBtn`, `botNames` (typische Vornamen der Sprache, `Name/Ersatzname`), `statsH`, `statsGames`, `statsWins`, `statsTotal`, `statsReset`, `statsConfirm`, `statsNote`.
- **`sheet.*`:** `h1`, `noJs`, `newH`, `playersH`, `playerLabel`, `playerDefault`, `add`, `remove`, `start`, `recentH`, `finished`, `resume`, `view`, `delete`, `deleteConfirm`, `storageNote`, `saved`, `allDone`, `turn`, `undo`, `finish`, `newGame`, `enter`, `cancel`, `resultH`, `winner`, `tie`, `points`, `again`, `back`, `allGames`, `playersFixedH`, `running`, `round`, `roundRow`, `total`, `addRound`, `noRounds`, `saveRound`, `deleteRound`, `roundsDone`, `valueInvalid`, `nobody`, `optLimit`, `optPenalty`, `optReset`, `over`.

## Übungsquiz (`i18n/<code>/quiz.json`, optional `src/assets/quiz.js`)

Erscheint automatisch am Ende der Regelseite, sobald `quiz.json` Fragen hat oder `src/assets/quiz.js` existiert.

**Feste Fragen, ohne JavaScript** (Core-Skript `quiz-list.js`): `"questions": [{ "q": "…?", "a": true, "why": "…", "cards": ["7♥", "8♥"] }]` –
`a` true = Ja, Bild optional: `cards` (Rang + ♠ ♥ ♦ ♣), `dice` (1–6), `claim` (Text darunter). `a`, `cards`, `dice` in allen Sprachen gleich.

**Erzeugte Fragen** (`src/assets/quiz.js`, gewinnt über `questions`):
- **Imports:** `import { startQuiz, cardHTML, cardsHTML, dieHTML, claim, quizData, pick, fill, RANKS, SUITS } from "./core/quiz.js";`
- **Vertrag:** `startQuiz({ deal: (text) => state, judge: (state, text) => [allowed, why] })`.
- **Stage (`quiz-stage.njk`):**
  - `quiz.top` + `quiz.mine` vorhanden → zwei Plätze `#topCard` und `#myCard`.
  - sonst `quiz.card` → ein Platz `#quizCard` + optional `#quizClaim` via `claim(html)`.
- **Zusatzdaten aus anderen Texten:** optional `src/_includes/quiz-data.njk` (`<script type="application/json" id="quiz-data">…</script>`), im JS über `quizData()`.

## Online-Block (`src/scoresheet.njk` + `src/assets/scoresheet.js`)

- Seite: Front Matter `scripts: ["/assets/scoresheet.js"]` und `{% include "sheet.njk" %}` (optional `{% set sheetExtra = { … } %}`).
- Regeln: `startSheet(rules)` aus `./core/scoresheet.js`; für Rundenblöcke `roundsRules(config)` oder `cardRoundsRules(config)` aus `./core/scoresheet-rounds.js`.

## Spiel gegen Bots (`src/play.njk` + `src/assets/game/`) – nur auf ausdrückliche Ansage von Jan

- Seite: Front Matter `styles: ["/assets/game/game.css"]`, `scripts: ["/assets/game/ui.js"]`, dann `{% set playTable %}…Tisch…{% endset %}`
  und `{% include "play.njk" %}`; optional vorher `{% set playOptions = { bots: [1, 2, 3, 4], botsDefault: 2, levels: ["easy", "normal"], levelDefault: "normal" } %}`.
- Rahmen aus dem Core (`play.njk`, `play.css`): Kopf mit Zurück-Link, Einstellungen (Name, Bots, Schwierigkeit), Kopfzeile am Tisch, Spielende, Statistik.
- Skript: `import { startPlay, fill, textItem } from "../core/play.js";` →
  `const play = startPlay({ stats: [{ key: "wins", text: "statsWins" }], start({ bots, level, player, names }) {…}, stop() {…} })`,
  am Ende `play.over({ text, ranking: [{ name, you, note }], result: { wins: true } })`, Texte in `play.texts`.
  Einstellungen und Statistik speichert der Core (`localStorage` `game-settings`, `game-stats`).
- Im Spiel nur den Tisch, Engine, Bots und die Spieltexte; Standardtexte unter `game.*` (siehe unten).

## Überschreibbare Includes & Tests

- **Includes (`src/_includes/`):** `hero-art.njk`, `factsheet-art.njk` (oder `factsheet-gear.njk` / `factsheet-players.njk`), `quiz-stage.njk`, `quiz-data.njk`, `notfound-art.njk`.
- **Tests (`tests/site.spec.js`):** `import { test, expect, pathOf, open, siteTests } from "@hostelgames/core/testing";` + `siteTests({ languages, site })` deckt Head, Menüs, Tabs, Steckbrief, Abschnittsleiste = `sections` der game.json, Überschriften, Abschnittsleiste, FAQ/Varianten/Fehler, Quiz, 320/390px-Breite, Offline, 404 und Weiterleitung automatisch ab.
