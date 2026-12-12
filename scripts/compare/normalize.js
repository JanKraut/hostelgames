// Normalising a built file before comparing (scripts/compare/index.js): removes what changes with every
// build or with the way a generator writes HTML, without visitors noticing. Returns null for binary files
// (compared by hash).
//
// HTML and SVG are parsed and written out again (parse5): the same page then gives the same text, however
// its attributes are quoted, ordered or escaped (data-x='[…]' and data-x="[&quot;…]" are the same attribute).
// Whitespace counts only where a browser shows it: next to block elements it is dropped, between inline
// elements and text it becomes one space (tidyWhitespace).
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

// Elements laid out as blocks (and those never shown): whitespace next to them is not visible, so it does not count.
// Between inline elements and text a space is visible ("<a>x</a> <a>y</a>" ≠ "<a>x</a><a>y</a>"), so one is kept.
const BLOCK = new Set(
  ("html head body title meta link style script noscript template base address article aside blockquote details dialog dd div " +
    "dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main nav ol p pre section summary table " +
    "caption colgroup col thead tbody tfoot tr td th ul menu option optgroup").split(" "),
);
// Content written as it is (whitespace kept).
const KEEP = new Set(["pre", "textarea", "script", "style"]);

const isBlock = (node) => Boolean(node?.tagName && BLOCK.has(node.tagName));
const isText = (node) => node?.nodeName === "#text";

/** The neighbour that decides about whitespace: the next element or text with content, skipping comments and blank text. */
function neighbour(nodes, i, step) {
  for (let j = i + step; j >= 0 && j < nodes.length; j += step) {
    const node = nodes[j];
    if (node.nodeName === "#comment" || (isText(node) && !node.value.trim())) continue;
    return node;
  }
  return null;
}

/** Whitespace as a browser shows it (see BLOCK): runs become one space, none next to blocks or at a block's edges. */
function tidyWhitespace(node, keep = false, svg = false) {
  const nodes = node.childNodes ?? [];
  // Inside SVG only <text> shows whitespace: between shapes it counts like next to a block.
  const blockParent = !node.tagName || isBlock(node) || (svg && node.tagName !== "text" && node.tagName !== "tspan") || node.nodeName === "#document" || node.nodeName === "#document-fragment";
  for (let i = 0; i < nodes.length; i++) {
    const child = nodes[i];
    if (isText(child)) {
      if (keep) continue;
      const before = neighbour(nodes, i, -1);
      const after = neighbour(nodes, i, 1);
      const shape = svg && node.tagName !== "text" && node.tagName !== "tspan";
      const edgeBefore = shape || (before ? isBlock(before) : blockParent);
      const edgeAfter = shape || (after ? isBlock(after) : blockParent);
      let text = child.value.replace(/\s+/g, " ");
      if (!child.value.trim()) text = edgeBefore || edgeAfter ? "" : " ";
      else {
        if (edgeBefore) text = text.replace(/^ /, "");
        if (edgeAfter) text = text.replace(/ $/, "");
      }
      child.value = text;
    } else {
      tidyWhitespace(child, keep || KEEP.has(child.tagName), svg || child.tagName === "svg");
      if (child.content) tidyWhitespace(child.content, keep, svg);
    }
  }
  node.childNodes = nodes.filter((child) => !isText(child) || child.value !== "");
}

/** The same markup, however it was written (see top). */
function canonical(text, ext) {
  const tree = ext === ".html" && /^\s*<!doctype/i.test(text) ? parse(text) : parseFragment(text);
  sortAttributes(tree);
  tidyWhitespace(tree);
  return serialize(tree);
}

/** One line per tag for readable differences; loose: whitespace between tags is dropped as well (also between
 *  inline elements), to tell apart files that differ only there. */
function html(text, loose) {
  return (loose ? text.replace(/>\s+</g, "><") : text).replace(/></g, ">\n<").trim() + "\n";
}

/** The normalised text of a file, or null for a binary file. { loose: true }: see html(). */
export function normalize(file, buffer, { loose = false } = {}) {
  const ext = file.endsWith(".htaccess") ? ".htaccess" : extname(file);
  if (!TEXT.has(ext)) return null;
  let text = buffer.toString("utf8").replace(ASSET_VERSION, "$1*");
  // Service worker: version hash over all files changes with any change.
  if (file === "sw.js" || file.endsWith("/sw.js")) text = text.replace(/const VERSION = "[^"]*"/, 'const VERSION = "*"');
  if (ext === ".html" || ext === ".svg") text = html(canonical(text, ext), loose);
  return text;
}
