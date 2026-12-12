#!/usr/bin/env node
// Creates a new game from scripts/new-game/template/ in games/<slug>/, ready to build and test:
//
//   npm run new-game -- <slug> --name "Skat" [--family trick|shedding|climbing|golf|dice|drinking]
//                              [--category cards|dice|drinking] [--domain https://skatgame.de] [--tagline "…"]
//   (--tagline: the English line for the hub page, "tagline" in i18n/en/common.json)
//   npm run new-game -- --families      lists the families
//
// What it makes: game.json (status draft, languages en + de, pages, the content of the rules, strategy
// and quick start pages), CLAUDE.md, README.md, the special parts of the rules page (figures/rules.astro, their data in figures.js), en/de texts
// (every open text starts with "TODO" – `npm run check` lists them), a header picture
// and fact-sheet picture, a placeholder favicon with the first letter, the app icons
// (scripts/generate-icons.js) and site.spec.js. Then it updates the table "Alle Spiele" in README.md.
// No package.json or configs: the one Astro project builds it, tests run with the core config (scripts/run.js).
//
// The family (scripts/new-game/families.js) decides the rules page: its sections with their building blocks
// (card order, trumps, example trick, special cards, card values, powers, example throw, play
// responsibly …) and first texts, the quiz questions (in quiz.json, no JavaScript), the facts in
// game.json and extra pages (golf: online score sheet). Without --family: setup, how to play,
// scoring, with pictures for --category. Category follows the family (dice, drinking), else cards.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CATEGORIES, folderOf } from "../../packages/core/lib/games.js";
import { FAMILIES, SECTIONS, quizQuestions, rulesTexts } from "./families.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const TEMPLATE = join(ROOT, "scripts/new-game/template");

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    name: { type: "string" },
    family: { type: "string", default: "generic" },
    families: { type: "boolean", default: false },
    category: { type: "string" },
    domain: { type: "string" },
    tagline: { type: "string" },
  },
});

const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

if (opts.families) {
  for (const [key, family] of Object.entries(FAMILIES)) console.log(`  ${key.padEnd(10)} ${family.about}`);
  process.exit(0);
}
const slug = positionals[0];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) fail(`usage: npm run new-game -- <slug> --name "Name" [--family ${Object.keys(FAMILIES).join("|")}] [--category cards|dice|drinking] [--domain https://…]`);
const dir = join(ROOT, "games", slug);
if (existsSync(dir)) fail(`games/${slug}/ already exists`);
if (!(opts.family in FAMILIES)) fail(`--family must be one of ${Object.keys(FAMILIES).join(", ")} (npm run new-game -- --families)`);
let family = FAMILIES[opts.family];
const category = opts.category ?? family.category;
if (!CATEGORIES.includes(category)) fail(`--category must be one of ${CATEGORIES.join(", ")}`);
// Without a family, --category dice or drinking is that family.
if (family.byCategory && category !== "cards") family = FAMILIES[category];
if (opts.domain) folderOf(opts.domain, "--domain"); // throws on a broken address
const name = opts.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);

// ---------- copy the template, fill in the placeholders ----------

cpSync(TEMPLATE, dir, { recursive: true });
/** Placeholders in every text of an object (texts from scripts/new-game/families.js). */
const fillTexts = (value) => JSON.parse(fill(JSON.stringify(value)));
const fill = (text) =>
  text
    .replaceAll("__SLUG__", slug)
    .replaceAll("__NAME__", name);
for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  writeFileSync(file, fill(readFileSync(file, "utf8")));
}

// ---------- extra files of the family (e.g. golf: score sheet) ----------

if (family.files) {
  cpSync(join(ROOT, "scripts/new-game/families", family.files), dir, { recursive: true });
  for (const entry of readdirSync(join(ROOT, "scripts/new-game/families", family.files), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(dir, entry.parentPath.slice(join(ROOT, "scripts/new-game/families", family.files).length), entry.name);
    writeFileSync(file, fill(readFileSync(file, "utf8")));
  }
}

// ---------- game.json ----------

// Rules, strategy and quick start are built from game.json (packages/core/lib/content.js): the sections
// of the family with their content; special parts (figures) go to figures/rules.astro, their lists of cards and texts to figures.js.
const blocks = family.sections;
const sections = [...blocks.map((block) => SECTIONS[block].section), "variants", "faq", "practice"];
const pages = family.pages ?? ["rules", "strategy", "quickstart"];
const game = {
  slug,
  name,
  ...(opts.domain ? { domain: opts.domain.replace(/\/$/, "") } : {}),
  category,
  status: "draft",
  languages: ["en", "de"],
  pages,
  sections,
  strategySections: [
    { id: "principle", h: "principleH", lead: "principle", content: [{ strats: "principleItems" }] },
    { id: "tips", h: "tipsH", lead: "tipsLead", content: [{ strats: "tipsItems" }] },
    "mistakes",
  ],
  quickstart: {
    content: [
      { rule: ["ruleH", "rule"], icon: "!" },
      { block: "/rules.setupH", text: "setup" },
      { block: "/rules.playH", text: "play" },
      { block: "endH", text: "end" },
    ],
  },
  related: [],
  players: family.players,
  duration: family.duration,
  factsheet: family.factsheet,
};
if (!pages.includes("strategy")) delete game.strategySections;
if (!pages.includes("quickstart")) delete game.quickstart;
// One line per field (content: one line per section), short lists and objects inline – like the other games.
const inline = (value) =>
  Array.isArray(value) ? `[${value.map(inline).join(", ")}]`
  : value && typeof value === "object" ? `{ ${Object.entries(value).map(([key, v]) => `${JSON.stringify(key)}: ${inline(v)}`).join(", ")} }`
  : JSON.stringify(value);
const field = ([key, value]) => {
  if (Array.isArray(value) && value.some((entry) => entry && typeof entry === "object")) return `  "${key}": [\n${value.map((entry) => `    ${inline(entry)}`).join(",\n")}\n  ]`;
  if (key === "quickstart") return `  "${key}": {\n    "content": [\n${value.content.map((entry) => `      ${inline(entry)}`).join(",\n")}\n    ]\n  }`;
  return `  "${key}": ${inline(value)}`;
};
writeFileSync(join(dir, "game.json"), `{\n${Object.entries(game).filter(([, value]) => value !== undefined).map(field).join(",\n")}\n}\n`);

// ---------- rules page: special parts of the family (figures/rules.astro) ----------

const figures = blocks.flatMap((block) => Object.entries(SECTIONS[block].figures ?? {}));
if (figures.length) {
  const used = [...new Set(figures.flatMap(([, f]) => f.use ?? []))].sort();
  const part = ([figure, { note, astro }]) => `${note ? `{/* ${note} */}\n` : ""}{name === "${figure}" && (\n${astro}\n)}`;
  mkdirSync(join(dir, "figures"), { recursive: true });
  writeFileSync(
    join(dir, "figures/rules.astro"),
    `---
// Sonderfälle der Regelseite: Teile, die nicht aus den Standard-Bausteinen entstehen. Aufruf in game.json
// ({ "figure": "<name>" } in "sections"); Texte wie gewohnt aus t (r = t.rules).
// Familie: ${opts.family}. Bausteine und Aufbau: docs/core-components.md.
${used.length ? `import { ${used.join(", ")} } from "@hostelgames/core/components";\n` : ""}const { name } = Astro.props;
const { t, lang, figures } = Astro.locals.hg;
const r = t.rules;
---
${figures.map(part).join("\n")}
`,
  );
  // Data of the special parts (lists of cards and texts) in figures.js, not in the template.
  const data = figures.filter(([, f]) => f.js);
  if (data.length) {
    const uses = [...new Set(data.flatMap(([, f]) => f.uses ?? []))];
    writeFileSync(
      join(dir, "figures.js"),
      `// Daten der Sonderfälle: welche Karten und Texte eine Grafik zeigt. Das Markup steht in den
// Seitendateien (figures/rules.astro …), dort aufgerufen als figures.<name>(t).
${uses.length ? `import { ${uses.join(", ")} } from "@hostelgames/core/figures";\n` : ""}
${data.map(([, f]) => f.js).join("\n\n")}
`,
    );
  }
}

const writeJson = (path, value) => writeFileSync(join(dir, path), `${JSON.stringify(value, null, 2)}\n`);
const readJson = (path) => JSON.parse(readFileSync(join(dir, path), "utf8"));
const RULES = {
  en: { h1sub: "Rules", varLead: "TODO: agree on these before you start.", quizH: "Quick quiz", quizLead: "TODO: what the quiz is about. Yes or no?", quizNext: "Next question" },
  de: { h1sub: "Regeln", varLead: "TODO: vor dem Start absprechen.", quizH: "Kurzes Quiz", quizLead: "TODO: worum es im Quiz geht. Ja oder nein?", quizNext: "Nächste Frage" },
};
for (const code of ["en", "de"]) {
  const { nav, ...rest } = rulesTexts(blocks, code);
  writeJson(`i18n/${code}/rules.json`, fillTexts({
    h1: name,
    h1sub: RULES[code].h1sub,
    ...(nav ? { nav } : {}),
    ...rest,
    varLead: RULES[code].varLead,
    variants: ["TODO", "TODO"],
    faq: [{ q: "TODO", a: "TODO" }, { q: "TODO", a: "TODO" }],
  }));
  writeJson(`i18n/${code}/quiz.json`, fillTexts({
    h: RULES[code].quizH,
    lead: RULES[code].quizLead,
    next: RULES[code].quizNext,
    questions: quizQuestions(family, code),
  }));
  // Name and tagline on the hub page come from common.json: h1 and tagline (--tagline: English).
  const common = readJson(`i18n/${code}/common.json`);
  if (code === "en" && opts.tagline) common.tagline = opts.tagline;
  if (family.common) {
    for (const [key, value] of Object.entries(fillTexts(family.common[code]))) common[key] = { ...common[key], ...value };
  }
  writeJson(`i18n/${code}/common.json`, common);
}

// ---------- pictures: header, fact sheet, favicon ----------

mkdirSync(join(dir, "art"), { recursive: true }); // empty folders are not in git
writeFileSync(join(dir, "art/hero-art.astro"), family.heroArt);
writeFileSync(join(dir, "art/factsheet-art.astro"), family.factsheetArt);

const letter = name.charAt(0).toUpperCase().replace(/[<&>]/g, "");
writeFileSync(
  join(dir, "assets/favicon.svg"),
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

console.log(`✓ games/${slug}/ created from scripts/new-game/template/ (family ${opts.family}: ${sections.map((entry) => entry.id ?? entry).join(", ")})`);

// ---------- icons, README ----------

const run = (label, args, { optional = false } = {}) => {
  const result = spawnSync(args[0], args.slice(1), { cwd: ROOT, stdio: "inherit" });
  if (result.status === 0) return true;
  if (!optional) fail(`${label} failed`);
  console.warn(`⚠ ${label} failed – run it again later: ${args.join(" ")}`);
  return false;
};

run("app icons", [process.execPath, "scripts/generate-icons.js", slug], { optional: true });
run("README table", [process.execPath, "scripts/readme-games.js"]);
run("docs/sonderfaelle.md", [process.execPath, "scripts/special-parts.js"]);

console.log(`
Next steps:
  1. Texts: games/${slug}/i18n/de/ + en/ (one file per page, all "TODO" – npm run check lists them),
     tagline for the hub page in common.json (en + de), quiz questions in quiz.json (check each against
     the rules), rules for the game in games/${slug}/CLAUDE.md, facts in game.json.
  2. Pictures: art/hero-art.astro, art/factsheet-art.astro, assets/favicon.svg; cards and dice
     in the special parts of figures/rules.astro. Pages: "sections", "strategySections", "quickstart" in game.json.
  3. npm run build -- ${slug}   ·   npm start -- ${slug}   ·   npm test -- ${slug}`);
