// Tests for scripts/ci/plan.js. Run: node --test scripts/ci/
import assert from "node:assert/strict";
import { test } from "node:test";
import { plan } from "./plan.js";

test("plan: only the changed game is tested", () => {
  const result = plan({ files: ["games/cabo/figures/rules.astro"] });
  assert.deepEqual(result.games, ["cabo"]);
  assert.equal(result.hub, true);
  assert.equal(plan({ files: ["packages/core/assets/css/01-tokens.css"] }).games.length > 1, true);
});

test("plan: the hub is tested whenever it changes, games in their own folder", () => {
  const onlyHub = plan({ files: ["hub/pages/hub-home.astro"] });
  assert.deepEqual(onlyHub.games, []);
  assert.deepEqual(onlyHub.tests, [{ slug: "hub", dir: "hub", shard: "1/1" }]);
  assert.deepEqual(plan({ files: ["games/cabo/figures/rules.astro"] }).tests.map((t) => t.dir), ["games/cabo", "hub"]);
});

test("plan: a new game only counts for itself and the hub", () => {
  const result = plan({ files: ["games/cabo/game.json", "README.md"] });
  assert.deepEqual(result.games, ["cabo"]);
  assert.equal(result.hub, true);
});

test("plan: a game on its own domain is built with npm run build -- <slug>", () => {
  const shithead = plan({ files: ["games/shithead/figures/rules.astro"] }).deploy.find((site) => site.slug === "shithead");
  assert.equal(shithead.build, "npm run build -- shithead");
  assert.equal(shithead.out, "games/shithead/_site/");
  assert.equal(shithead.ftpDir, "shitheadgame");
});
