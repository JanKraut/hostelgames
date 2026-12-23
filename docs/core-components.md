# Core-Spickzettel (`@hostelgames/core`)

Kompakte Übersicht aller Bausteine, die ein Spiel direkt aus dem Core nutzen kann – ohne `packages/core/` einzeln lesen zu müssen. Alles andere gehört erst bei Bedarf in `assets/styles.css`.

## Inhalt der Seiten (`game.json`, `packages/core/lib/content.js`)

Regeln, Strategie und Kurzanleitung entstehen aus der `game.json`; die Core-Komponente `ContentPage.astro` baut sie.
Nur was nicht aus diesen Bausteinen entsteht, ist ein **Sonderfall**: ein Teil der Seitendatei `figures/rules.astro` /
`strategy.astro` / `quickstart.astro` / `more.astro` / `variants.astro` / `adults.astro` (eine Datei pro Seite), aufgerufen mit `{ "figure": "<name>" }`. Übersicht aller
Sonderfälle: `docs/sonderfaelle.md`.

```json
"sections": [
  { "id": "setup", "h": "setupH", "lead": "setupLead", "content": [{ "list": ["setup1", "setup2"] }, { "p": "setupP" }] },
  { "id": "how-to-play", "h": "playH", "content": [{ "steps": "playS" }, { "sub": "turnH" }, { "figure": "decide" }] },
  "variants", "faq", "practice"
],
"strategySections": [{ "id": "principle", "h": "principleH", "lead": "principle", "content": [{ "strats": "principleItems" }] }, "mistakes"],
"quickstart": { "content": [{ "rule": ["ruleH", "rule"], "icon": "4" }, { "block": "endH", "content": [{ "p": "end" }, { "figure": "rows" }] }] }
```

- Abschnitt: `id` (Anker), `h` (Überschrift), optional `lead`; Standardabschnitte als Text: `variants`, `faq`, `practice` (Quiz), `mistakes` (Strategie).
- Bausteine: `p`, `lead`, `note` (`p.note`), `warn` (`p.notup`), `game` (Hinweis auf ein anderes Spiel, `GameNote`: `[Text](slug)` im Text wird nur zum Link, wenn die Seite das Spiel zeigt), `sub` (`h3.sub`), `list` (`ul.rules`: Key einer Textliste wie `"setupList"`, oder Liste einzelner Keys), `steps`, `strats`, `figure`.
- Kurzanleitung: `rule` (`[überschrift, text]` + `icon`), `block` (Überschrift, optional `text`, `content` mit `p`, `note`, `figure`), `figure`; `"two": false` = eine Spalte.
- **Eigene Seiten eines Spiels:** Name in `pages` (z. B. `ideas`), Inhalt in `ideasSections`, Texte in `ideas.json` mit `tab` (Name im Menü), Titel und Beschreibung `seo.ideasT` / `seo.ideasD`. Reiter, Abschnittsleiste, Weiter-Kästen (`ctaIdeasH/P/Btn`), Sitemap und Tests kommen von selbst.
- Keys gelten in den Texten der Seite (`rules`, `strategy`, `quick`, `more`, `variants`, `adults`), auch mit Punkten (`phases.0.h`); `/` am Anfang = ab oberster Ebene (`/rules.winH`, `/goal`).
- Im JSON nur Text-Keys und Bausteinnamen – keine Bedingungen, Klassen oder HTML. Alles andere ist ein Sonderfall.
- Sonderfall: ein Teil `{name === "<name>" && (…)}` in der Seitendatei. Aufbau einer Seitendatei:

  ```astro
  ---
  // Sonderfälle der Regelseite: … Aufruf in game.json ({ "figure": "<name>" } in "sections").
  import { DecisionTree, SpecialCards } from "@hostelgames/core/components";
  const { name } = Astro.props;
  const { t, lang, figures } = Astro.locals.hg;   // auch site, game, languages
  const r = t.rules;
  ---
  {name === "decide" && <DecisionTree d={{ q: r.dq, branches: [{ h: r.yesH, kind: "yes" }, { h: r.noH, kind: "no" }] }} />}
  {name === "specials" && <SpecialCards items={figures.specials(t)} />}
  ```

  Texte mit HTML mit `<Fragment set:html={r.text} />`, ohne HTML einfach `{r.text}`. Adressen ab der Wurzel der Seite
  schreiben und im Attribut eines HTML-Elements immer über `withPrefix()` (aus `Astro.locals.hg`):
  `href={withPrefix(lang.path + "scoresheet/")}`, `src={withPrefix("/assets/…")}`; an Core-Komponenten ohne (`<ScoreSheetCta href={…} />`). Ein neuer Baustein kommt nur in den Core, wenn ihn
  mehrere Spiele brauchen.
- Daten eines Sonderfalls, die erst zusammengesetzt werden (Liste aus Karten und Text-Keys, nummerierte Texte, Rechnungen), stehen in `games/<slug>/figures.js` als Funktion `export const name = (t) => …`; die Seitendatei ruft `figures.name(t)` und gibt nur aus. Helfer: `@hostelgames/core/figures` – `cardValues([[rang, farbe, wert]], { best })` (für `CardPoints`), `numberedRows(texte, "sc", 5)` (Zeilen für `ScoreTable`), `textCards(texte, "c_", [[id, rang, farbe]], { withId })` (für `RuleCards`), `oddsItems(ziele, [[würfel, prozent]])` (für `DiceOdds`), `escapeHtml(text)`.

## Logik gehört nach `lib/`, nicht in Komponenten

Core-Komponenten geben nur aus: einen Wert, ein optionales Element (`{text && …}`), eine Schleife über
eine fertige Liste (`.map`), eine Klasse nach einem Schalter. Listen bauen, Texte über berechnete
Keys suchen und Entscheidungen über mehrere Werte stehen als Funktion in `packages/core/lib/view.js`
(importiert, z. B. `gameHead(…)`, `pageTabs(…)`, `isRed(suit)`).

## Astro-Komponenten (`@hostelgames/core/components`)

```astro
import { CheatBlock, CheatLegend, CheatNote, CheatPowers, CheatRows, CheatRule, CheatSheet, CheatSpecials, CheatTrumps, CheatVals, ContentSection, DecisionTree, Faq, Mistakes, ScoreSheetCta, Steps, StrategyTips, Variants } from "@hostelgames/core/components";
import { CardPoints, DiceOdds, DiceRolls, ExampleHands, RuleCards, ScoreTable, SpecialCards, TrumpRows } from "@hostelgames/core/components";
import { AnyCard, Card, CardBack, CardRow, CardStack, CheatCard, Cup, Dice, DiceFace, ScoreSheetIcon } from "@hostelgames/core/components";
```

Alle Werte als Props, Inhalt (wo vorgesehen) zwischen den Tags; Texte mit HTML gibt der Baustein selbst ungeprüft aus.

- Abschnittsleisten setzt das Layout: Regelseite aus `sections`, Strategieseite aus `strategySections`, „Mehr“ aus `moreSections`, Varianten aus `variantsSections`, „Ab 18“ aus `adultsSections` der `game.json` (Beschriftung `rules.nav.<id>` / `strategy.nav.<id>` / `more.nav.<id>` / `variants.nav.<id>` / `adults.nav.<id>`) – nicht selbst einbauen. `<SectionBar label={t.navLabel} more={t.navMore} items={[…]} />` nur noch für den Hub. Was nicht in eine Zeile passt, wandert ins Menü „Mehr“ (`core.js`); das Bot-Spiel steht nicht in der Leiste, nur in den Seiten-Links im Kopf.
- `<ContentSection id="swap" heading={r.swapH} lead={r.swapLead}>…</ContentSection>` – Abschnitt mit `h2` und optionalem `.lead`; auf Regel- und Strategieseite setzt ihn der Core aus `sections` (siehe oben).
- `<DecisionTree d={{ q, sub?, branches: [{ h, kind?: "yes"|"no", p?, steps?, note? }], next? }} />` – Entscheidung auf Filz (`.decide`, z. B. „passt die Karte?“); `note` = gestrichelter Hinweis am Ende des Zweigs.
- `<Steps items={r.playS} />` – nummerierte Liste aus dem Array `[{ h, p }, …]`; Name **immer** `<abschnitt>S` (`setupS`, `playS` für `how-to-play`, `swapS` …). In der `game.json`: `{ "steps": "playS" }`.
- `<Variants texts={r} />` – `varH`, optional `varLead`, Array `variants` (Prop `id`, Standard `variants`).
- `<Faq texts={r} />` – `faqH`, Array `faq: [{ q, a }]` (Prop `id`, Standard `faq`).
- `<StrategyTips items={s.tipsItems} />` – Strategieliste aus Array von HTML-Strings.
- `<Mistakes texts={s} />` – `mistakesH` + `mistakes`-Array.
- **Weiter-Kästen** setzt immer das Layout, auf jeder Seite (Regeln, Strategie, Quickstart, Online-Block, Spielen) zwei Stück; ein Spiel baut nie eigene (`npm run check` bricht sonst ab, `siteTests` prüft die Links jeder Seite). Ziele (`packages/core/lib/next.js`):
  Regeln → Strategie + Online-Block (sonst Spielen, sonst Quickstart); Strategie → Regeln + Online-Block (sonst Spielen, sonst Quickstart);
  Quickstart → Regeln + Online-Block (sonst Strategie); Online-Block und Spielen → Regeln + Quickstart.
  Texte `cta<Ziel>H/P/Btn` (Ziel `Rules`, `Strat`, `Quick`, `Sheet`, `Play`, `More`, `Variants`): zuerst die Texte der Seite selbst (`rules`, `strategy`, `quick`, `sheet`, `game`), dann Standard `next.*`, dann die anderen Seiten – jeder Text wird also nur einmal geschrieben.
- `<div class="bonus">Bild<p>…</p></div>` – Kasten mit Bild links und Text rechts (Kniffel-Bonus, vierter König).
- `<ScoreSheetCta href={lang.path + "scoresheet/"} text={r.sheetCta} btn={r.sheetCtaBtn} />` – Inline-Hinweis auf `scoresheet/`.
- Spickzettel der Kurzanleitung: `<CheatSheet heading two>` (Rahmen), `<CheatRule icon heading text extra="" />`, `<CheatBlock heading text="" extra="">…</CheatBlock>`, `<CheatRows items={[[badge, text, klasse?], …]} round={false} />` (Zeilen mit Abzeichen) – Rahmen, `CheatRule`, `CheatBlock`, `CheatNote` setzt der Core aus `quickstart`; die anderen in Sonderfällen.
  Listen mit Mini-Karten im Spickzettel (Karten `[rang, farbe, klasse?]`, Rang ohne Farbe = Bereich wie `"2–10"`):
  `<CheatVals items={[{ card, value, best? }]} style="vals"|"inline"|"tiles" />` (Kartenwerte; `inline` = vier Kacheln mit Wert neben der Karte wie bei Bridge, `tiles` = Kacheln mit Wert unter der Karte wie bei Mau-Mau), `<CheatSpecials items={[{ cards, text, kind?: "any"|"order", wide? }]} />` (Sonderkarten, 4 Karten = Fächer),
  `<CheatPowers items={[{ cards, text }]} />` (Fähigkeiten), `<CheatTrumps rows={[{ label, cards }]} label={…} />` (Trumpfreihen),
  `<CheatLegend content={text | [[text, "any"|"order"], …]} />` (Textzeile oder Farbkästchen), `<CheatNote text={…} />`. Das Quiz am Ende der Kurzanleitung setzt der Core.

**Bilder** – Karten als `[rang, farbe, extra?]`, Würfel wie bei `Dice`:
- `<SpecialCards items={[{ cards, h, p, tag?: { text, kind: "any"|"order" }, note?, list? }]} extra="" group="" />` – Sonderkarten/Kräfte (`.specials`): 1 Karte normal, 2–3 überlappend, 4 als Fächer. Mit `group="tilt"` (Cabo) oder `"overlap"` (Cambio) stehen alle Karten klein nebeneinander, die zweite schräg.
- `<RuleCards items={[{ card, id?, h, p, wide? }]} two={true} />` – eine Box pro Karte (`.rulecards`), `id` → `#card-<id>`, `wide` = ganze Zeile.
- `<CardPoints items={[{ cards, value, label?, best? }]} size="xs" pip={true} style="points" />` – Kartenwerte: `"points"` Kästen auf Papier (Doppelkopf, Bridge …), `"felt"` kleine Karten mit Wert auf Filz (Cabo), `"boxes"` große Kästen mit Wert und Beschriftung (Cambio).
- `<ScoreTable head={["Spiel", "Punkte"]} rows={[["Sauspiel", "20"], …]} />` – Wertungs-/Ansagetabelle (`.tariff`); aus `figures.js` auch `<ScoreTable {...figures.scoring(t)} />`.
- `<TrumpRows rows={[{ label, cards }]} label={…} size="sm" />` – Trumpfreihen auf Filz (`.trumps`).
- `<ExampleHands items={[{ h, cards, p }]} label={…} />` – Beispielhände (`.hands`).
- `<DiceRolls items={[{ n, dice }]} label={…} />` – Beispielwürfe (`.rolls`); ein Wurf mit Ziel (Jule) hat statt `dice` `need`, `die`, `hit?`, `res` (`.roll.target`). `<DiceOdds items={[{ dice, goal, pct }]} />` – Chancen (`.odds`).
- **Grafiken mit eigenem Aussehen (`12-figures.css`)**, Karten auch als `["back"]` (verdeckt):
  - `<DealScene d={{ hand, handNote, table, up, down?, swap? }} label={…} />` – Austeilen auf Filz: Hand als Fächer oben, Stapel (offen auf verdeckt) unten, Beschriftungen mit geschwungenen Pfeilen; `swap: true` = Doppelpfeil zwischen Hand und Tisch (Shithead).
  - `<PhaseSteps items={[{ cards, layout: "fan"|"stacks"|"backs", h, p }]} />` – Schritte nebeneinander mit Pfeilen, im Stil von `DealScene` (Shithead).
  - `<CardSquare sq={{ cards, piles?: [{ card, h, p }], h?, p?, far?, near? }} label={…} />` – eigene vier Karten im Quadrat: mit `piles` Stapel darüber und Text darunter (Cabo), sonst `far`/`near` als Text darüber/darunter (Cambio).
  - `<ScoreRows rows={[{ h, p?, cards, sum, result }]} />` – Abrechnung, eine Zeile pro Spieler (Cabo). `<CardSum items={[{ card, value }]} total label />` – Karten mit Werten addiert (Cambio).
  - `<DrawPiles piles={[{ cards, p }]} label />` – Stapel auf dem Tisch (Mau-Mau). `<ExampleMove ex={{ h, alt, top: { label, card }, hand: { label, cards }, why }} />` – Beispielzug (Mau-Mau).
  - `<TopCardCheck c={{ q?, top: { cards, p, alt? }, items: [{ ok, cards, p }] }} style="row"|"list" />` – „Was darf drauf?“: `row` nebeneinander mit ✓/✗ (Mau-Mau, Arschloch, CSS `.check` in `09-blocks`), `list` Tischkarten oben, Möglichkeiten als Liste (President).
  - `<PointScale caption rows={[{ pts, label }]} />` – Punkte-Richtwerte, `<HandPoints h={{ h, alt, suits: [[farbe, karten, punkte], …], breakdown, bid, why }} />` – Beispielhand nach Farben, `<Finesse f={{ h, alt, seats: [{ seat: "dummy"|"opp"|"you", label, cards, step? }], why }} />` – Schnitt (Bridge).
  - `<RankLadder items={[{ icon, h?, p }]} style="named"|"stairs" />` – Ränge: `named` mit Name und „wann“, erster auf Filz, letzter rot umrandet (Arschloch); `stairs` als Treppe (President).
  - `<SwapCards s={{ from: [icon, name], to: [icon, name], give: { cards, p }, back: { cards, p } }} label style="boxes"|"rows" />` – Kartentausch: `boxes` ein Kasten pro Richtung (Arschloch), `rows` Spieler links und rechts, Karten mit Pfeilen dazwischen (President).
- `<Card rank suit size="" extra="" pip={true} />` – `size`: `"" | "sm" | "xs"`, `extra`: z. B. `"gold"`; rote Farben (`♥`, `♦`) automatisch `.r`.
  **Bayerische Farben:** als `suit` den Namen `"eichel"`, `"gras"`, `"herz"` oder `"schellen"` statt ♣ ♠ ♥ ♦ – überall, wo Karten
  `[rang, farbe]` genommen werden (Card, CheatCard, CardRow, TrumpRows, ExampleHands …); gezeichnet von `<Suit suit />` (`.bav` in
  `03-game-pieces.css`, Farbe je Farbe fest). Im Quiz `suitHTML`/`cardHTML` und `BAVARIAN_SUITS` aus `quiz.js` (Beispiel: Schafkopf).
- `<CardBack size="sm" />`, `<CardStack rank suit extra="" />`, `<CardRow cards={[[rank, suit, extra?], …]} size="" />`, `<AnyCard c={[rank, suit] | ["back"]} size pip />`, `<CheatCard rank suit="" extra="" hidden={false} />` (Mini-Karte für die Kurzanleitung).
- `<DiceFace n size="" extra="" />` – ein Würfel, `n = 1..6` (`0` = `.open`, gestrichelt), `size`: `"" | "sm" | "xs" | "fs"`, `extra`: `"held" | "dim"`. `<Dice list={[1, [5, "held"], 0]} size="" />`, `<ScoreSheetIcon />` (Block-mit-Stift-SVG für `art/factsheet-art.astro`), `<Cup extra="" />` (Becher der Trinkspiele).

## Core-CSS-Klassen (ohne eigenes CSS nutzbar)

- **Basis (`02-base`):** `.wrap`, `.lead`, `h3.sub`, `h3.sub.first`, `.js-only`.
- **Spielmaterial (`03-game-pieces`):** `.card` (`--w: 96px`, `.sm` 58px, `.xs` 44px, `.r`, `.gold`, `.back`, `.sh` Shithead-Karte), `.row`, `.stack`, `.wood`, `.cup` (Becher, SVG-Stil), `.die` (`--d: 52px`, `.sm` 40px, `.xs` 30px, `.fs` 24px, `.held`, `.open`), `.dicerow`, `.throw` (bis 6 Würfel im Hero), `.fs-cards`, `.fs-dice`, `.fs-sheet` (SVG-Stil).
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

- **Flächen & Text:** `--page`, `--surface`, `--ink`, `--ink-strong`, `--muted`, `--line`, `--control-line`, `--summary-hover`, `--paper`, `--white`.
- **Filz / Kopf / Spickzettel:** `--felt`, `--on-felt`, `--on-felt-soft`, `--felt-text`, `--felt-soft`, `--felt-btn`, `--felt-btn-text`, `--felt-chip`, `--felt-chip-hover`, `--head-bg`, `--head-bg-2`, `--head-text`, `--head-soft`, `--head-accent`, `--head-well`, `--head-chip`, `--head-chip-border`, `--cheat-bg`, `--cheat-text`, `--cheat-heading`, `--cheat-dt`.
- **Akzente & Status:** `--gold`, `--gold-line`, `--highlight`, `--red`, `--on-red`, `--logo-red`, `--ok`, `--ko`, `--ok-surface`, `--ko-surface`, `--on-green`, `--decision-note`.
- **Rundungen:** `--radius-box` (8px: Boxen, Kästen, Dialoge), `--radius-card` (6px: kleine Karten, Listeneinträge, Eingabefelder), `--radius-btn` (6px: Knöpfe und Chips; rund nur bei reinen Icon-Knöpfen). Keine festen px-Werte für Boxen, Karten und Knöpfe.
- **Knöpfe & Chips:** `--radius-btn`, Primärknopf `--felt` (dunkle Schrift `--card-ink`), Auswahl (gewählt/aktiv) mit Rahmen `--gold-line` auf `--summary-hover`, Akzent `--accent` nur für „Nein“ mit Schrift `--on-accent`.
- **Karten & Holz:** `--card-ink`, `--card-red`, `--card-red-dark`, `--card-green`, `--card-brown`, `--card-gold`, `--wood-a`, `--wood-b`, `--wood-edge`, `--wood-text`, `--wood-text-shadow`, `--wood-text-55`, `--wood-bg`.
- **Transparenzen (statt `rgba()`):** `--shade-10`, `--shade-12`, `--shade-16`, `--shade-18`, `--shade-20`, `--shade-24`, `--shade-25`, `--shade-30`, `--shade-40`, `--backdrop`; `--light-14`, `--light-25`, `--light-35`, `--light-45`, `--light-50`, `--light-70`.
- **Schatten:** `--shadow-sm`, `--shadow-md`, `--shadow-menu`, `--shadow-panel`, `--shadow-bar`, `--shadow-dialog`, `--shadow-lift`, `--shadow-btn-hover`, `--shadow-btn-hover-dark`, `--shadow-tag`, `--shadow-card`, `--shadow-card-sm`, `--shadow-card-fan`, `--shadow-die`, `--shadow-sheet`, `--shadow-wood`.
- **Schriften:** `--font-body`, `--font-display`, `--font-display-weight`, `--font-cards`, `--font-cards-weight`, `--font-emoji`.

## Name und Tagline auf dem Hub

Kommen aus `common.json` des Spiels (de + en Pflicht, Test in `packages/core/test/games.test.js`): `h1` als Name
(oder `name`, wenn `h1` mehr als der Name ist, z. B. Shithead „in 3 Minuten“) und `tagline` als Zeile auf hostelgames.com
und im Web-App-Manifest. Nicht in der `game.json` und nicht im Hub pflegen (`gameTitle()` in `lib/games.js`).

## Standard-i18n-Keys (`packages/core/i18n/standard/`)

Müssen im Spiel **nicht** angelegt werden (nur bei Abweichung überschreiben):
- **Oberste Ebene (`common.json`):** `themeSwitch`, `shH`, `shLead`, `shBtn`, `shCopy`, `shCopied`, `shClose`, `shAlt`, `pgLabel`, `pgRules`, `pgStrategy`, `pgQuick`, `pgSheet`, `navLabel`, `nfT`, `nfH`, `nfBtn`.
- **`info.*`:** `label`, `luck`, `skill`, `easy`, `complex`, `kids`, `adults`, `chill`, `party`, `playersH`, `timeH`, `timeU`, `similarH`, `introH`, `gearH`.

**Links in „Was ihr braucht“ (`info.gearN`):** Teile als `[Text](dice)` oder `[Text](sheet)` schreiben, in jeder Sprache gleich, z. B. `"[5 Würfel](dice), [Block & Stift](sheet)"`. `dice` → Hub-Seite „Würfel online“ (mit `?game=<slug>`, wenn `game.json` ein Feld `dice` hat), `sheet` → eigener Online-Block (wenn `pages` `scoresheet` enthält), sonst Hub-Seite „Online-Spielblöcke“. Immer volle Adressen (`gearParts` in `packages/core/lib/view.js`); Karten, Becher usw. ohne Link.
- **`rules.*`:** `nav.setup`, `nav.how-to-play`, `nav.scoring`, `nav.variants`, `nav.faq`, `nav.practice`, `setupH`, `dealH`, `varH`, `faqH`, `sheetCtaBtn`.
- **`more.*`:** `nav.about`, `nav.hostel`, `nav.advanced`, `nav.players`, `nav.names`, `nav.faq` (Überschrift und Vorspann schreibt das Spiel: `aboutH`, `aboutLead`, `aboutItems` …).
- **`strategy.*`:** `nav.principle`, `principleH`, `nav.mistakes`, `mistakesH`, `ctaRulesH`, `ctaRulesP`, `ctaRulesBtn`, `ctaQuickH`, `ctaQuickBtn`.
- **`quick.*`:** `ctaStratH`, `ctaStratBtn`, `ctaRulesH`, `ctaRulesBtn`.
- **`next.*` (Weiter-Kästen zum Online-Block und zum Spiel gegen Bots):** `ctaSheetH`, `ctaSheetP`, `ctaSheetBtn`, `ctaPlayH`, `ctaPlayP`, `ctaPlayBtn`.
- **`quiz.*`:** `yesBtn`, `noBtn`, `right`, `wrong`, `yes`, `no`, `score`, `next`. Nicht im Core: `top`, `mine`, `card` – sie bestimmen das Bild der Frage (siehe Übungsquiz).
- **`game.*` (Spiel gegen Bots):** `h1`, `back`, `setupH`, `yourName`, `you`, `bots`, `level`, `easy`, `normal`, `start`, `overH`, `again`, `settings`, `ctaBtn`, `botNames` (typische Vornamen der Sprache, `Name/Ersatzname`), `statsH`, `statsGames`, `statsWins`, `statsTotal`, `statsReset`, `statsConfirm`, `statsNote`.
- **`sheet.*`:** `h1`, `noJs`, `newH`, `playersH`, `playerLabel`, `playerDefault`, `add`, `remove`, `start`, `recentH`, `finished`, `resume`, `view`, `delete`, `deleteConfirm`, `storageNote`, `saved`, `allDone`, `turn`, `undo`, `finish`, `newGame`, `enter`, `cancel`, `resultH`, `winner`, `tie`, `points`, `again`, `back`, `allGames`, `playersFixedH`, `running`, `round`, `roundRow`, `total`, `addRound`, `noRounds`, `saveRound`, `deleteRound`, `roundsDone`, `valueInvalid`, `nobody`, `optLimit`, `optPenalty`, `optReset`, `over`, `who`, `calledBy` (mit `{game}` = Name des Spiels), `finishOpen`.
- **`legal.*` (Footer, Einwilligungsbanner, `CookieSettings`):** `imprint`, `privacy`, `consent`, `consentLabel`, `accept`, `decline`, `cookies`.
- **`footer.*` (Footer der Spielseiten, `GameFooter.astro`):** `home` (Beschriftung des Logo-Links), `about` (Zeile über Hostelgames), `againH` (mit `{name}` = Name des Spiels, z. B. „Nicht schon wieder Shithead?“), `againSub`, `random` (Würfel-Knopf), `project` („ein Projekt von“). „Alle Spiele A–Z“ ist `navAZ` aus den Menütexten.

## Übungsquiz (`i18n/<code>/quiz.json`, optional `assets/quiz.js`)

Erscheint automatisch am Ende der Regelseite, sobald `quiz.json` Fragen hat oder `assets/quiz.js` existiert.

**Feste Fragen, ohne JavaScript** (Core-Skript `quiz-list.js`): `"questions": [{ "q": "…?", "a": true, "why": "…", "cards": ["7♥", "8♥"] }]` –
`a` true = Ja, Bild optional: `cards` (Rang + ♠ ♥ ♦ ♣), `dice` (1–6), `claim` (Text darunter). `a`, `cards`, `dice` in allen Sprachen gleich.

**Fertige Quiztypen** (`assets/quiz.js` mit `import { … } from "./core/quiz-types.js"`) – nur Karten und Regeln angeben:
- `beatQuiz({ ranks })` – „Darfst du sie legen?“, gleich viele Karten, höherer Rang (`ranks` von niedrig nach hoch; Asshole, President). Texte: `top`, `mine`, `count`, `topHighest`, `equal`, `lower`, `higher`, `highest`.
- `claimQuiz({ points, pointsText, power, powers })` – eine Karte, Behauptung über Punkte oder Fähigkeit (Cabo, Cambio). Texte: `card`, `claimPoints`, `claim_<power>`, `why_<power>` und die Keys aus `pointsText`.
- `trumpQuiz({ ranks, trump, letters?, suits? })` – „Ist sie Trumpf?“ (`trump(rank, suit)` = Key der Erklärung oder `null`; `suits` Standard ♠ ♥ ♦ ♣, Schafkopf `BAVARIAN_SUITS`; Doppelkopf, Schafkopf). Texte: `card`, `plain` und die Keys aus `trump`.

**Andere erzeugte Fragen** (`assets/quiz.js`, gewinnt über `questions`):
- **Imports:** `import { startQuiz, cardHTML, cardsHTML, dieHTML, claim, quizData, pick, fill, RANKS, SUITS } from "./core/quiz.js";`
- **Vertrag:** `startQuiz({ deal: (text) => state, judge: (state, text) => [allowed, why] })`.
- **Stage (`QuizStage.astro`):**
  - `quiz.top` + `quiz.mine` vorhanden → zwei Plätze `#topCard` und `#myCard`.
  - sonst `quiz.card` → ein Platz `#quizCard` + optional `#quizClaim` via `claim(html)`.
- **Zusatzdaten aus anderen Texten:** optional `art/quiz-data.astro` (`<script type="application/json" id="quiz-data" is:inline set:html={JSON.stringify({ … })}></script>`), im JS über `quizData()`.

## Online-Block (`pages/scoresheet.astro` + `assets/scoresheet.js`)

- Seite: den Core-Rahmen ins Layout setzen, mit dem Skript des Spiels:

  ```astro
  ---
  import { ScoreSheet } from "@hostelgames/core/components";
  import Game from "@hostelgames/core/layouts/Game.astro";
  ---
  <Game scripts={["/assets/scoresheet.js"]}><ScoreSheet /></Game>
  ```

  Zusatztexte für das Skript als `<ScoreSheet extra={{ … }} />`.
- Regeln: `startSheet(rules)` aus `./core/scoresheet.js`; für Rundenblöcke `roundsRules(config)` oder `cardRoundsRules(config)` aus `./core/scoresheet-rounds.js`.

## Spiel gegen Bots (`pages/play.astro` + `assets/game/`) – nur auf ausdrückliche Ansage von Jan

- Seite: `<Game styles={["/assets/game/game.css"]} scripts={["/assets/game/ui.js"]}><BotGame>…Tisch…</BotGame></Game>`
  (Imports wie beim Online-Block); optional `<BotGame options={{ bots: [1, 2, 3, 4], botsDefault: 2, levels: ["easy", "normal"], levelDefault: "normal" }}>`.
- Rahmen aus dem Core (`BotGame.astro`, `play.css`): Einstellungen (Name, Bots, Schwierigkeit), Kopfzeile am Tisch, Spielende, Statistik; den Kopf mit Zurück-Link setzt das Layout.
- Skript: `import { startPlay, fill, textItem } from "../core/play.js";` →
  `const play = startPlay({ stats: [{ key: "wins", text: "statsWins" }], start({ bots, level, player, names }) {…}, stop() {…} })`,
  am Ende `play.over({ text, ranking: [{ name, you, note }], result: { wins: true } })`, Texte in `play.texts`.
  Einstellungen und Statistik speichert der Core (`localStorage` `game-settings`, `game-stats`).
- Im Spiel nur den Tisch, Engine, Bots und die Spieltexte; Standardtexte unter `game.*` (siehe oben).

## Steckplätze & Tests

- **Steckplätze (`art/<steckplatz>.astro`, Liste in `packages/core/lib/slots.js`):** `hero-art`, `factsheet-art` (oder `factsheet-gear` / `factsheet-players`), `quiz-stage`, `quiz-data`, `notfound-art`. Nur diese Core-Bausteine kann ein Spiel ersetzen; jede Datei in `art/` liest die Kontextdaten wie eine Seitendatei (`Astro.locals.hg`). Eigene Teile mit eigenem Namen (z. B. `art/ring.astro` bei King’s Cup) sind erlaubt, müssen aber von einer Datei des Spiels importiert werden (`npm run check`).
- **Tests (`tests/site.spec.js`):** `import { test, expect, pathOf, open, siteTests } from "@hostelgames/core/testing";` + `siteTests({ languages, site })` deckt Head, Menüs, Tabs, Steckbrief, Abschnittsleiste = `sections` der game.json, Überschriften, Abschnittsleiste, FAQ/Varianten/Fehler, Quiz, 320/390px-Breite, Offline, 404 und Weiterleitung automatisch ab.
