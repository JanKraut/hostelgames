// Normalising a built file before comparing (scripts/compare/index.js): removes what changes
// with every build without visitors noticing. Returns null for binary files (compared by hash).
import { extname } from "node:path";

const TEXT = new Set([".html", ".css", ".js", ".json", ".webmanifest", ".xml", ".txt", ".svg", ".htaccess", ""]);

/** Asset version in addresses (?v=0123456789), from a hash over all assets. */
const ASSET_VERSION = /([?&]v=)[0-9a-f]{6,}/g;

/** One line per tag, whitespace collapsed: template changes that only move spaces or line breaks do not count. */
function html(text) {
  return text
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .replace(/></g, ">\n<")
    .trim() + "\n";
}

export function normalize(file, buffer) {
  const ext = file.endsWith(".htaccess") ? ".htaccess" : extname(file);
  if (!TEXT.has(ext)) return null;
  let text = buffer.toString("utf8").replace(ASSET_VERSION, "$1*");
  // Service worker: version hash over all files changes with any change.
  if (file === "sw.js" || file.endsWith("/sw.js")) text = text.replace(/const VERSION = "[^"]*"/, 'const VERSION = "*"');
  if (ext === ".html" || ext === ".svg") text = html(text);
  return text;
}
