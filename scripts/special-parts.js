#!/usr/bin/env node
// Writes docs/sonderfaelle.md: every special part (figure) of every game – which game, page and
// section calls it ({ "figure": "<name>" } in game.json, part {name === "<name>" && …} in figures/<page>.astro).
// Nobody edits the file by hand. The same name in several games hints at a part that could become a core block.
//
//   node scripts/special-parts.js           update docs/sonderfaelle.md (also run by npm run readme)
//   node scripts/special-parts.js --check   only check (part of npm run check): exit 1 if outdated
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import games, { PAGES, ROOT } from "../packages/core/lib/games.js";
import { figuresOf } from "../packages/core/lib/content.js";

const FILE = new URL("docs/sonderfaelle.md", ROOT);

/** Bodies of the parts in a page file: { name: markup } for each {name === "<name>" && …}. */
function parts(file) {
  if (!existsSync(file)) return {};
  const text = readFileSync(file, "utf8");
  const found = {};
  for (const match of text.matchAll(/\{name === "(\w+)" &&/g)) {
    // The part ends where its { … } closes (strings and template literals are skipped).
    let depth = 1;
    let i = match.index + 1;
    let quote = null;
    for (; i < text.length && depth; i++) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
    }
    found[match[1]] = text.slice(match.index + match[0].length, i - 1);
  }
  return found;
}

/** Components a page file imports from the core (@hostelgames/core/components). */
const coreComponents = (file) => {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  return [...text.matchAll(/import\s*\{([^}]+)\}\s*from\s*"@hostelgames\/core\/components"/g)].flatMap((m) => m[1].split(",").map((name) => name.trim()));
};

/** Kind of a special part: a single core component filled with the game's data, or HTML of its own. */
function kindOf(body = "", core = []) {
  const code = body.trim().replace(/^\(([\s\S]*)\)$/, "$1").trim();
  const single = code.match(/^<([A-Z]\w*)\b[\s\S]*\/>$/);
  return single && core.includes(single[1]) && !/\/>[\s\S]*</.test(code) ? `Core-Baustein \`${single[1]}\` mit Daten des Spiels` : "eigenes HTML";
}
const CONTENT_PAGES = ["rules", "strategy", "quickstart"];
const PAGE_NAMES = { rules: "Regeln", strategy: "Strategie", quickstart: "Kurzanleitung" };

export function overview(list = games()) {
  const rows = [];
  const byName = new Map();
  for (const game of list) {
    for (const page of CONTENT_PAGES.filter((p) => game.pages.includes(p))) {
      const file = new URL(PAGES[page], game.dir);
      const bodies = parts(file);
      const core = coreComponents(file);
      for (const { name, section } of figuresOf(game, page)) {
        const kind = kindOf(bodies[name], core);
        rows.push(`| ${game.name} | ${PAGE_NAMES[page]} | ${section ? `\`#${section}\`` : "–"} | \`${name}\` | ${kind} | [${PAGES[page]}](../games/${game.slug}/${PAGES[page]}) |`);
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
