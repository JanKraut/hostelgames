#!/usr/bin/env node
// Runs the one Astro project of the repo (astro.config.mjs, astro/) for one site or for everything:
//
//   node scripts/astro.js build <name>   build of a game (games/<slug>/_site/) or the hub (hub/_site/)
//   node scripts/astro.js build all      hub and games into _site/, laid out like the main domain
//   node scripts/astro.js dev <name>     dev server (PORT, default 8080)
//
// Used by scripts/run.js and scripts/build-all.js (npm run build, npm start); SITE_ORIGIN and
// SITE_PATH_PREFIX pass through (astro/target.js).
import { fileURLToPath } from "node:url";
import { build, dev } from "astro";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const [command, name = "all"] = process.argv.slice(2);
process.env.HG_SITES = name;

if (command === "build") {
  const started = Date.now();
  await build({ root: ROOT, logLevel: process.env.ASTRO_LOG_LEVEL ?? "warn" });
  console.log(`✓ ${name} built in ${((Date.now() - started) / 1000).toFixed(1)} s`);
} else if (command === "dev") {
  await dev({ root: ROOT });
} else {
  console.error(`✗ unknown command "${command}" (build, dev)`);
  process.exit(1);
}
