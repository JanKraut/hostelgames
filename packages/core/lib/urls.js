// Addresses with the path prefix of their site, e.g. /de/ → /hostelgames/kniffel/de/ in the GitHub Pages preview.
// Components and lib/ work with addresses as if the site were at the root of its domain (/de/, /assets/…);
// where a component writes one into an attribute (href, src, action …), it goes through withPrefix() of its
// site (lib/site.js), once – nothing rewrites the finished HTML.
//
// Full addresses (https://…, mailto:…) and protocol-relative ones (//…) stay as they are; other relative ones
// are only tidied (./a/../b → b), query and fragment never. Nothing changes for a site at the root (prefix "/").
import { posix } from "node:path";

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
