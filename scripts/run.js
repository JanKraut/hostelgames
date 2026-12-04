#!/usr/bin/env node
// Runs a script of one game (or the hub), so the root package.json needs no line per game:
//
//   npm start -- cabo        dev server of games/cabo (npm start -- hub: start page)
//   npm run build -- cabo    build of games/cabo only (npm run build without a name: everything)
//   npm test -- cabo         tests of games/cabo (without a name: every workspace)
//   npm run check -- cabo    translations of games/cabo (without a name: every workspace)
//
// Extra arguments after the name go to the script, e.g. npm test -- cabo --grep "rules page".
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const [script, name, ...rest] = process.argv.slice(2);
const ALL = { test: true, check: true }; // scripts that run for every workspace without a name

let args;
if (!name) {
  if (!ALL[script]) {
    console.error(`✗ which game? e.g. npm ${script === "start" ? "start" : `run ${script}`} -- cabo (or hub)`);
    process.exit(1);
  }
  args = ["run", script, "--workspaces", "--if-present"];
} else {
  const workspace = name === "hub" ? "hub" : `games/${name}`;
  if (!existsSync(new URL(`../${workspace}/package.json`, import.meta.url))) {
    console.error(`✗ there is no ${workspace}/`);
    process.exit(1);
  }
  args = ["run", script, `--workspace=${workspace}`, ...(rest.length ? ["--", ...rest] : [])];
}

const result = spawnSync("npm", args, { stdio: "inherit" });
process.exit(result.status ?? 1);
