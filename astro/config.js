// Astro config of the whole repo (astro.config.mjs uses it): one Astro project for the hub and every game.
// Which sites a build or dev server makes comes from the environment (astro/target.js); scripts/run.js and
// scripts/build-all.js set it (npm run build, npm start -- <name>).
//
// Pages are written as folders (de/strategy/index.html) with a trailing slash in every address. CSS and
// JavaScript are the files in packages/core/assets/ and each site's assets/, copied as they are (not bundled
// by Astro), so every site works on its own domain and offline (service worker).
import { existsSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { devAssets, finishSites } from "./assets.js";
import { ROOT, target } from "./target.js";

// Plain JavaScript of the repo (lib/, data/, figures.js, astro/*.js …) is imported by Node from where it lies instead of
// being bundled into Astro's temporary files: it reads files next to itself (import.meta.url). Not the components'
// index.js (components/), which re-exports .astro files. Paths compared with "/" (Vite's ids), so it works on Windows.
const ROOT_ID = ROOT.split(sep).join("/");

/** Whether Vite leaves a resolved module to Node in the build (see above). */
export function isExternal(id) {
  if (!id.startsWith(ROOT_ID) || id.includes("?")) return false;
  const path = id.slice(ROOT_ID.length);
  return /\.m?js$/.test(path) && !path.split("/").includes("node_modules") && !/(^|\/)components\//.test(path);
}

const external = {
  name: "hostelgames:external",
  apply: "build",
  enforce: "pre",
  async resolveId(source, importer, options) {
    if (!importer || source.startsWith("\0") || source.startsWith("astro:")) return null;
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
    if (resolved && !resolved.external && isExternal(resolved.id)) return { id: resolved.id, external: "absolute" };
    return null;
  },
};

// The .astro parts of the sites in this build, for astro/page.astro (virtual module): only these are compiled,
// so a broken draft never stops the build of a live game (hostelgames.com, a game's own domain). Found in each
// site's folder (not by slug):
//   GAMES[name].art      art/<slot>.astro       GAMES[name].special  figures/<page>.astro
//   GAMES[name].tools    pages/<page>.astro     HUB[type]            hub/pages/<type>.astro
const PARTS = "virtual:hostelgames/parts";

export function partsModule(sites) {
  const imports = [];
  const group = (dir) => {
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".astro")).sort() : [];
    const entries = files.map((file) => {
      imports.push(`import * as m${imports.length} from ${JSON.stringify(join(dir, file).split(sep).join("/"))};`);
      return `${JSON.stringify(file.slice(0, -".astro".length))}: m${imports.length - 1}`;
    });
    return `{ ${entries.join(", ")} }`;
  };
  const games = sites
    .filter((s) => s.kind === "game")
    .map((s) => `${JSON.stringify(s.name)}: { art: ${group(join(s.dir, "art"))}, special: ${group(join(s.dir, "figures"))}, tools: ${group(join(s.dir, "pages"))} }`);
  const hub = sites.find((s) => s.kind === "hub");
  const hubPages = hub ? group(join(hub.dir, "pages")) : "{}";
  return [...imports, `export const GAMES = { ${games.join(", ")} };`, `export const HUB = ${hubPages};`].join("\n");
}

const parts = (build) => ({
  name: "hostelgames:parts",
  resolveId: (id) => (id === PARTS ? `\0${PARTS}` : null),
  load: (id) => (id === `\0${PARTS}` ? partsModule(build.sites) : null),
});

/** Files whose change needs fresh data in dev (texts, game.json, figures.js, the hub's data). */
const WATCHED = /\/(i18n\/.+\.json|game\.json|figures\.js|hub\.json|hub\/lib\/.+\.js|hub\/guide\/.+\.md|packages\/core\/(lib|data)\/.+\.js)$/;

function hostelgames(build) {
  return {
    name: "hostelgames",
    hooks: {
      "astro:config:setup": ({ injectRoute, addMiddleware }) => {
        injectRoute({ pattern: "/[...path]", entrypoint: join(ROOT, "astro/page.astro"), prerender: true });
        addMiddleware({ entrypoint: join(ROOT, "astro/middleware.js"), order: "pre" });
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(devAssets(() => target()));
        server.watcher.add([join(ROOT, "games"), join(ROOT, "hub"), join(ROOT, "packages/core")]);
        const reload = () => {
          for (const environment of Object.values(server.environments ?? {})) environment.moduleGraph?.invalidateAll();
          server.ws.send({ type: "full-reload" });
        };
        server.watcher.on("change", (file) => WATCHED.test(file) && reload());
        // A new or removed .astro part of a game or the hub: the virtual module lists it.
        server.watcher.on("add", (file) => file.endsWith(".astro") && reload());
        server.watcher.on("unlink", (file) => file.endsWith(".astro") && reload());
      },
      "astro:build:done": () => finishSites(build.outDir, build.sites),
    },
  };
}

export async function astroConfig() {
  const build = await target();
  return {
    root: ROOT,
    srcDir: join(ROOT, "astro/src"),
    publicDir: join(ROOT, "astro/public"),
    outDir: build.outDir,
    base: build.base,
    trailingSlash: "always",
    build: { format: "directory" },
    compressHTML: false,
    devToolbar: { enabled: false },
    server: { port: Number(process.env.PORT ?? 8080) },
    vite: { plugins: [external, parts(build)], logLevel: "warn" },
    integrations: [hostelgames(build)],
  };
}
