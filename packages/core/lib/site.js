// Where a site is published, chosen at build time:
//
//   SITE_ORIGIN       e.g. https://shitheadgame.de or https://hostelgames.com
//   SITE_PATH_PREFIX  e.g. / (own domain), /shitheadgame/ (main domain), /hostelgames/shitheadgame/ (GitHub Pages)
//
// Defaults are the GitHub Pages preview of this repo: https://jankraut.github.io/hostelgames/<path>/.
// Only the game's own domain and the main domain are indexed by search engines;
// every github.io build gets noindex and no sitemap.
import { readFileSync } from "node:fs";
import { readGame, ROOT } from "./games.js";
import { prefixUrl } from "./urls.js";

export const PAGES_ORIGIN = "https://jankraut.github.io";
export const PAGES_PREFIX = "/hostelgames/";

/** Whether a build for this origin is for visitors and search engines (sitemap, no noindex): every origin but
 *  the GitHub Pages preview (github.io). The one place for this rule. */
export function isIndexable(origin) {
  return !origin.includes("github.io");
}

/** The games in a build of all sites (npm run build, astro/target.js): the preview has every game, drafts
 *  included; a build for visitors (hostelgames.com) only live games without a domain of their own (those are
 *  built on their own). */
export function gamesInBuild(games, origin) {
  return isIndexable(origin) ? games.filter((game) => game.status === "live" && !game.domain) : games;
}

// The hub (hostelgames.com): domain and languages from hub/hub.json.
export const HUB = JSON.parse(readFileSync(new URL("hub/hub.json", ROOT), "utf8"));

/**
 * @param {URL|string|null} gameFile  the game's game.json, or null for the hub
 * @param {object} [where]            origin and pathPrefix of this site; default from SITE_ORIGIN /
 *                                    SITE_PATH_PREFIX (a build with several sites passes them per site)
 */
export function createSite(gameFile, where = {}) {
  const game = gameFile ? readGame(gameFile) : null;
  const origin = (where.origin ?? process.env.SITE_ORIGIN ?? PAGES_ORIGIN).replace(/\/$/, "");
  let pathPrefix = where.pathPrefix ?? process.env.SITE_PATH_PREFIX ?? (game ? `${PAGES_PREFIX}${game.path}/` : PAGES_PREFIX);
  if (!pathPrefix.startsWith("/")) pathPrefix = `/${pathPrefix}`;
  if (!pathPrefix.endsWith("/")) pathPrefix += "/";
  const indexable = isIndexable(origin);
  // Start page of the hub, linked from the logo and footer of every game: hostelgames.com,
  // or its GitHub Pages preview when the game itself is a preview.
  const hubBase = indexable ? `${HUB.domain.replace(/\/$/, "")}/` : `${PAGES_ORIGIN}${PAGES_PREFIX}`;
  return {
    origin,
    pathPrefix,
    game,
    indexable,
    /** An address of this site as written into a page (href, src …): /de/ → /hostelgames/kniffel/de/ in the
     *  preview; full and relative addresses stay (lib/urls.js). undefined stays undefined (no attribute). */
    withPrefix: (address) => (typeof address === "string" ? prefixUrl(address, pathPrefix) : address),
    /** Hub start page in this language if the hub has it, otherwise in English. */
    hubUrl: (code) => (code && code !== "en" && HUB.languages.includes(code) ? `${hubBase}${code}/` : hubBase),
    // Built for its own domain: a game for its domain, the hub for hostelgames.com
    // (then e.g. .htaccess with its redirects is added).
    ownDomain: (game ? Boolean(game.domain) && origin === game.domain.replace(/\/$/, "") : origin === HUB.domain.replace(/\/$/, "")) && pathPrefix === "/",
  };
}
