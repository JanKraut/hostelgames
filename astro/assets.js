// Everything of a site besides its pages (packages/core/lib/output.js): in the build copied and written
// into the site's folder after Astro has written the pages, in dev served straight from the sources.
import { cpSync, createReadStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { copiedFiles, finishBuild, writtenFiles } from "../packages/core/lib/output.js";
import { writeSearchIndexes } from "./search.js";

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".pdf": "application/pdf" };

/** The 404 page of a site (a game or the hub) comes from Astro as <folder>/404/index.html: moved to
 *  <folder>/404.html, where the server looks for it. */
export function moveNotFound(out) {
  const page = join(out, "404/index.html");
  if (!existsSync(page)) return;
  renameSync(page, join(out, "404.html"));
  rmSync(join(out, "404"), { recursive: true });
}

/** Files of every site into its folder, its 404 page as 404.html, then sitemap, manifest and service worker
 *  (finishBuild has to come after the others: the service worker lists every file that is there by then). */
export function finishSites(outDir, sites) {
  for (const s of sites) {
    const out = join(outDir, s.folder);
    for (const [source, target] of copiedFiles(s.site, s.dirs)) {
      mkdirSync(dirname(join(out, target)), { recursive: true });
      cpSync(source, join(out, target), { recursive: true });
    }
    moveNotFound(out);
  }
  for (const s of sites) {
    finishBuild(join(outDir, s.folder), s.site, s.languages ?? s.sitemap?.languages, { dirs: s.dirs, sitemap: s.sitemap, sw: s.serviceWorker, cacheName: s.cacheName });
  }
}

/** Everything after Astro has written the pages. The search index comes after the service worker, so it is not in its list
 *  of files: otherwise each visitor would download the whole index on the first visit. */
export async function finishOutput(outDir, sites) {
  finishSites(outDir, sites);
  await writeSearchIndexes(outDir, sites);
}

/** The file the dev server sends for an address of the build (decoded path, e.g. "/hostelgames/jule/assets/styles.css"),
 *  or null: { type, text } for files made from data (core.css, manifest …), { type, file } for files copied from
 *  the sources. Never a file outside the copied files and folders ("assets/..%2F..%2Fpackage.json" → null). */
export function devFile({ base, sites }, path, written = new Map()) {
  if (!path.startsWith(base)) return null;
  const rest = path.slice(base.length);
  const s = sites.filter((x) => rest.startsWith(x.folder)).sort((a, b) => b.folder.length - a.folder.length)[0];
  if (!s) return null;
  const inner = rest.slice(s.folder.length);
  const type = TYPES[extname(inner)] ?? "application/octet-stream";
  // Files made from data (core.css, manifest, sitemap …): worked out once per site, kept in `written` until a file
  // changes (devAssets), not for every request of a font or picture.
  if (!written.has(s)) written.set(s, writtenFiles(s.site, s.languages ?? s.sitemap?.languages, { dirs: s.dirs, sitemap: s.sitemap }));
  const text = written.get(s)[inner];
  if (text !== undefined) return { type, text };
  for (const [source, target] of copiedFiles(s.site, s.dirs)) {
    let file = null;
    if (inner === target) file = source;
    else if (inner.startsWith(`${target}/`)) {
      const folder = resolve(source);
      file = resolve(folder, inner.slice(target.length + 1));
      if (!file.startsWith(folder + sep)) return null;
    }
    if (file && existsSync(file) && statSync(file).isFile()) return { type, file };
  }
  return null;
}

/** Dev server: the files of each site (core assets, fonts, the site's assets/, core.css …) from their sources
 *  (devFile). forget() after a file changed: the files made from data are worked out again on the next request. */
export function devAssets(getTarget) {
  const written = new Map();
  const middleware = async (req, res, next) => {
    try {
      // Vite strips the base from req.url before this runs; originalUrl keeps the full address.
      let path;
      try {
        path = decodeURIComponent(new URL(req.originalUrl ?? req.url, "http://localhost").pathname);
      } catch {
        return next();
      }
      const found = devFile(await getTarget(), path, written);
      if (!found) return next();
      if (found.text !== undefined) return res.writeHead(200, { "Content-Type": found.type }).end(found.text);
      res.writeHead(200, { "Content-Type": found.type, "Cache-Control": "no-store" });
      return createReadStream(found.file).pipe(res);
    } catch (error) {
      return next(error);
    }
  };
  middleware.forget = () => written.clear();
  return middleware;
}
