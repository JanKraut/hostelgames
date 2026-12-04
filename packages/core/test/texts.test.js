// One folder per language, one file per page (lib/texts.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readTexts, textFiles, textLanguages } from "../lib/texts.js";

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), "texts-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), JSON.stringify(content));
  }
  return pathToFileURL(dir + "/");
}

test("common.json and one file per page read as one object", () => {
  const dir = fixture({
    "de/common.json": { h1: "Cabo", seo: { rulesT: "Regeln" } },
    "de/rules.json": { setupH: "Aufbau" },
    "de/quick.json": { h: "Kurz" },
  });
  assert.deepEqual(readTexts(dir, "de"), { h1: "Cabo", seo: { rulesT: "Regeln" }, rules: { setupH: "Aufbau" }, quick: { h: "Kurz" } });
  assert.deepEqual(textFiles(dir, "de").map((f) => f.name), ["common", "quick", "rules"]);
});

test("a key in common.json and in its own file is an error", () => {
  const dir = fixture({ "en/common.json": { rules: { a: "x" } }, "en/rules.json": { b: "y" } });
  assert.throws(() => readTexts(dir, "en"), /also in common\.json/);
});

test("a single <code>.json still works, languages from folders and files", () => {
  const dir = fixture({ "en.json": { h1: "X" }, "de/common.json": { h1: "Y" } });
  assert.deepEqual(readTexts(dir, "en"), { h1: "X" });
  assert.deepEqual(textLanguages(dir), ["de", "en"]);
  assert.throws(() => readTexts(dir, "fr"), /no texts for "fr"/);
});
