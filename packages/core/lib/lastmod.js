// <lastmod> of the sitemap (lib/sitemap.js): the day of the last commit that changed the text of a page.
// Only real changes count, never the build: the date comes from git, not from the time of the build,
// so it stays the same until a source file of the page changes.
//
//   game page       games/<slug>/game.json and the texts of its language (i18n/<code>/; es-419 and pt-br
//                   contain only what differs from es / pt, so the base language counts too)
//   hub page        hub/i18n/<code>/<key>.json (start page: common.json)
//   Guide article   hub/guide/<id>/<code>.md (a language without its own file: en.md)
//
// Without the history of the repository (a shallow clone, no git) there is no date: the sitemap is then
// written without <lastmod> rather than with a wrong one. CI checks out the whole history for that.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

/** Base language of a language that holds only differences (lib/languages.js: es-419 → es, pt-br → pt). */
const BASE = { "es-419": "es", "pt-br": "pt" };

/**
 * { file (relative to the root, with /): "YYYY-MM-DD" } of the last commit that changed each file, or null
 * without a full history. One pass over `git log`, newest first: the first date of a file is its last change.
 */
export function readGitDates(root = ROOT) {
  try {
    const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
    if (git("rev-parse", "--is-shallow-repository").trim() !== "false") return null;
    const dates = {};
    let date = null;
    for (const line of git("log", "--format=@%cs", "--name-only", "--no-renames", "--", "games", "hub").split("\n")) {
      if (line.startsWith("@")) date = line.slice(1);
      else if (line && date && !(line in dates)) dates[line] = date;
    }
    return dates;
  } catch {
    return null;
  }
}

let cached;
/** The dates of this repository, read once per build. */
export const gitDates = () => (cached === undefined ? (cached = readGitDates()) : cached);

/** Newest date of the files at `sources` (files, or folders ending in /), or null. */
export function latestChange(dates, sources) {
  if (!dates) return null;
  let latest = null;
  for (const [file, date] of Object.entries(dates)) {
    if (sources.some((source) => (source.endsWith("/") ? file.startsWith(source) : file === source)) && (!latest || date > latest)) latest = date;
  }
  return latest;
}

/** Source files of the pages of a game in one language (see top). `folder`: games/<folder>/. */
export function gameSources(folder, code) {
  const dir = `games/${folder}/`;
  return [`${dir}game.json`, `${dir}i18n/${code}/`, ...(BASE[code] ? [`${dir}i18n/${BASE[code]}/`] : [])];
}
