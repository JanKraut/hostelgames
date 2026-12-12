// Astro config of the whole repo (astro.config.mjs uses it): one Astro project for the hub and every game.
// Which sites a build or dev server makes comes from the environment (astro/target.js); scripts/run.js and
// scripts/build-all.js set it (npm run build, npm start -- <name>).
//
// Pages are written as folders (de/strategy/index.html) with a trailing slash in every address. CSS and
// JavaScript are the files in packages/core/assets/ and each site's assets/, copied as they are (not bundled
// by Astro), so every site works on its own domain and offline (service worker).
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { devAssets, finishSites } from "./assets.js";
import { ROOT, target } from "./target.js";

// Plain JavaScript of the repo that reads files next to itself (import.meta.url): in the build it is imported
// by Node from where it lies instead of being bundled into Astro's temporary files.
const EXTERNAL = /\/(packages\/core\/(lib|data)\/[^/]+|hub\/lib\/[^/]+|astro\/(target|assets)|games\/[^/]+\/figures)\.js$/;

const external = {
  name: "hostelgames:external",
  apply: "build",
  enforce: "pre",
  async resolveId(source, importer, options) {
    if (!importer || source.startsWith("\0") || source.startsWith("astro:")) return null;
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
    if (resolved && !resolved.external && resolved.id.startsWith(ROOT) && EXTERNAL.test(resolved.id)) return { id: resolved.id, external: "absolute" };
    return null;
  },
};

// The .astro parts of the sites in this build, for astro/page.astro (virtual module): only these are compiled,
// so a broken draft never stops the build of a live game (hostelgames.com, a game's own domain).
//   ART      games/<slug>/art/<slot>.astro     SPECIAL  games/<slug>/figures/<page>.astro
//   TOOLS    games/<slug>/pages/<page>.astro   HUB      hub/pages/<type>.astro
const PARTS = "virtual:hostelgames/parts";

export function partsModule(sites) {
  const files = { ART: [], SPECIAL: [], TOOLS: [], HUB: [] };
  const add = (key, folder) => {
    const dir = join(ROOT, folder);
    if (existsSync(dir)) for (const file of readdirSync(dir).filter((f) => f.endsWith(".astro")).sort()) files[key].push(`/${folder}/${file}`);
  };
  for (const s of sites) {
    if (s.kind === "hub") add("HUB", "hub/pages");
    else for (const [key, folder] of [["ART", "art"], ["SPECIAL", "figures"], ["TOOLS", "pages"]]) add(key, `games/${s.name}/${folder}`);
  }
  const all = Object.values(files).flat();
  return [
    ...all.map((file, i) => `import * as m${i} from ${JSON.stringify(join(ROOT, file))};`),
    ...Object.entries(files).map(([key, list]) => `export const ${key} = { ${list.map((file) => `${JSON.stringify(file)}: m${all.indexOf(file)}`).join(", ")} };`),
  ].join("\n");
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
