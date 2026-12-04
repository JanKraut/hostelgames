// Data of filter.njk: one page per tag page and language (entries in _data/filters.js).
// The layout (layouts/hubpage.njk) needs lang, textKey and subpath like every hub page.
export default {
  eleventyComputed: {
    lang: (data) => data.entry.lang,
    textKey: (data) => data.entry.key,
    subpath: (data) => `${data.entry.lang.t[data.entry.key].slug}/`,
    pageTitle: (data) => data.entry.lang.t[data.entry.key].seoT,
    pageDescription: (data) => data.entry.lang.t[data.entry.key].seoD,
  },
};
