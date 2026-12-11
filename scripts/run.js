#!/usr/bin/env node
// Runs a script for one game (or the hub). Games have no package.json or configs of their own:
// Eleventy and Playwright run in games/<slug>/ with the shared configs of the core
// (packages/core/config/eleventy.js, playwright.js).
//
//   npm start -- cabo        dev server of games/cabo (npm start -- hub: start page)
//   npm run build -- cabo    check + build of games/cabo only (npm run build without a name: everything)
//   npm test -- cabo         tests of games/cabo (without a name: core unit tests + every game)
//   npm run check -- cabo    translations of games/cabo (without a name: hub + every game)
//
// Extra arguments after the name go to the tool, e.g. npm test -- cabo --grep "rules page".
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import games from "../packages/core/lib/games.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CORE = join(ROOT, "packages/core");
const ELEVENTY = join(ROOT, "node_modules/@11ty/eleventy/cmd.cjs");
const PLAYWRIGHT = join(ROOT, "node_modules/@playwright/test/cli.js");
const CHECK_I18N = join(CORE, "scripts/check-i18n.js");
const ELEVENTY_CONFIG = `--config=${join(CORE, "config/eleventy.js")}`;
const PLAYWRIGHT_CONFIG = `--config=${join(CORE, "config/playwright.js")}`;

/** Command lines of a script for one game (run in games/<slug>/). */
const GAME = {
  check: (rest) => [[process.execPath, CHECK_I18N, ...rest]],
  build: (rest) => [[process.execPath, CHECK_I18N], [process.execPath, ELEVENTY, ELEVENTY_CONFIG, ...rest]],
  start: (rest) => [[process.execPath, ELEVENTY, ELEVENTY_CONFIG, "--serve", ...rest]],
  test: (rest) => [[process.execPath, PLAYWRIGHT, "test", PLAYWRIGHT_CONFIG, ...rest]],
};

const [script, name, ...rest] = process.argv.slice(2);
if (!GAME[script]) {
  console.error(`✗ unknown script "${script}" (check, build, start, test)`);
  process.exit(1);
}

/** Runs one command line; stops everything if it fails. */
function run(args, cwd) {
  const result = spawnSync(args[0], args.slice(1), { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function runGame(slug, args) {
  const dir = join(ROOT, "games", slug);
  for (const command of GAME[script](args)) run(command, dir);
}

function runHub(args) {
  run(["npm", "run", script, "--workspace=hub", ...(args.length ? ["--", ...args] : [])], ROOT);
}

if (!name) {
  if (script === "test") {
    run(["npm", "test", "--workspace=@hostelgames/core"], ROOT);
  } else if (script === "check") {
    runHub([]);
  } else {
    console.error(`✗ which game? e.g. npm ${script === "start" ? "start" : `run ${script}`} -- cabo (or hub)`);
    process.exit(1);
  }
  for (const game of games()) {
    console.log(`\n▶ ${game.slug}: ${script}`);
    runGame(game.slug, []);
  }
} else if (name === "hub") {
  runHub(rest);
} else if (existsSync(join(ROOT, "games", name, "game.json"))) {
  runGame(name, rest);
} else {
  console.error(`✗ there is no games/${name}/game.json`);
  process.exit(1);
}
