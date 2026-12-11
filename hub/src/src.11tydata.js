// Data of every page of the hub: everything from its route (_data/routes.js), so the front matter of
// a page only says which routes it paginates over (alias route), its layout and what is special.
export default {
  permalink: (data) => data.route.path,
  eleventyComputed: {
    lang: (data) => data.route.lang,
    textKey: (data) => data.route.key,
    subpath: (data) => data.route.subpath,
    pageTitle: (data) => data.route.title,
    pageDescription: (data) => data.route.description,
  },
};
