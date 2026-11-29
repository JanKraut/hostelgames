#!/usr/bin/env node
// Generates app icons (favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png,
// icon-maskable-512.png) from each game's src/assets/favicon.svg using Playwright Chromium.
//
// Usage:
//   node scripts/generate-icons.js              # only games with missing icons
//   node scripts/generate-icons.js kniffel      # specific game(s)
//   node scripts/generate-icons.js --force      # regenerate all games
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import games from "../packages/core/lib/games.js";

const BG = "#f4cf71";

/** Packs PNG buffers into a standard multi-size ICO file (PNG-in-ICO, Vista+ / all browsers). */
function packIco(entries) {
  const header = Buffer.alloc(6 + entries.length * 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = ICO
  header.writeUInt16LE(entries.length, 4);
  let offset = header.length;
  entries.forEach(({ size, png }, i) => {
    const pos = 6 + i * 16;
    header[pos] = size >= 256 ? 0 : size;
    header[pos + 1] = size >= 256 ? 0 : size;
    header[pos + 2] = 0; // palette
    header[pos + 3] = 0; // reserved
    header.writeUInt16LE(1, pos + 4); // planes
    header.writeUInt16LE(32, pos + 6); // bpp
    header.writeUInt32LE(png.length, pos + 8);
    header.writeUInt32LE(offset, pos + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...entries.map((e) => e.png)]);
}

/** Renders an SVG into a PNG buffer at size×size; optional solid background and safe-zone scale. */
async function renderSvg(page, svg, size, { background = null, scale = 1 } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * scale);
  await page.setContent(`<!doctype html>
    <style>
      html, body { margin: 0; width: ${size}px; height: ${size}px; display: grid; place-items: center; background: ${background ?? "transparent"}; overflow: hidden; }
      svg { width: ${inner}px; height: ${inner}px; display: block; }
    </style>
    ${svg}`);
  return page.screenshot({ type: "png", omitBackground: !background });
}

const args = process.argv.slice(2);
const force = args.includes("--force");
const filter = args.filter((a) => !a.startsWith("--"));

const targets = games().filter((g) => !filter.length || filter.includes(g.slug));
if (!targets.length) {
  console.error("No matching games found.");
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const game of targets) {
    const dir = fileURLToPath(game.dir);
    const srcDir = join(dir, "src");
    const assetsDir = join(srcDir, "assets");
    const svgPath = join(assetsDir, "favicon.svg");
    if (!existsSync(svgPath)) {
      console.warn(`! ${game.slug}: missing src/assets/favicon.svg, skipped`);
      continue;
    }

    const outputs = [
      join(srcDir, "favicon.ico"),
      join(assetsDir, "apple-touch-icon.png"),
      join(assetsDir, "icon-192.png"),
      join(assetsDir, "icon-512.png"),
      join(assetsDir, "icon-maskable-512.png"),
    ];
    if (!force && outputs.every((file) => existsSync(file))) {
      console.log(`= ${game.slug}: icons already exist (use --force to regenerate)`);
      continue;
    }

    const svg = readFileSync(svgPath, "utf8");
    const icoEntries = [];
    for (const size of [16, 32, 48]) {
      icoEntries.push({ size, png: await renderSvg(page, svg, size) });
    }
    writeFileSync(join(srcDir, "favicon.ico"), packIco(icoEntries));
    writeFileSync(join(assetsDir, "apple-touch-icon.png"), await renderSvg(page, svg, 180, { background: BG }));
    writeFileSync(join(assetsDir, "icon-192.png"), await renderSvg(page, svg, 192));
    writeFileSync(join(assetsDir, "icon-512.png"), await renderSvg(page, svg, 512));
    writeFileSync(join(assetsDir, "icon-maskable-512.png"), await renderSvg(page, svg, 512, { background: BG, scale: 0.8 }));
    console.log(`✓ ${game.slug}: generated 5 app icon files`);
  }
} finally {
  await browser.close();
}
