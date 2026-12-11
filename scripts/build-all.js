#!/usr/bin/env node
// Builds everything into one folder, laid out like the main domain:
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
import { PAGES_PREFIX, PAGES_ORIGIN } from "../packages/core/lib/site.js";
import { ROOT, commands, site } from "./lib/sites.js";

// npm run build -- <slug>: only that game (or the hub), as for its own domain.
if (process.argv[2]) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("run.js", import.meta.url)), "build", ...process.argv.slice(2)], { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

const OUT = join(ROOT, "_site");

let prefix = process.env.SITE_PATH_PREFIX ?? PAGES_PREFIX;
if (!prefix.startsWith("/")) prefix = `/${prefix}`;
if (!prefix.endsWith("/")) prefix += "/";

function run(label, cwd, args, env = {}) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(args[0], args.slice(1), { cwd, stdio: "inherit", env: { ...process.env, ...env } });
  if (result.status !== 0) {
    console.error(`✗ ${label} failed`);
    process.exit(result.status ?? 1);
  }
}

const indexable = !(process.env.SITE_ORIGIN ?? PAGES_ORIGIN).includes("github.io");
const built = games().filter((game) => !indexable || (game.status === "live" && !game.domain));

rmSync(OUT, { recursive: true, force: true });

/** Check and build of one site (scripts/lib/sites.js) into out, under prefix. */
function buildSite(name, out, sitePrefix) {
  const target = site(name);
  const [check, eleventy] = commands("build", target, ["--quiet", `--output=${out}`]);
  run(`${name}: check`, target.dir, check);
  run(`${name} → ${sitePrefix}`, target.dir, eleventy, { SITE_PATH_PREFIX: sitePrefix });
}

buildSite("hub", OUT, prefix);
for (const game of built) buildSite(game.slug, join(OUT, game.path), `${prefix}${game.path}/`);

console.log(`\n✓ Built ${built.length} game(s) and the hub into _site/ (path prefix ${prefix})`);
