// Everything of a site besides its pages (packages/core/lib/output.js): in the build copied and written
// into the site's folder after Astro has written the pages, in dev served straight from the sources.
import { cpSync, createReadStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { copiedFiles, finishBuild, writtenFiles } from "../packages/core/lib/output.js";

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };

/** After the build: files of every site into its folder, its 404 page as 404.html, then sitemap, manifest and
 *  service worker (finishBuild has to run last: the service worker lists every file of the site). */
export function finishSites(outDir, sites) {
  for (const s of sites) {
    const out = join(outDir, s.folder);
    for (const [source, target] of copiedFiles(s.site, s.dirs)) {
      mkdirSync(dirname(join(out, target)), { recursive: true });
      cpSync(source, join(out, target), { recursive: true });
    }
    // A game below another site (hostelgames.com/<path>/) gets <path>/404/index.html from Astro.
    const page404 = join(out, "404/index.html");
    if (s.kind === "game" && existsSync(page404)) {
      renameSync(page404, join(out, "404.html"));
      rmSync(join(out, "404"), { recursive: true });
    }
  }
  for (const s of sites) {
    finishBuild(join(outDir, s.folder), s.site, s.languages ?? s.sitemap?.languages, { dirs: s.dirs, sitemap: s.sitemap, sw: s.serviceWorker, cacheName: s.cacheName });
  }
}

/** Dev server: the files of each site (core assets, fonts, the site's assets/, core.css …) from their sources,
 *  so a change shows on the next reload. base: the build's base ("/hostelgames/"). */
export function devAssets(getTarget) {
  return async (req, res, next) => {
    try {
      const { base, sites } = await getTarget();
      // Vite strips the base from req.url before this runs; originalUrl keeps the full address.
      const path = decodeURIComponent(new URL(req.originalUrl ?? req.url, "http://localhost").pathname);
      if (!path.startsWith(base)) return next();
      const rest = path.slice(base.length);
      const s = sites.filter((x) => rest.startsWith(x.folder)).sort((a, b) => b.folder.length - a.folder.length)[0];
      if (!s) return next();
      const inner = rest.slice(s.folder.length);
      const type = TYPES[extname(inner)] ?? "application/octet-stream";
      const written = writtenFiles(s.site, s.languages ?? s.sitemap?.languages, { dirs: s.dirs, sitemap: s.sitemap })[inner];
      if (written !== undefined) return res.writeHead(200, { "Content-Type": type }).end(written);
      for (const [source, target] of copiedFiles(s.site, s.dirs)) {
        const file = inner === target ? source : inner.startsWith(`${target}/`) ? join(source, inner.slice(target.length + 1)) : null;
        if (file && existsSync(file) && statSync(file).isFile()) {
          res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
          return createReadStream(file).pipe(res);
        }
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
