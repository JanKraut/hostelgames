#!/usr/bin/env node
// Runs a script for one game (or the hub). Neither has a package.json; the command lines and
// configs come from scripts/lib/sites.js (games: packages/core/config/, hub: hub/eleventy.config.js).
//
//   npm start -- cabo        dev server of games/cabo (npm start -- hub: start page)
//   npm run build -- cabo    check + build of games/cabo only (npm run build without a name: everything)
//   npm test -- cabo         tests of games/cabo (without a name: core unit tests, the hub and every game)
//   npm run check -- cabo    translations of games/cabo (without a name: hub + every game)
//
// Extra arguments after the name go to the tool, e.g. npm test -- cabo --grep "rules page".
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import games from "../packages/core/lib/games.js";
import { ROOT, commands, site } from "./lib/sites.js";

const [script, name, ...rest] = process.argv.slice(2);
if (!commands(script, site("hub"))) {
  console.error(`✗ unknown script "${script}" (check, build, start, test)`);
  process.exit(1);
}

/** Runs one command line; stops everything if it fails. */
function run(args, cwd) {
  const result = spawnSync(args[0], args.slice(1), { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/** Runs the script for one site (a game or the hub) in its folder. */
function runSite(slug, args) {
  const target = site(slug);
  const lines = commands(script, target, args);
  if (!lines.length) console.log(`(${slug}: no ${script})`);
  for (const command of lines) run(command, target.dir);
}

if (!name) {
  if (script === "test") {
    run(["npm", "test", "--workspace=@hostelgames/core"], ROOT);
    console.log("\n▶ hub: test");
    runSite("hub", []);
  } else if (script === "check") {
    runSite("hub", []);
  } else {
    console.error(`✗ which game? e.g. npm ${script === "start" ? "start" : `run ${script}`} -- cabo (or hub)`);
    process.exit(1);
  }
  for (const game of games()) {
    console.log(`\n▶ ${game.slug}: ${script}`);
    runSite(game.slug, []);
  }
} else if (name === "hub" || existsSync(join(ROOT, "games", name, "game.json"))) {
  runSite(name, rest);
} else {
  console.error(`✗ there is no games/${name}/game.json`);
  process.exit(1);
}
