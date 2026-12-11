// Data of every page of the hub: everything from its route (hubpages.byType.<type>, routes.start), so the
// front matter of a template only says which routes it paginates over (alias route), its layout and what is special.
export default {
  permalink: (data) => data.route.path,
  eleventyComputed: {
    lang: (data) => data.route.lang,
    textKey: (data) => data.route.key,
    subpath: (data) => data.route.subpath,
    pageTitle: (data) => data.route.title,
    pageDescription: (data) => data.route.description,
    // Script of the page: from the register (hub/lib/pages.js, e.g. a tool on a text page), else the front matter
    script: (data) => data.route.page?.script ?? data.script,
  },
};
