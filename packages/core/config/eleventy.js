// Eleventy config of every game. Games have no config of their own: npm run build / npm start
// (scripts/run.js, scripts/build-all.js) run Eleventy in games/<slug>/ with
// --config=packages/core/config/eleventy.js, so paths here are relative to the game folder.
//
// site, languages and sitemap.xml / robots.txt come from the core plugin, the game only has
// its pages, includes, texts (i18n/) and assets (src/assets/, copied as they are).
import hostelgames from "../eleventy.js";
import { figures, languages, site } from "../lib/game.js";

export function gameConfig(eleventyConfig) {
  // Shared core: design, fonts, light / dark, language menu, share box, tracking, offline.
  // Also copies src/assets/ as it is (lib/output.js).
  eleventyConfig.addPlugin(hostelgames, { site, languages, figures });
  // Texts live next to src/ (i18n/<code>/), not in Eleventy's _data: rebuild when they change.
  eleventyConfig.addWatchTarget("i18n/");
}

export default gameConfig;

export const config = {
  dir: { input: "src", output: "_site" },
  pathPrefix: site.pathPrefix,
};
