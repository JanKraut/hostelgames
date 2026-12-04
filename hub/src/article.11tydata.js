// Data of article.njk: one page per Guide article and language (guide.entries in _data/guide.js).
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
