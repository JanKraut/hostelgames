#!/usr/bin/env node
// Writes docs/sonderfaelle.md: every special part (figure) of every game – which game, page and
// section calls it ({ "figure": "<name>" } in game.json, macro in src/<page>.njk). Nobody edits
// the file by hand. The same name in several games hints at a part that could become a core block.
//
//   node scripts/special-parts.js           update docs/sonderfaelle.md (also run by npm run readme)
//   node scripts/special-parts.js --check   only check (part of npm run check): exit 1 if outdated
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import games, { PAGES, ROOT } from "../packages/core/lib/games.js";
import { figuresOf, fromData } from "../packages/core/lib/content.js";

const FILE = new URL("docs/sonderfaelle.md", ROOT);
const CORE_FILES = ["blocks.njk", "figures.njk", "card.njk", "dice.njk", "cup.njk", "shithead-card.njk"];

/** Bodies of the macros in a page file: { name: text }. */
function macros(file) {
  if (!existsSync(file)) return {};
  const text = readFileSync(file, "utf8");
  return Object.fromEntries([...text.matchAll(/\{%-?\s*macro\s+(\w+)\([^)]*\)\s*-?%\}([\s\S]*?)\{%-?\s*endmacro/g)].map((m) => [m[1], m[2]]));
}

/** Kind of a special part: a single core block filled with the game's data, or HTML of its own. */
function kindOf(body = "") {
  const fromCore = [...body.matchAll(/\{%-?\s*from\s+"([^"]+)"\s+import\s+([^%]+?)\s*-?%\}/g)].filter((m) => CORE_FILES.includes(m[1])).flatMap((m) => m[2].split(",").map((name) => name.trim()));
  const code = body
    .replace(/\{#[\s\S]*?#\}/g, "")
    .replace(/\{%-?\s*(from|set)\b[\s\S]*?-?%\}/g, "")
    .trim();
  const call = code.match(/^\{\{\s*(\w+)\(([\s\S]*)\)\s*\}\}$/);
  return call && fromCore.includes(call[1]) && !/\}\}[\s\S]*\{\{/.test(code) ? `Core-Baustein \`${call[1]}\` mit Daten des Spiels` : "eigenes HTML";
}
const CONTENT_PAGES = ["rules", "strategy", "quickstart"];
const PAGE_NAMES = { rules: "Regeln", strategy: "Strategie", quickstart: "Kurzanleitung" };

export function overview(list = games()) {
  const rows = [];
  const byName = new Map();
  const legacy = [];
  for (const game of list) {
    for (const page of CONTENT_PAGES.filter((p) => game.pages.includes(p))) {
      if (!fromData(game, page)) {
        legacy.push(`${game.name} (${PAGE_NAMES[page]})`);
        continue;
      }
      const bodies = macros(new URL(`src/${PAGES[page]}`, game.dir));
      for (const { name, section } of figuresOf(game, page)) {
        const kind = kindOf(bodies[name]);
        rows.push(`| ${game.name} | ${PAGE_NAMES[page]} | ${section ? `\`#${section}\`` : "–"} | \`${name}\` | ${kind} | [src/${PAGES[page]}](../games/${game.slug}/src/${PAGES[page]}) |`);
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
    "Regeln, Strategie und Kurzanleitung eines Spiels entstehen aus seinem Inhalt in der `game.json`",
    "(`sections`, `strategySections`, `quickstart`; Aufbau: `packages/core/lib/content.js`). Was nicht aus den",
    "Standard-Bausteinen entsteht, ist ein Sonderfall: `{ \"figure\": \"<name>\" }` in der `game.json` ruft das Makro",
    "`<name>` in der Seitendatei des Spiels auf. Ein Spiel ohne Sonderfälle auf einer Seite hat keine Seitendatei.",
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
    ...(legacy.length ? ["", "## Noch nicht aus Daten gebaut", "", "Diese Seiten sind noch ganze Seitendateien:", "", ...legacy.map((name) => `- ${name}`)] : []),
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
