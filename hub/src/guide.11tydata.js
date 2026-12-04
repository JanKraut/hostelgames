// Data of guide.njk (Guide overview): only built when this site shows at least one article
// (on hostelgames.com: at least one with status "live", see _data/guide.js).
export default {
  eleventyComputed: {
    permalink: (data) => (data.guide.list.length ? `${data.lang.path}${data.lang.t.guide.slug}/` : false),
  },
};
