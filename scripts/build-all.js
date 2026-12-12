#!/usr/bin/env node
// Builds everything into one folder, laid out like the main domain – one Astro build (astro/target.js):
//
//   _site/              hub (start page, list of games)
//   _site/<path>/       each game in games/ (path from its game.json)
//
//   SITE_ORIGIN       default https://jankraut.github.io (GitHub Pages preview, noindex)
//   SITE_PATH_PREFIX  default /hostelgames/ – for hostelgames.com use SITE_ORIGIN=https://hostelgames.com SITE_PATH_PREFIX=/
//
// The preview gets every game. hostelgames.com only gets the live games without a domain of
// their own (e.g. hostelgames.com/kniffel/); the hub links every other live game to its domain.
//
// A game on its own domain is built on its own instead, e.g.
//   SITE_ORIGIN=https://shitheadgame.de SITE_PATH_PREFIX=/ npm run build -- shithead
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import games from "../packages/core/lib/games.js";
import { PAGES_ORIGIN, PAGES_PREFIX } from "../packages/core/lib/site.js";
import { ROOT, commands, site } from "./lib/sites.js";

// npm run build -- <slug>: only that game (or the hub), as for its own domain.
if (process.argv[2]) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("run.js", import.meta.url)), "build", ...process.argv.slice(2)], { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

function run(label, cwd, args) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(args[0], args.slice(1), { cwd, stdio: "inherit" });
  if (result.status !== 0) {
    console.error(`✗ ${label} failed`);
    process.exit(result.status ?? 1);
  }
}

const indexable = !(process.env.SITE_ORIGIN ?? PAGES_ORIGIN).includes("github.io");
const built = games().filter((game) => !indexable || (game.status === "live" && !game.domain));

// Translation check of every site, then one build of all of them.
for (const name of ["hub", ...built.map((game) => game.slug)]) {
  const target = site(name);
  run(`${name}: check`, target.dir, commands("check", target)[0]);
}
rmSync(join(ROOT, "_site"), { recursive: true, force: true });
run("build", ROOT, [process.execPath, join(ROOT, "scripts/astro.js"), "build", "all"]);

const prefix = process.env.SITE_PATH_PREFIX ?? PAGES_PREFIX;
console.log(`\n✓ Built ${built.length} game(s) and the hub into _site/ (path prefix ${prefix})`);
