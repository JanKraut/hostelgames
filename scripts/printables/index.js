#!/usr/bin/env node
// Printables of hostelgames.com: score sheets as PDF (and a small preview picture each) for the page
// "Printables" (key "print" in hub/lib/pages.js). Writes hub/assets/print/<file>.pdf and <file>.png.
//
//   npm run printables                  all sheets in all languages
//   CHROME_PATH=/usr/bin/google-chrome npm run printables   (without the Playwright browser)
//
// Sheets: Kniffel (A5, up to 6 players) and the universal score sheet (A4, 8 players, 20 rounds). Every sheet
// shows the two-line Hostelgames logo (core Logomark.astro) and a QR code to the start page of hostelgames.com.
// Texts: texts.js (en, de). Colours: the core tokens (ink, felt, page, gold-line …).
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import TEXTS from "./texts.js";

const require = createRequire(import.meta.url);
const qrcode = require("qrcode-generator");
const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const OUT = join(ROOT, "hub/assets/print");
const URL_START = "https://hostelgames.com/";
export const LANGS = ["en", "de"];

// Core tokens (packages/core/assets/css/01-tokens.css, light)
const C = { ink: "#202020", soft: "#4a3d22", accent: "#8a4b00", felt: "#f4cf71", tint: "#fdf3d8", page: "#fdf9ec", line: "#c9b88f", line2: "#9a8456", muted: "#666666" };

const logo = () => {
  const src = readFileSync(join(ROOT, "packages/core/components/Logomark.astro"), "utf8");
  return `<svg class="logo" viewBox="0 0 462 222" role="img" aria-label="Hostelgames">${src.split("---")[2].trim()}</svg>`;
};

function qr(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="${C.ink}" d="${d}"/></svg>`;
}

const font = (w) => readFileSync(join(ROOT, `node_modules/@fontsource/manrope/files/manrope-latin-${w}-normal.woff2`)).toString("base64");
const fonts = () => [400, 700, 800].map((w) => `@font-face{font-family:Manrope;font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`).join("");

const PIPS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] };
const die = (n) => `<svg class="die" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="4" fill="${C.felt}" stroke="${C.ink}" stroke-width="1.4"/>${PIPS[n].map(([x, y]) => `<circle cx="${x * 5}" cy="${y * 5}" r="1.6" fill="${C.ink}"/>`).join("")}</svg>`;
const cells = (n) => "<td></td>".repeat(n);

// Sizes per paper (mm / pt): A4 for the score sheet, A5 for Kniffel
const SIZES = {
  A4: { w: 210, h: 297, pad: "11mm 12mm 10mm", logo: 46, h1: 25, sub: 9.5, cell: 10, hint: 8, qr: 22, foot: 9, footB: 12, names: 13, total: 12, win: 62, gap: 4 },
  A5: { w: 148, h: 210, pad: "8mm 8mm 7mm", logo: 31, h1: 18, sub: 7.5, cell: 8, hint: 6, qr: 16, foot: 6.8, footB: 9, names: 9, total: 8, win: 38, gap: 2.6 },
};

function css(s) {
  return `${fonts()}
@page{size:${s.w}mm ${s.h}mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Manrope,system-ui,sans-serif;color:${C.ink};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:${s.w}mm;height:${s.h}mm;padding:${s.pad};display:flex;flex-direction:column;overflow:hidden}
header{display:flex;align-items:flex-end;justify-content:space-between;gap:6mm;padding-bottom:${s.gap}mm;border-bottom:.6mm solid ${C.ink};margin-bottom:${s.gap}mm}
.logo{width:${s.logo}mm;display:block}
.title{text-align:right}
h1{font-weight:800;font-size:${s.h1}pt;line-height:1}
.title p{font-size:${s.sub}pt;color:${C.soft};margin-top:1.2mm;font-weight:700}
.fields{display:flex;gap:6mm;margin-bottom:${s.gap}mm;font-size:${s.cell}pt;font-weight:700}
.fields span{flex:1;display:flex;align-items:flex-end;gap:2mm}
.fields i{flex:1;border-bottom:.3mm solid ${C.ink};height:6mm}
table{width:100%;border-collapse:collapse;table-layout:fixed;flex:1;border:.6mm solid ${C.ink}}
td,th{border:.25mm solid ${C.line};font-size:${s.cell}pt;padding:0 1.6mm;vertical-align:middle;text-align:left}
th{font-weight:800}
.names th,.names td{height:${s.names}mm;border-bottom:.6mm solid ${C.ink}}
.names th{background:${C.felt};font-size:${s.cell - 1}pt}
.lbl{font-weight:700;white-space:nowrap}
.lbl .die{width:1.25em;height:1.25em;vertical-align:-.28em;margin-right:.45em}
.hint{font-size:${s.hint}pt;color:${C.muted};line-height:1.15;font-weight:400}
.lbl .hint{float:right;margin-top:.25em}
tr.sum td,tr.sum th{background:${C.tint};font-weight:800}
tr.total td,tr.total th{background:${C.felt};font-weight:800;font-size:${s.cell + 1}pt;border-top:.6mm solid ${C.ink};height:${s.total}mm}
tr.split td,tr.split th{border-top:.6mm solid ${C.ink}}
td.r{text-align:center;font-weight:800;color:${C.accent};background:${C.page}}
tr.five td{border-bottom:.45mm solid ${C.line2}}
footer{display:flex;align-items:center;gap:${s.gap + 1}mm;margin-top:${s.gap + 1}mm}
.qr{width:${s.qr}mm;height:${s.qr}mm;flex:none}
.txt{flex:1;font-size:${s.foot}pt;line-height:1.35;color:${C.soft}}
.txt b{display:block;font-size:${s.footB}pt;color:${C.ink};font-weight:800;margin-bottom:.4mm}
.win{width:${s.win}mm;font-size:${s.cell}pt;font-weight:700}
.win i{display:block;border-bottom:.3mm solid ${C.ink};height:${s.qr * 0.36}mm}`;
}

const page = (s, lang, body) => `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><style>${css(s)}</style></head><body><section class="sheet">${body}</section></body></html>`;
const header = (title, sub) => `<header>${logo()}<div class="title"><h1>${title}</h1><p>${sub}</p></div></header>`;
const footer = (t, line) => `<footer>${qr(URL_START)}<div class="txt"><b>Hostelgames.com</b>${line}</div><div class="win">${t.winner}<i></i></div></footer>`;

/** Kniffel, A5: one column per player (like the online score sheet), a hint next to every box. */
function kniffel(t) {
  const k = t.kniffel;
  const P = 6;
  const row = (cls, label, hint = "", n = 0) =>
    `<tr${cls ? ` class="${cls}"` : ""}><td class="lbl">${n ? die(n) : ""}${label}${hint ? `<span class="hint">${hint}</span>` : ""}</td>${cells(P)}</tr>`;
  const rows = [
    `<tr class="names"><th>${k.players}</th>${cells(P)}</tr>`,
    ...k.upper.map(([l, h], i) => row("", l, h, i + 1)),
    row("sum", k.upperSum),
    row("sum", ...k.bonus),
    row("sum", k.upperTotal),
    ...k.lower.map(([l, h], i) => row(i ? "" : "split", l, h)),
    row("sum split", k.lowerSum),
    row("sum", ...k.carry),
    `<tr class="total"><th>${k.total}</th>${cells(P)}</tr>`,
  ];
  return `${header(k.title, k.sub)}<table><colgroup><col style="width:46mm">${"<col>".repeat(P)}</colgroup>${rows.join("")}</table>${footer(t, t.footer.kniffel)}`;
}

/** Universal score sheet, A4: 8 players, 20 rounds, a stronger line after every fifth round. */
function sheet(t) {
  const k = t.sheet;
  const P = 8;
  const R = 20;
  const rows = [`<tr class="names"><th>${k.round}</th>${cells(P)}</tr>`];
  for (let r = 1; r <= R; r++) rows.push(`<tr${r % 5 === 0 && r < R ? ' class="five"' : ""}><td class="r">${r}</td>${cells(P)}</tr>`);
  rows.push(`<tr class="total"><th>${k.total}</th>${cells(P)}</tr>`);
  return `${header(k.title, k.sub)}<div class="fields"><span>${k.game}<i></i></span><span style="flex:.55">${t.date}<i></i></span></div><table><colgroup><col style="width:18mm">${"<col>".repeat(P)}</colgroup>${rows.join("")}</table>${footer(t, t.footer.sheet)}`;
}

export const SHEETS = [
  { key: "kniffel", size: "A5", build: kniffel },
  { key: "sheet", size: "A4", build: sheet },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const lang of LANGS) {
    const t = TEXTS[lang];
    for (const sh of SHEETS) {
      const s = SIZES[sh.size];
      const html = page(s, lang, sh.build(t));
      const file = t[sh.key].file;
      const pg = await browser.newPage({ viewport: { width: Math.round((s.w / 25.4) * 96), height: Math.round((s.h / 25.4) * 96) }, deviceScaleFactor: 400 / ((s.w / 25.4) * 96) });
      await pg.setContent(html, { waitUntil: "load" });
      await pg.pdf({ path: join(OUT, `${file}.pdf`), preferCSSPageSize: true, printBackground: true });
      await pg.screenshot({ path: join(OUT, `${file}.png`) });
      await pg.close();
      console.log(`✓ hub/assets/print/${file}.pdf (${sh.size}, ${lang})`);
    }
  }
  await browser.close();
}
