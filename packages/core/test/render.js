// Renders single Astro components of the core in a unit test, without a site and without a browser
// (Astro's container API on a small Vite server; .astro files need Vite to compile).
//
//   import { render, close } from "./render.js";
//   const html = await render("Steps", { items: [{ h: "One", p: "…" }] });
//   after(close);
//
// Whitespace in the result is collapsed and removed between tags, so tests match the markup, not its layout;
// with { spaces: true } it is only collapsed (for a space between two inline elements that shows on the page).
// The container API is still experimental in Astro (experimental_AstroContainer): this file is the only place that uses
// it, so an Astro update that changes it (Dependabot PR, README „Updates“) only needs a change here.
import { fileURLToPath } from "node:url";
import { experimental_AstroContainer } from "astro/container";
import { getViteConfig } from "astro/config";
import { createServer } from "vite";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

const ready = (async () => {
  const config = await getViteConfig({ root: ROOT, server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "silent" }, { root: ROOT, configFile: false, logLevel: "silent" })({ mode: "test", command: "serve" });
  const server = await createServer(config);
  const container = await experimental_AstroContainer.create();
  return { server, container };
})();

/** HTML of a core component (packages/core/components/<name>.astro) with props, Astro.locals and slots. */
export async function render(name, props = {}, { locals = {}, slots, spaces = false } = {}) {
  const { server, container } = await ready;
  const { default: component } = await server.ssrLoadModule(`/packages/core/components/${name}.astro`);
  const html = await container.renderToString(component, { props, locals, slots });
  const collapsed = html.replace(/\s+/g, " ").trim();
  return spaces ? collapsed : collapsed.replace(/>\s+</g, "><");
}

/** Stops the Vite server (call once at the end of a test file). */
export async function close() {
  const { server } = await ready;
  await server.close();
}
