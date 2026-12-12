// components/index.js lists every component of the core once, under its file name (import from
// "@hostelgames/core/components"). A new component without its line here would only fail in the build of a page using it.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const DIR = new URL("../components/", import.meta.url);

test("components/index.js: every .astro file exactly once, named like the file", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".astro")).sort();
  const lines = readFileSync(new URL("index.js", DIR), "utf8").split("\n").filter((line) => line.startsWith("export"));
  const exported = lines.map((line) => {
    const [, name, file] = line.match(/^export \{ default as (\w+) \} from "\.\/(\w+\.astro)";$/) ?? [];
    assert.ok(name, `unexpected line: ${line}`);
    assert.equal(`${name}.astro`, file, `${name} should come from ./${name}.astro`);
    return file;
  });
  assert.deepEqual([...exported].sort(), files);
});
