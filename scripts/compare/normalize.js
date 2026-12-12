// Normalising a built file before comparing (scripts/compare/index.js): removes what changes with every
// build or with the way a generator writes HTML, without visitors noticing. Returns null for binary files
// (compared by hash).
//
// HTML and SVG are parsed and written out again (parse5): the same page then gives the same text, however
// its attributes are quoted, ordered or escaped (data-x='[…]' and data-x="[&quot;…]" are the same attribute).
import { extname } from "node:path";
import { parse, parseFragment, serialize } from "parse5";

const TEXT = new Set([".html", ".css", ".js", ".json", ".webmanifest", ".xml", ".txt", ".svg", ".htaccess", ""]);

/** Asset version in addresses (?v=0123456789), from a hash over all assets. */
const ASSET_VERSION = /([?&]v=)[0-9a-f]{6,}/g;

/** Attributes of every element in name order (the order of attributes does not matter to a browser). */
function sortAttributes(node) {
  if (node.attrs) node.attrs.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const child of node.childNodes ?? []) sortAttributes(child);
  if (node.content) sortAttributes(node.content);
}

/** The same markup, however it was written (see top). */
function canonical(text, ext) {
  const tree = ext === ".html" && /^\s*<!doctype/i.test(text) ? parse(text) : parseFragment(text);
  sortAttributes(tree);
  return serialize(tree);
}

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
  if (ext === ".html" || ext === ".svg") text = html(canonical(text, ext));
  return text;
}
