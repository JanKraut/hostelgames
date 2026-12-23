#!/usr/bin/env node
// Writes docs/sonderfaelle.md: every special part (figure) of every game – which game, page and
// section calls it ({ "figure": "<name>" } in game.json, part {name === "<name>" && …} in figures/<page>.astro).
// Nobody edits the file by hand. The same name in several games hints at a part that could become a core block.
//
//   node scripts/special-parts.js           update docs/sonderfaelle.md (also run by npm run readme)
//   node scripts/special-parts.js --check   only check (part of npm run check): exit 1 if outdated
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readAstro, specialParts } from "../packages/core/lib/astro-source.js";
import games, { ROOT, fileOf } from "../packages/core/lib/games.js";
import { figuresOf } from "../packages/core/lib/content.js";
import { isContentPage } from "../packages/core/lib/routes.js";

const FILE = new URL("docs/sonderfaelle.md", ROOT);

/** Kind of each special part of a page file, by name: a single core component filled with the game's data, or HTML
 *  of its own (read with Astro's parser, packages/core/lib/astro-source.js). */
function kinds(file) {
  if (!existsSync(file)) return {};
  const found = {};
  for (const { names, component } of specialParts(readAstro(fileURLToPath(file)))) {
    for (const name of names) found[name] = component ? `Core-Baustein \`${component}\` mit Daten des Spiels` : "eigenes HTML";
  }
  return found;
}
const PAGE_NAMES = { rules: "Regeln", strategy: "Strategie", quickstart: "Kurzanleitung", more: "Mehr", variants: "Varianten", adults: "Ab 18" };

export function overview(list = games()) {
  const rows = [];
  const byName = new Map();
  for (const game of list) {
    for (const page of game.pages.filter(isContentPage)) {
      const file = new URL(fileOf(page), game.dir);
      const kindOf = kinds(file);
      for (const { name, section } of figuresOf(game, page)) {
        const kind = kindOf[name] ?? "eigenes HTML";
        rows.push(`| ${game.name} | ${PAGE_NAMES[page] ?? page} | ${section ? `\`#${section}\`` : "–"} | \`${name}\` | ${kind} | [${fileOf(page)}](../games/${game.slug}/${fileOf(page)}) |`);
        if (kind === "eigenes HTML") byName.set(name, [...(byName.get(name) ?? []), game.name]);
      }
    }
  }
  const shared = [...byName].filter(([, names]) => new Set(names).size > 1).map(([name, names]) => `- \`${name}\`: ${[...new Set(names)].join(", ")}`);
  return [
    "# Sonderfälle",
    "",
    "Erzeugt aus den `game.json`-Dateien (`npm run readme`, geprüft von `npm run check`), nicht von Hand ändern.",
    "",
    "Regeln, Strategie, Kurzanleitung, Mehr, Varianten und „Ab 18“ eines Spiels entstehen aus seinem Inhalt in der `game.json`",
    "(`sections`, `strategySections`, `quickstart`, `moreSections`, `variantsSections`, `adultsSections`, bei eigenen Seiten `<seite>Sections`; Aufbau: `packages/core/lib/content.js`). Was nicht aus den",
    "Standard-Bausteinen entsteht, ist ein Sonderfall: `{ \"figure\": \"<name>\" }` in der `game.json` zeigt den Teil",
    "`{name === \"<name>\" && …}` der Seitendatei des Spiels (`figures/<seite>.astro`). Ein Spiel ohne Sonderfälle auf einer",
    "Seite hat keine Seitendatei.",
    "",
    "| Spiel | Seite | Abschnitt | Sonderfall | Art | Datei |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Eigenes HTML mit gleichem Namen in mehreren Spielen",
    "",
    "Hinweis auf Teile, die vielleicht ein gemeinsamer Core-Baustein werden könnten (gleicher Name heißt nicht gleicher Inhalt).",
    "Sonderfälle der Art „Core-Baustein mit Daten des Spiels“ sind schon gemeinsam; nur ihre Daten gehören dem Spiel.",
    "",
    ...(shared.length ? shared : ["– keine –"]),
    "",
  ].join("\n");
}

const updated = overview();
const current = existsSync(FILE) ? readFileSync(FILE, "utf8") : "";
if (process.argv.includes("--check")) {
  if (updated !== current) {
    console.error("✗ docs/sonderfaelle.md is outdated – run: npm run readme");
    process.exit(1);
  }
  console.log("✓ docs/sonderfaelle.md is up to date");
} else if (updated !== current) {
  writeFileSync(FILE, updated);
  console.log("✓ docs/sonderfaelle.md updated");
}
