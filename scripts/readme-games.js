#!/usr/bin/env node
// Writes the table "Alle Spiele" in README.md from the game.json files, between the markers
// <!-- games:start --> and <!-- games:end -->. Nobody edits the table by hand.
//
//   node scripts/readme-games.js           update README.md (also run by npm run new-game)
//   node scripts/readme-games.js --check   only check (part of npm run check): exit 1 if outdated
import { readFileSync, writeFileSync } from "node:fs";
import games, { ROOT } from "../packages/core/lib/games.js";
import { PAGES_ORIGIN, PAGES_PREFIX } from "../packages/core/lib/site.js";

const FILE = new URL("README.md", ROOT);
const START = "<!-- games:start -->";
const END = "<!-- games:end -->";

const preview = (game) => `${PAGES_ORIGIN}${PAGES_PREFIX}${game.path}/`;
const host = (domain) => new URL(domain).hostname;

function address(game) {
  if (game.status === "live") {
    if (!game.domain) return `https://hostelgames.com/${game.path}/`;
    return `${game.domain.replace(/\/$/, "")} (auch https://hostelgames.com/${game.path}/)`;
  }
  const link = `[Vorschau](${preview(game)})`;
  return game.domain ? `${link} (Domain ${host(game.domain)} noch nicht aktiv)` : link;
}

export function table(list = games()) {
  const rows = list.map((game) => `| [${game.name}](games/${game.slug}/) | ${game.status === "live" ? "Live" : "Entwurf"} | ${address(game)} |`);
  return ["| Spiel | Status | Adresse |", "| --- | --- | --- |", ...rows].join("\n");
}

const readme = readFileSync(FILE, "utf8");
const from = readme.indexOf(START);
const to = readme.indexOf(END);
if (from < 0 || to < from) {
  console.error(`✗ README.md: markers ${START} … ${END} are missing`);
  process.exit(1);
}
const updated = `${readme.slice(0, from + START.length)}\n${table()}\n${readme.slice(to)}`;

if (process.argv.includes("--check")) {
  if (updated !== readme) {
    console.error("✗ README.md: the table “Alle Spiele” is outdated – run: node scripts/readme-games.js");
    process.exit(1);
  }
  console.log("✓ README.md: table “Alle Spiele” is up to date");
} else if (updated !== readme) {
  writeFileSync(FILE, updated);
  console.log("✓ README.md: table “Alle Spiele” updated");
}
