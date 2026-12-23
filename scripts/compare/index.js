#!/usr/bin/env node
// Vergleichsstand: builds an older state of the repo (a git ref, default main) and the current
// working tree, then compares both builds. Meant for changes that should not change anything
// for visitors (clean-ups, the move to another framework, package updates), and as an overview
// of what a change touches.
//
//   npm run compare                      main against the working tree, with screenshots
//   npm run compare -- <ref>             any branch, tag or commit as the reference
//   npm run compare -- --shots=none      without screenshots (a few seconds faster)
//   npm run compare -- --shots=all       screenshots of every page instead of the key pages
//   npm run compare -- --no-build        reuse both builds from the last run
//
//   SITE_ORIGIN=https://hostelgames.com SITE_PATH_PREFIX=/ npm run compare
//                                        as on the main domain (with sitemap.xml, robots.txt)
//
// The reference is built in a git worktree (.compare/base) with its own npm ci, and reused as
// long as the ref still points to the same commit.
//
// Everything goes to .compare/ (not in git): the reference checkout (base/), both builds
// normalised (norm/base, norm/head), screenshots that differ (shots/) and report.md.
// Exit code 1 if anything differs, so it can also run in CI.
//
// Normalised before comparing, because these change with every build without visitors noticing:
// the asset version (?v=…), the service worker version, and whitespace a browser does not show (next to
// block elements). Files that differ only in whitespace between inline elements get their own list. The search
// index (pagefind/, astro/search.js) is left out: it is made from the pages, its file names change with every text.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { normalize } from "./normalize.js";
import { screenshots } from "./shots.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const WORK = join(ROOT, ".compare");
const BASE = join(WORK, "base");

const args = process.argv.slice(2);
const flag = (name) => args.find((arg) => arg.startsWith(`--${name}`));
const ref = args.find((arg) => !arg.startsWith("--")) ?? "main";
const shots = (flag("shots")?.split("=")[1] ?? "key");
const build = !flag("no-build");

function run(command, commandArgs, cwd, quiet = true) {
  const result = spawnSync(command, commandArgs, { cwd, stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
  if (result.status !== 0) {
    if (quiet) process.stderr.write(`${result.stdout ?? ""}${result.stderr ?? ""}`);
    console.error(`✗ ${command} ${commandArgs.join(" ")} failed (in ${relative(ROOT, cwd) || "."})`);
    process.exit(2);
  }
  return result.stdout;
}

// ---------- Both builds ----------
// The reference is only rebuilt when the ref points to another commit than last time.
const sha = run("git", ["rev-parse", "--verify", `${ref}^{commit}`], ROOT).trim();
const SHA_FILE = join(WORK, "base.sha");
// Same commit and same address (SITE_ORIGIN / SITE_PATH_PREFIX) as last time.
const stamp = `${sha} ${process.env.SITE_ORIGIN ?? ""} ${process.env.SITE_PATH_PREFIX ?? ""}`;
const baseReady = existsSync(join(BASE, "_site")) && existsSync(SHA_FILE) && readFileSync(SHA_FILE, "utf8") === stamp;
if (build && baseReady) console.log(`▶ Reference ${ref} (${sha.slice(0, 7)}, from the last run)`);
if (build && !baseReady) {
  mkdirSync(WORK, { recursive: true });
  console.log(`▶ Reference ${ref} (${sha.slice(0, 7)})`);
  rmSync(SHA_FILE, { force: true });
  if (existsSync(BASE)) {
    spawnSync("git", ["worktree", "remove", "--force", BASE], { cwd: ROOT });
    rmSync(BASE, { recursive: true, force: true });
  }
  spawnSync("git", ["worktree", "prune"], { cwd: ROOT });
  run("git", ["worktree", "add", "--detach", BASE, sha], ROOT);
  run("npm", ["ci", "--no-audit", "--no-fund", "--prefer-offline"], BASE);
  run("npm", ["run", "build"], BASE);
  writeFileSync(SHA_FILE, stamp);
}
if (build) {
  console.log("▶ Working tree");
  run("npm", ["run", "build"], ROOT);
}

// ---------- Files ----------
function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split("\\").join("/"))
    .filter((file) => !/(^|\/)pagefind\//.test(file))
    .sort();
}

const baseSite = join(BASE, "_site");
const headSite = join(ROOT, "_site");
const baseFiles = new Set(listFiles(baseSite));
const headFiles = new Set(listFiles(headSite));
const added = [...headFiles].filter((file) => !baseFiles.has(file));
const removed = [...baseFiles].filter((file) => !headFiles.has(file));
const changed = [];
// HTML that differs only in whitespace between inline elements (<a>x</a> <a>y</a> vs <a>x</a><a>y</a>): visible
// or not depending on CSS (not in a flex row), so listed on its own – the screenshots decide.
const spacing = [];

const NORM = join(WORK, "norm");
const NORM_SPACING = join(WORK, "norm-spacing");
rmSync(NORM, { recursive: true, force: true });
rmSync(NORM_SPACING, { recursive: true, force: true });
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");

for (const file of [...headFiles].filter((f) => baseFiles.has(f))) {
  const a = readFileSync(join(baseSite, file));
  const b = readFileSync(join(headSite, file));
  if (hash(a) === hash(b)) continue;
  const na = normalize(file, a);
  const nb = normalize(file, b);
  if (na === null || nb === null || na !== nb) {
    const onlySpacing = na !== null && nb !== null && normalize(file, a, { loose: true }) === normalize(file, b, { loose: true });
    (onlySpacing ? spacing : changed).push(file);
    if (na !== null && nb !== null) {
      for (const [side, text] of [["base", na], ["head", nb]]) {
        const target = join(onlySpacing ? NORM_SPACING : NORM, side, file);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, text);
      }
    }
  }
}

// Readable diff of the normalised text files (git diff --no-index, as in a pull request).
let diff = "";
if (changed.length && existsSync(NORM)) {
  diff = spawnSync("git", ["diff", "--no-index", "--no-color", "--stat=200", "-U2", join(NORM, "base"), join(NORM, "head")], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout;
  diff = diff.split(join(NORM, "base")).join("").split(join(NORM, "head")).join("").split(`${NORM}/`).join("");
}

// ---------- Screenshots ----------
let shotResult = { pages: 0, differing: [], texts: [] };
if (shots !== "none") {
  console.log(`▶ Screenshots (${shots === "all" ? "every page" : "key pages"})`);
  shotResult = await screenshots({ baseSite, headSite, out: join(WORK, "shots"), all: shots === "all", files: [...headFiles].filter((f) => baseFiles.has(f)) });
}

// ---------- Report ----------
const lines = [`# Vergleich ${ref} → Arbeitsstand`, ""];
const section = (title, list) => {
  lines.push(`## ${title} (${list.length})`, "");
  for (const item of list) lines.push(`- ${item}`);
  if (list.length) lines.push("");
};
section("Neu", added);
section("Entfernt", removed);
section("Geändert (nach Bereinigung)", changed);
section("Nur Leerraum zwischen Inline-Elementen geändert (sichtbar je nach CSS; Dateien in .compare/norm-spacing/)", spacing);
if (shots !== "none") section(`Screenshots mit Unterschied (von ${shotResult.pages})`, shotResult.differing);
if (shots !== "none") section(`Sichtbarer Text mit Unterschied (von ${shotResult.pages})`, shotResult.texts);
if (diff) lines.push("## Unterschiede", "", "```diff", diff.trimEnd(), "```", "");
writeFileSync(join(WORK, "report.md"), lines.join("\n"));

const same = !added.length && !removed.length && !changed.length && !spacing.length && !shotResult.differing.length && !shotResult.texts.length;
console.log("");
console.log(`  neu ${added.length} · entfernt ${removed.length} · geändert ${changed.length} · nur Leerraum ${spacing.length}` + (shots !== "none" ? ` · Screenshots anders ${shotResult.differing.length}/${shotResult.pages} · Text anders ${shotResult.texts.length}/${shotResult.pages}` : ""));
if (same) {
  console.log(`✓ Kein Unterschied zu ${ref} (${headFiles.size} Dateien)`);
} else {
  for (const file of [...added.map((f) => `+ ${f}`), ...removed.map((f) => `- ${f}`), ...changed.map((f) => `~ ${f}`)].slice(0, 40)) console.log(`  ${file}`);
  for (const shot of shotResult.differing.slice(0, 20)) console.log(`  ◐ ${shot}`);
  for (const text of shotResult.texts.slice(0, 20)) console.log(`  ✎ ${text}`);
  if (spacing.length && shots !== "all") console.log(`  ${spacing.length} Seite(n) nur mit anderem Leerraum zwischen Inline-Elementen: mit --shots=all prüfen, ob man es sieht`);
  console.log(`✗ Unterschiede zu ${ref} – Bericht: .compare/report.md` + (shotResult.differing.length ? ", Bilder: .compare/shots/" : ""));
}
process.exit(same ? 0 : 1);
