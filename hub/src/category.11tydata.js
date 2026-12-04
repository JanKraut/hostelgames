// Data of category.njk: one page per category and language (categoryEntries in _data/filters.js).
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
