// Root-relative addresses in the built HTML (/de/, /assets/core/core.css …) get the path prefix of
// their site, e.g. /hostelgames/kniffel/de/ in the GitHub Pages preview. Templates and texts always
// write addresses as if the site were at the root of its domain; this runs once per page after it is
// rendered (astro/middleware.js), in dev and in the build.
//
// Only attributes that hold an address are changed (the list of posthtml-urls, as used by the
// former base plugin), never the content of <script>, <style>, <textarea> or comments. Full addresses
// (https://…, mailto:…) and protocol-relative ones (//…) stay as they are; other relative ones are
// only tidied (./a/../b → b), query and fragment never. Nothing changes for a site at the root (prefix "/").
import { posix } from "node:path";

/** Attributes with an address, per element. meta: only content of <meta http-equiv="refresh">. */
const URL_ATTRIBUTES = {
  a: ["href", "ping"],
  area: ["href", "ping"],
  audio: ["src"],
  base: ["href"],
  blockquote: ["cite"],
  button: ["formaction"],
  del: ["cite"],
  embed: ["src"],
  form: ["action"],
  iframe: ["src"],
  img: ["src", "srcset"],
  input: ["formaction", "src"],
  ins: ["cite"],
  link: ["href"],
  meta: ["content"],
  object: ["data"],
  q: ["cite"],
  script: ["src"],
  source: ["src", "srcset"],
  track: ["src"],
  video: ["poster", "src"],
};

/** Elements whose content is text, not HTML: skipped up to their end tag. */
const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);

const isFullUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

const normalizePath = (...parts) => posix.join(...parts).replace(/\/+$/, "/");

/** One address with the path prefix (see top). Only its path is tidied: query and fragment stay as written (they
 *  may hold "//", e.g. ?u=https://…), and an empty address (this page) stays empty. */
export function prefixUrl(raw, prefix) {
  const url = raw.trim();
  if (url === "" || isFullUrl(url) || (url.startsWith("//") && url !== "//")) return url;
  const cut = url.search(/[?#]/);
  const path = cut < 0 ? url : url.slice(0, cut);
  const rest = cut < 0 ? "" : url.slice(cut);
  if (path === "") return url;
  const root = normalizePath("/", prefix);
  const norm = normalizePath(path);
  if (norm === "/" || norm === root) return (root.endsWith("/") ? root : `${root}/`) + rest;
  if (norm.startsWith("/")) return normalizePath("/", prefix, path) + rest;
  return norm + rest;
}

/** The value of one attribute with the path prefix (lists for ping, srcset and meta refresh). */
function prefixValue(tag, name, value, prefix, attrs) {
  if (name === "ping") return value.split(",").map((url) => prefixUrl(url, prefix)).join(", ");
  if (name === "srcset") {
    return value
      .split(",")
      .map((candidate) => {
        const [url, ...descriptors] = candidate.trim().split(/\s+/);
        return [prefixUrl(url, prefix), ...descriptors].join(" ");
      })
      .join(", ");
  }
  if (tag === "meta") {
    if ((attrs["http-equiv"] ?? "").toLowerCase() !== "refresh") return value;
    const match = value.match(/^\s*(\d+)\s*(?:[;,]\s*(?:url\s*=\s*)?(.*))?$/i);
    return match ? `${match[1]}; url=${prefixUrl((match[2] ?? "").replace(/^['"]|['"]$/g, ""), prefix)}` : value;
  }
  return prefixUrl(value, prefix);
}

const ATTRIBUTE = /([^\s"'>/=]+)(?:(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** A start tag (without < and >) with prefixed addresses; unchanged attributes stay as written. */
function prefixTag(tag, body, prefix) {
  const names = URL_ATTRIBUTES[tag];
  if (!names) return body;
  const found = [];
  const attrs = {};
  const rest = body.slice(tag.length);
  for (const match of rest.matchAll(ATTRIBUTE)) {
    const name = match[1].toLowerCase();
    const value = match[3] ?? match[4] ?? match[5];
    attrs[name] = value ?? "";
    found.push({ match, name, value });
  }
  let out = "";
  let last = 0;
  for (const { match, name, value } of found) {
    if (value === undefined || !names.includes(name)) continue;
    const quote = match[3] !== undefined ? '"' : match[4] !== undefined ? "'" : "";
    const next = prefixValue(tag, name, value, prefix, attrs);
    if (next === value) continue;
    const start = match.index;
    out += rest.slice(last, start) + `${match[1]}${match[2]}${quote}${next}${quote}`;
    last = start + match[0].length;
  }
  // The tag name as written (tag is lower case).
  return body.slice(0, tag.length) + out + rest.slice(last);
}

/** The whole page with the path prefix in every address attribute (see top). */
export function prefixUrls(html, prefix) {
  if (!prefix || prefix === "/") return html;
  let out = "";
  let i = 0;
  while (i < html.length) {
    const open = html.indexOf("<", i);
    if (open < 0) break;
    out += html.slice(i, open);
    if (html.startsWith("<!--", open)) {
      const end = html.indexOf("-->", open + 4);
      const stop = end < 0 ? html.length : end + 3;
      out += html.slice(open, stop);
      i = stop;
      continue;
    }
    const name = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(open, open + 40));
    if (!name) {
      out += "<";
      i = open + 1;
      continue;
    }
    // End of the start tag: the next ">" outside quotes.
    let j = open + 1;
    let quote = null;
    for (; j < html.length; j++) {
      const c = html[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === ">") break;
    }
    const tag = name[1].toLowerCase();
    out += `<${prefixTag(tag, html.slice(open + 1, j), prefix)}>`;
    i = j + 1;
    if (RAW_TEXT.has(tag)) {
      // End tag in any case, searched in the page itself (lower-casing the page could shift positions: "İ").
      const end = new RegExp(`</${tag}`, "ig");
      end.lastIndex = i;
      const close = end.exec(html)?.index ?? -1;
      const stop = close < 0 ? html.length : close;
      out += html.slice(i, stop);
      i = stop;
    }
  }
  return out + html.slice(i);
}
