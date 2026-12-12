import hostelgames from "@hostelgames/core/eleventy";
import { visibleGames } from "@hostelgames/core/games";
import site from "./src/_data/site.js";
import { hubData } from "./lib/data.js";

const { languages, hubpages: hubPages, views, guide } = hubData(site);

export default function (eleventyConfig) {
  // No service worker on the hub: each game has its own one below /<game>/.
  // src/assets/ and favicon.ico are copied by the core (lib/output.js).
  // sitemap.xml / robots.txt (only on hostelgames.com): start page and the hub's own pages in every
  // hub language, plus all pages of live games below hostelgames.com/<path>/ (no domain of their own).
  eleventyConfig.addPlugin(hostelgames, {
    site,
    serviceWorker: false,
    // The hub's languages are its own global data (src/_data/languages.js, from lib/data.js), so only passed for the sitemap.
    sitemap: {
      languages,
      games: visibleGames(site).filter((game) => !game.domain),
      paths: [...hubPages.list.map((page) => hubPages.subpaths(page.key)), ...guide.routes.filter((r) => r.lang.code === "en").map((r) => r.subpaths)],
    },
  });
  // What each template shows (hub/lib/view.js): a global, so imported macros (gametiles.njk …) see it too.
  eleventyConfig.addNunjucksGlobal("views", views);
  // Texts live next to src/ (i18n/<code>/<page>.json): rebuild when they change.
  eleventyConfig.addWatchTarget("i18n/");
}

export const config = {
  dir: { input: "src", output: "_site" },
  pathPrefix: site.pathPrefix,
};
