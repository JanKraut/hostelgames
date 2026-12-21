// The Guide of hostelgames.com: articles that bring visitors to the site (best-of lists, comparisons,
// advice), one folder per article with one Markdown file per language:
//
//   hub/guide/<id>/en.md     English (required, the reference)
//   hub/guide/<id>/de.md     German; a language without a file shows the English text at its own address
//
// Each file starts with its data (front matter, YAML), then the text in Markdown:
//
//   ---
//   slug: best-hostel-games          address below the Guide: /guide/best-hostel-games/ (per language)
//   title: The best hostel games     heading of the article and of its card on the overview
//   description: …                   one or two sentences: card on the overview, meta description
//   seoT: …                          optional page title (default: "<title> | Hostelgames")
//   date: 2026-12-11                 date of the article (newest first on the overview)
//   updated: 2026-12-20              optional: date of the last real change of the text (dateModified)
//   games: [shithead, kingscup]      optional: games (slugs) shown as tiles at the end
//   draft: true                      optional: only in the preview (GitHub Pages), never on hostelgames.com
//   ---
//   Text with ## headings (no # – the title is the only main heading), lists, links …
//
// Data in en.md (date, games, draft) counts for every language. Template: docs/vorlage-guide-artikel.md.
// Plain functions, independent of the static site generator (Markdown with markdown-it, front matter with js-yaml).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { JSON_SCHEMA, load as loadYaml } from "js-yaml";
import MarkdownIt from "markdown-it";

export const GUIDE_DIR = new URL("../guide/", import.meta.url);

/** Markdown as HTML; links and pictures of the site (written from "/", e.g. /shitheadgame/de/) get the site's path
 *  prefix (withPrefix of lib/site.js) – nothing rewrites the finished page. */
export function markdownFor(withPrefix) {
  const markdown = new MarkdownIt({ html: true, typographer: false });
  const rules = markdown.renderer.rules;
  for (const [rule, attribute] of [["link_open", "href"], ["image", "src"]]) {
    const render = rules[rule] ?? ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
    rules[rule] = (tokens, idx, options, env, self) => {
      const address = tokens[idx].attrGet(attribute);
      if (address) tokens[idx].attrSet(attribute, withPrefix(address));
      return render(tokens, idx, options, env, self);
    };
  }
  return markdown;
}

/** Data and text of one file: { meta, body } (front matter between --- lines, then Markdown). */
export function readArticleFile(text, where = "") {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${where}: starts without front matter (--- … ---)`);
  const meta = loadYaml(match[1], { schema: JSON_SCHEMA }) ?? {};
  return { meta, body: match[2] };
}

/** Problems of one language version (en: also date and games). */
function articleProblems(id, code, meta, body, gameSlugs) {
  const problems = [];
  const at = `guide/${id}/${code}.md`;
  if (!/^[a-z0-9-]+$/.test(meta.slug ?? "")) problems.push(`${at}: slug must be lower case letters, digits and "-"`);
  for (const field of ["title", "description"]) if (!meta[field]) problems.push(`${at}: ${field} is missing`);
  if (/^#\s/m.test(body)) problems.push(`${at}: use ## for headings – the title is the only main heading`);
  // Raw HTML is passed on as written: an address of the site there would miss the path prefix.
  if (/\s(href|src)\s*=\s*["']?\//i.test(body)) problems.push(`${at}: link to pages of the site with Markdown ([text](/path/)), not with HTML`);
  if (code === "en") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? "")) problems.push(`${at}: date must be YYYY-MM-DD`);
    if (meta.updated !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(meta.updated)) problems.push(`${at}: updated must be YYYY-MM-DD`);
    else if (meta.updated && meta.updated < (meta.date ?? "")) problems.push(`${at}: updated must not be before date`);
    for (const slug of meta.games ?? []) if (!gameSlugs.includes(slug)) problems.push(`${at}: there is no game "${slug}"`);
  }
  return problems;
}

/**
 * All articles of the Guide for the hub's languages, newest first:
 *   [{ id, date, updated, games: [slug …], draft, langs: { <code>: { slug, title, description, seoT, html, own } } }]
 * updated = date of the last real change of the text (updated in en.md), else the date of the article.
 * own = the language has its own file (false: the English text). Drafts only where shown is false
 * for them (site.indexable: hostelgames.com). withPrefix: lib/site.js, for links and pictures in the text.
 * Throws on problems (missing fields, # headings, unknown games, HTML links to the site).
 */
export function guideArticles(languages, { dir = GUIDE_DIR, indexable = false, gameSlugs = [], withPrefix = (address) => address } = {}) {
  if (!existsSync(dir)) return [];
  const markdown = markdownFor(withPrefix);
  const problems = [];
  const articles = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const id = entry.name;
    const fileOf = (code) => new URL(`${id}/${code}.md`, dir);
    if (!existsSync(fileOf("en"))) {
      problems.push(`guide/${id}: en.md is missing (English is the reference)`);
      continue;
    }
    const read = (code) => readArticleFile(readFileSync(fileOf(code), "utf8"), `guide/${id}/${code}.md`);
    const en = read("en");
    const langs = {};
    for (const lang of languages) {
      const own = existsSync(fileOf(lang.code));
      const { meta, body } = own ? read(lang.code) : en;
      problems.push(...articleProblems(id, own ? lang.code : "en", meta, body, gameSlugs));
      langs[lang.code] = {
        slug: meta.slug,
        title: meta.title,
        description: meta.description,
        seoT: meta.seoT || `${meta.title} | Hostelgames`,
        html: markdown.render(body),
        own,
      };
    }
    const article = { id, date: en.meta.date, updated: en.meta.updated || en.meta.date, games: en.meta.games ?? [], draft: en.meta.draft === true, langs };
    if (!(article.draft && indexable)) articles.push(article);
  }
  if (problems.length) throw new Error(`Guide:\n  ${problems.join("\n  ")}`);
  return articles.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

/**
 * Pages of the articles: one route per article and language below the Guide's folder
 * (guideSubpaths: { en: "guide/", de: "guide/" } from guide.slug), e.g. /de/guide/die-besten-hostelspiele/.
 * Each route carries the folder of its article in every language (subpaths: language menu, hreflang).
 */
export function guideRoutes(languages, articles, guideSubpaths) {
  return articles.flatMap((article) => {
    const subpaths = Object.fromEntries(languages.map((l) => [l.code, `${guideSubpaths[l.code]}${article.langs[l.code].slug}/`]));
    return languages.map((lang) => ({
      key: "guideArticle",
      lang,
      subpath: subpaths[lang.code],
      subpaths,
      path: lang.path + subpaths[lang.code],
      title: article.langs[lang.code].seoT,
      description: article.langs[lang.code].description,
      article,
    }));
  });
}
