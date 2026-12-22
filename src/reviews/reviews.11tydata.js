// Per-review page metadata, computed from the paginated `review` item.
// Plain functions (not string templates) so values aren't HTML-escaped twice.
module.exports = {
  eleventyComputed: {
    title: (data) => data.review ? `${data.review.title} | ${data.site.name}` : data.title,
    ogTitle: (data) => data.review ? data.review.title : data.ogTitle,
    description: (data) => data.review ? data.review.summary : data.description,
    ogImage: (data) => data.review ? data.review.thumbnail : data.ogImage
  }
};
