#!/usr/bin/env node
// Decides what CI tests and deploys, from the files changed between two commits.
// Used by .github/workflows/ci.yml (job "plan"); can be run locally too:
//
//   BASE=origin/main HEAD=HEAD node scripts/ci/plan.js
//
//   BASE / HEAD   commits to compare. Empty or all zeros (new branch): everything counts as changed.
//   ALL=true      treat everything as changed (manual run of the workflow).
//
// A game counts as changed if a file in games/<slug>/ changed. A change in shared code
// (packages/, scripts/, astro/, astro.config.mjs, .github/, package.json, package-lock.json) counts for every game.
// Games have no package.json of their own, so adding a game only changes games/<slug>/ and README.md.
// The hub (hostelgames.com) changes with hub/ or with any change that changes a game.
//
// Hetzner: the FTP login of "hetzner-webhosting" is the main folder "hostelgames.com";
// every site has its own subfolder in it, e.g. "shitheadgame" or "hostelgames" (hub).
//
// Settings in a game's game.json (the hub's in hub/hub.json):
//   "domain": "https://…"                 only sites with a domain are deployed
//   "testShards": 3                       split its browser tests over 3 parallel runners (default 1)
//   "deploy": {
//     "environment": "shithead-hetzner"   optional own GitHub environment with its own FTP secrets
//                                         (default "hetzner-webhosting", shared by all)
//   }
// The FTP subfolder is always the domain without its ending: shitheadgame.de → shitheadgame,
// hostelgames.com → hostelgames (folderOf in packages/core/lib/games.js).
// Two sites may never upload into the same folder of the same environment.
//
// Writes to $GITHUB_OUTPUT (or prints): games, tests, deploy (JSON), hub (true/false), playwright.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import games, { ROOT, folderOf } from "../../packages/core/lib/games.js";

export const DEFAULT_ENVIRONMENT = "hetzner-webhosting";
const SHARED = [/^packages\//, /^scripts\//, /^astro\//, /^astro\.config\.mjs$/, /^\.github\//, /^package(-lock)?\.json$/];

function changedFiles(base, head) {
  if (!base || /^0+$/.test(base)) return null; // unknown: everything
  try {
    return execFileSync("git", ["diff", "--name-only", base, head || "HEAD"], { cwd: new URL(ROOT), encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
  } catch {
    return null; // base not in history (e.g. force push): everything
  }
}

export function plan({ files, all = false }) {
  const everything = all || files === null || files.some((file) => SHARED.some((re) => re.test(file)));
  const list = games();
  const changed = list.filter((game) => everything || files.some((file) => file.startsWith(`games/${game.slug}/`)));

  const hubChanged = everything || changed.length > 0 || files.some((file) => file.startsWith("hub/"));
  const hub = { ...JSON.parse(readFileSync(new URL("hub/hub.json", ROOT), "utf8")), slug: "hub" };

  // Every site with a domain, as the deploy job needs it. Games with status "draft" are only in
  // the preview (GitHub Pages) and never deployed to their own domain.
  const sites = [...list.map((game) => ({ ...game, dir: `games/${game.slug}` })), { ...hub, dir: "hub" }]
    .filter((site) => site.domain && site.status !== "draft")
    .map((site) => ({
      slug: site.slug,
      domain: site.domain.replace(/\/$/, ""),
      environment: site.deploy?.environment ?? DEFAULT_ENVIRONMENT,
      ftpDir: folderOf(site.domain, site.dir),
      // The hub is built with the live games that have no domain of their own, which then
      // live at hostelgames.com/<path>/ (scripts/build-all.js).
      // A game with its own domain is built on its own.
      build: site.slug === "hub" ? "npm run build" : `npm run build -- ${site.slug}`,
      out: site.slug === "hub" ? "_site/" : `${site.dir}/_site/`,
    }));

  // Safety: with --delete, two sites in one folder would wipe each other.
  const targets = new Map();
  for (const site of sites) {
    if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(site.ftpDir) || site.ftpDir.split("/").includes("..")) {
      throw new Error(`${site.slug}: folder "${site.ftpDir}" must be a plain subfolder like "shitheadgame"`);
    }
    const key = `${site.environment}/${site.ftpDir}`;
    if (targets.has(key)) throw new Error(`${targets.get(key)} and ${site.slug} would deploy into the same folder (${key})`);
    targets.set(key, site.slug);
  }
  const deploy = sites.filter((site) => (site.slug === "hub" ? hubChanged : changed.some((game) => game.slug === site.slug)));

  // Browser tests of each changed site (the hub too), split into shards (testShards in game.json / hub.json).
  const tested = [...changed.map((game) => ({ ...game, dir: `games/${game.slug}` })), ...(hubChanged ? [{ ...hub, dir: "hub" }] : [])];
  const tests = tested.flatMap((site) => {
    const total = Math.max(1, Number(site.testShards ?? 1));
    return Array.from({ length: total }, (_, i) => ({ slug: site.slug, dir: site.dir, shard: `${i + 1}/${total}` }));
  });

  return {
    games: changed.map((game) => game.slug),
    tests,
    deploy,
    hub: hubChanged,
  };
}

function playwrightVersion() {
  const lock = JSON.parse(readFileSync(new URL("package-lock.json", ROOT), "utf8"));
  return lock.packages["node_modules/@playwright/test"]?.version ?? "";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = changedFiles(process.env.BASE, process.env.HEAD);
  const result = plan({ files, all: process.env.ALL === "true" });
  const output = {
    games: JSON.stringify(result.games),
    tests: JSON.stringify(result.tests),
    deploy: JSON.stringify(result.deploy),
    hub: String(result.hub),
    playwright: playwrightVersion(),
  };
  console.log(files === null ? "Changed: everything" : `Changed files: ${files.length}`);
  for (const [key, value] of Object.entries(output)) console.log(`${key}=${value}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(output).map(([k, v]) => `${k}=${v}\n`).join(""));
  }
}
