// Generates /manifest.webmanifest for every game from its game.json, its English texts and existing icon files.
// A game can still override it with its own src/manifest.webmanifest (e.g. Shithead).
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Builds the web app manifest object for a game.
 * @param {object} game      parsed game.json
 * @param {string} assetsDir path to the game's src/assets directory
 * @param {object} [texts]   the game's English texts (description: "tagline" of common.json)
 */
export function buildManifest(game, assetsDir, texts = {}) {
  const icons = [{ src: "assets/favicon.svg", type: "image/svg+xml", sizes: "any", purpose: "any" }];
  if (existsSync(join(assetsDir, "icon-192.png"))) {
    icons.push({ src: "assets/icon-192.png", type: "image/png", sizes: "192x192", purpose: "any" });
  }
  if (existsSync(join(assetsDir, "icon-512.png"))) {
    icons.push({ src: "assets/icon-512.png", type: "image/png", sizes: "512x512", purpose: "any" });
  }
  if (existsSync(join(assetsDir, "icon-maskable-512.png"))) {
    icons.push({ src: "assets/icon-maskable-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" });
  }
  return {
    name: game.name,
    short_name: game.name,
    description: texts.tagline,
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#fdf9ec",
    theme_color: "#f4cf71",
    icons,
  };
}
