#!/usr/bin/env node
// Creates a new game from scripts/template/ in games/<slug>/, ready to build and test:
//
//   npm run new-game -- <slug> --name "Skat" [--category cards|dice|drinking]
//                              [--domain https://skatgame.de] [--tagline "…"]
//
// What it makes: game.json (status draft, languages en + de, pages rules, strategy, quickstart),
// package.json, configs, CLAUDE.md, README.md, the three pages in the standard layout, en/de texts
// (every open text starts with "TODO" – `npm run check` lists them), a header picture
// and fact-sheet picture matching the category, a placeholder favicon with the first letter, the
// app icons (scripts/generate-icons.js) and site.spec.js. Then it runs `npm install` (new
// workspace in package-lock.json) and updates the table "Alle Spiele" in README.md.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CATEGORIES, folderOf } from "../packages/core/lib/games.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const TEMPLATE = join(ROOT, "scripts/template");

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    name: { type: "string" },
    category: { type: "string", default: "cards" },
    domain: { type: "string" },
    tagline: { type: "string" },
    "skip-install": { type: "boolean", default: false },
  },
});

const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

const slug = positionals[0];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) fail('usage: npm run new-game -- <slug> --name "Name" [--category cards|dice|drinking] [--domain https://…]');
const dir = join(ROOT, "games", slug);
if (existsSync(dir)) fail(`games/${slug}/ already exists`);
if (!CATEGORIES.includes(opts.category)) fail(`--category must be one of ${CATEGORIES.join(", ")}`);
if (opts.domain) folderOf(opts.domain, "--domain"); // throws on a broken address
const name = opts.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);

// Versions of Eleventy and Playwright: the same as in every other game.
const lock = JSON.parse(readFileSync(join(ROOT, "package-lock.json"), "utf8"));
const version = (pkg) => lock.packages[`node_modules/${pkg}`]?.version ?? "*";

// ---------- copy the template, fill in the placeholders ----------

cpSync(TEMPLATE, dir, { recursive: true });
const fill = (text) =>
  text
    .replaceAll("__SLUG__", slug)
    .replaceAll("__NAME__", name)
    .replaceAll("__ELEVENTY__", version("@11ty/eleventy"))
    .replaceAll("__PLAYWRIGHT__", version("@playwright/test"));
for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  writeFileSync(file, fill(readFileSync(file, "utf8")));
}

// ---------- game.json ----------

const game = {
  slug,
  name,
  tagline: opts.tagline ?? "TODO: one line for the start page",
  ...(opts.domain ? { domain: opts.domain.replace(/\/$/, "") } : {}),
  category: opts.category,
  status: "draft",
  languages: ["en", "de"],
  pages: ["rules", "strategy", "quickstart"],
  related: [],
  players: { min: 2, max: 6 },
  duration: "20–30 min",
  factsheet: { scales: [["luck", "skill", 50], ["easy", "complex", 30], ["kids", "adults", 30]], people: [2, 3] },
};
// One line per field, short lists and objects inline – like the other games.
const inline = (value) => JSON.stringify(value).replace(/,(?=["\[{\d])/g, ", ").replace(/":/g, '": ').replace(/^\{(.*)\}$/, "{ $1 }");
const json = `{\n${Object.entries(game).map(([key, value]) => `  "${key}": ${inline(value)}`).join(",\n")}\n}`;
writeFileSync(join(dir, "game.json"), `${json}\n`);

// ---------- pictures: header, fact sheet, favicon ----------

const dice = opts.category === "dice";
const heroArt = dice
  ? `{#- Picture in the big header (core includes/hero.njk), between the intro and the goal. -#}
{%- from "dice.njk" import die -%}
<div class="throw" aria-hidden="true">{% for n in [3, 5, 1, 6, 4] %}{{ die(n) }}{% endfor %}</div>
`
  : `{#- Picture in the big header (core includes/hero.njk), between the intro and the goal. -#}
{%- from "card.njk" import card -%}
<div class="fan" aria-hidden="true">
  {{ card("A", "♠") }}
  {{ card("K", "♥") }}
  {{ card("Q", "♣") }}
  {{ card("J", "♦") }}
</div>
`;
const factsheetArt = dice
  ? `{#- Picture in the fact sheet box "What you need" (core includes/factsheet-gear.njk). -#}
{%- from "dice.njk" import die -%}
<span class="fs-dice">{{ die(5, "fs") }}</span>
`
  : `{#- Picture in the fact sheet box "What you need" (core includes/factsheet-gear.njk). -#}
{%- from "card.njk" import card -%}
<span class="fs-cards">{{ card("A", "♠", "xs") }}{{ card("K", "♥", "xs") }}</span>
`;
mkdirSync(join(dir, "src/_includes"), { recursive: true }); // empty folders are not in git
writeFileSync(join(dir, "src/_includes/hero-art.njk"), heroArt);
writeFileSync(join(dir, "src/_includes/factsheet-art.njk"), factsheetArt);

const letter = name.charAt(0).toUpperCase().replace(/[<&>]/g, "");
writeFileSync(
  join(dir, "src/assets/favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <!-- Platzhalter: Spielkarte mit dem Anfangsbuchstaben. Durch das eigene Favicon ersetzen,
       danach: node scripts/generate-icons.js ${slug} --force -->
  <rect width="64" height="64" rx="14" fill="#f4cf71"/>
  <g transform="rotate(-6 32 32)">
    <rect x="15" y="9" width="34" height="46" rx="5" fill="#fbfaf6" stroke="#4a3d22" stroke-opacity=".35"/>
    <text x="32" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="#D2452F">${letter}</text>
  </g>
</svg>
`,
);

console.log(`✓ games/${slug}/ created from scripts/template/`);

// ---------- icons, package-lock.json, README ----------

const run = (label, args, { optional = false } = {}) => {
  const result = spawnSync(args[0], args.slice(1), { cwd: ROOT, stdio: "inherit" });
  if (result.status === 0) return true;
  if (!optional) fail(`${label} failed`);
  console.warn(`⚠ ${label} failed – run it again later: ${args.join(" ")}`);
  return false;
};

run("app icons", [process.execPath, "scripts/generate-icons.js", slug], { optional: true });
if (!opts["skip-install"]) run("npm install", ["npm", "install", "--no-audit", "--no-fund"]);
run("README table", [process.execPath, "scripts/readme-games.js"]);

console.log(`
Next steps:
  1. Texts: games/${slug}/src/_data/i18n/de/ + en/ (one file per page, all "TODO" – npm run check lists them),
     rules for the game in games/${slug}/CLAUDE.md, tagline and facts in game.json.
  2. Pictures: src/_includes/hero-art.njk, factsheet-art.njk, src/assets/favicon.svg.
  3. npm run build -- ${slug}   ·   npm start -- ${slug}   ·   npm test -- ${slug}`);
