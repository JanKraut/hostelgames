# Core-Spickzettel (`@hostelgames/core`)

Kompakte Übersicht aller Bausteine, die ein Spiel direkt aus dem Core nutzen kann – ohne `packages/core/` einzeln lesen zu müssen. Alles andere gehört erst bei Bedarf in `src/assets/styles.css`.

## Nunjucks-Makros

```njk
{%- from "blocks.njk" import secnav, steps, variants, faq, strats, mistakes, nextSteps, sheetCta, cheatSheet, chRule -%}
{%- from "card.njk" import card, back, stack, cardRow, chCard -%}
{%- from "dice.njk" import die, dice, sheetIcon -%}
```

- `secnav(t.navLabel, [["setup", r.nSetup], …])` – Abschnittsleiste; Ziel ohne `/` oder `#` wird zu `#<ziel>`, optional 3. Element = CSS-Klasse am `<li>`.
- `steps(r, "playS")` – nummerierte Liste aus `<prefix>1h` + `<prefix>1p` …; Präfix **immer** `<abschnitt>S` (`setupS`, `playS`, `swapS` …).
- `variants(r, id="variants")` – `varH`, optional `varLead`, `var1` …
- `faq(r, id="faq")` – `faqH`, `faq1q` + `faq1a` …
- `strats(s.tipsItems)` – Strategieliste aus Array von HTML-Strings.
- `mistakes(s, id="mistakes")` – `mistakesH` + `mistakes`-Array.
- `nextSteps([[h, p, href, btn], …], id="next-steps")` – nur nötig, wenn `standardNextSteps` (automatisch im Layout) nicht reicht.
- `sheetCta(href, text, btn)` – Inline-Hinweis auf `scoresheet/`.
- `cheatSheet(k.h, two=true)` (`{% call %}…{% endcall %}`) + `chRule(icon, heading, text, extra="")` – Spickzettel auf `quickstart.njk`.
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
- **`rules.*`:** `nSetup`, `setupH`, `dealH`, `nVar`, `varH`, `nFaq`, `faqH`, `sheetCtaBtn`.
- **`strategy.*`:** `principleNav`, `principleH`, `mistakesNav`, `mistakesH`, `ctaRulesH`, `ctaRulesBtn`, `ctaQuickH`, `ctaQuickBtn`.
- **`quick.*`:** `ctaStratH`, `ctaStratBtn`, `ctaRulesH`, `ctaRulesBtn`.
- **`quiz.*`:** `yesBtn`, `noBtn`, `right`, `wrong`, `yes`, `no`, `score`.
- **`sheet.*`:** `h1`, `noJs`, `newH`, `playersH`, `playerLabel`, `playerDefault`, `add`, `remove`, `start`, `recentH`, `finished`, `resume`, `view`, `delete`, `deleteConfirm`, `storageNote`, `saved`, `allDone`, `turn`, `undo`, `finish`, `newGame`, `enter`, `cancel`, `resultH`, `winner`, `tie`, `points`, `again`, `back`, `allGames`, `playersFixedH`, `running`, `round`, `roundRow`, `total`, `addRound`, `noRounds`, `saveRound`, `deleteRound`, `roundsDone`, `valueInvalid`, `nobody`, `optLimit`, `optPenalty`, `optReset`, `over`.

## Übungsquiz (`src/assets/quiz.js` + `i18n/<code>/quiz.json`)

Erscheint automatisch am Ende der Regelseite, sobald `src/assets/quiz.js` existiert:
- **Imports:** `import { startQuiz, cardHTML, cardsHTML, dieHTML, claim, quizData, pick, fill, RANKS, SUITS } from "./core/quiz.js";`
- **Vertrag:** `startQuiz({ deal: (text) => state, judge: (state, text) => [allowed, why] })`.
- **Stage (`quiz-stage.njk`):**
  - `quiz.top` + `quiz.mine` vorhanden → zwei Plätze `#topCard` und `#myCard`.
  - sonst `quiz.card` → ein Platz `#quizCard` + optional `#quizClaim` via `claim(html)`.
- **Zusatzdaten aus anderen Texten:** optional `src/_includes/quiz-data.njk` (`<script type="application/json" id="quiz-data">…</script>`), im JS über `quizData()`.

## Online-Block (`src/scoresheet.njk` + `src/assets/scoresheet.js`)

- Seite: Front Matter `scripts: ["/assets/scoresheet.js"]` und `{% include "sheet.njk" %}` (optional `{% set sheetExtra = { … } %}`).
- Regeln: `startSheet(rules)` aus `./core/scoresheet.js`; für Rundenblöcke `roundsRules(config)` oder `cardRoundsRules(config)` aus `./core/scoresheet-rounds.js`.

## Überschreibbare Includes & Tests

- **Includes (`src/_includes/`):** `hero-art.njk`, `factsheet-art.njk` (oder `factsheet-gear.njk` / `factsheet-players.njk`), `quiz-stage.njk`, `quiz-data.njk`, `notfound-art.njk`.
- **Tests (`tests/site.spec.js`):** `import { test, expect, pathOf, open, siteTests } from "@hostelgames/core/testing";` + `siteTests({ languages, site })` deckt Head, Menüs, Tabs, Steckbrief, Standard-Anker, Überschriften, Abschnittsleiste, FAQ/Varianten/Fehler, Quiz, 320/390px-Breite, Offline, 404 und Weiterleitung automatisch ab.
