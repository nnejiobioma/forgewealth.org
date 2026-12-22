/**
 * Eleventy configuration for Smart Tech Reviews (forgewealth.org)
 *
 * - Templates live in src/, the built site goes to _site/ (what deploy.js uploads).
 * - Review content stays in content/reviews/*.json so Decap CMS (/admin) keeps working;
 *   src/_data/reviews.js loads it and src/reviews/review.njk renders one page per review.
 * - styles.css, app.js, assets/ and admin/ are copied through unchanged.
 */
const markdownIt = require('markdown-it');

module.exports = function (eleventyConfig) {
  // Static files copied as-is
  eleventyConfig.addPassthroughCopy({
    'styles.css': 'styles.css',
    'app.js': 'app.js',
    'assets': 'assets',
    'admin': 'admin'
  });
  eleventyConfig.addWatchTarget('content/');
  eleventyConfig.addWatchTarget('styles.css');
  eleventyConfig.addWatchTarget('app.js');

  // Escape template output by default; mark trusted HTML with | safe
  eleventyConfig.setNunjucksEnvironmentOptions({ autoescape: true, throwOnUndefined: false });

  // Markdown for review bodies. Raw HTML is disabled so CMS content can't inject markup,
  // and external links open in a new tab and are marked as sponsored.
  const md = markdownIt({ html: false, linkify: false, typographer: false });
  md.validateLink = (url) => /^(https?:|mailto:|\/|#)/i.test(url.trim());
  const defaultLinkOpen = md.renderer.rules.link_open
    || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet('href') || '';
    if (/^https?:/i.test(href)) {
      tokens[idx].attrSet('target', '_blank');
      tokens[idx].attrSet('rel', 'noopener sponsored');
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };
  eleventyConfig.addFilter('markdown', (str) => md.render(str || ''));

  // Make CMS image paths ("assets/x.jpg") root-relative; leave absolute URLs alone
  eleventyConfig.addFilter('assetPath', (p) => {
    if (!p) return '/assets/gear-desk.jpg';
    if (/^(https?:)?\/\//i.test(p) || p.startsWith('/')) return p;
    return '/' + p;
  });

  // Absolute URL for canonical / Open Graph tags
  eleventyConfig.addFilter('absoluteUrl', (p, base) => {
    try { return new URL(p, base).href; } catch (_) { return p; }
  });

  // Compact list used by the client-side search modal
  eleventyConfig.addFilter('searchIndex', (reviews) =>
    (reviews || []).map((r) => ({
      title: r.title,
      product: r.product,
      category: r.categoryShort,
      keywords: [r.categoryLabel, r.badge].filter(Boolean).join(' '),
      score: r.score,
      url: r.url,
      desc: r.summary || ''
    }))
  );

  // Highest-rated review in each category, for the homepage "top picks" row
  eleventyConfig.addFilter('topPicks', (reviews, order = ['hosting', 'laptops', 'audio', 'accessories']) => {
    const picks = [];
    for (const cat of order) {
      const best = (reviews || []).find((r) => r.category === cat);
      if (best) picks.push(best);
    }
    return picks;
  });

  // Categories that have reviews, with counts, for filter buttons
  eleventyConfig.addFilter('reviewCategories', (reviews, order = ['laptops', 'audio', 'accessories', 'hosting']) => {
    const counts = new Map();
    for (const r of reviews || []) {
      const c = counts.get(r.category) || { key: r.category, label: r.categoryShort, count: 0 };
      c.count += 1;
      counts.set(r.category, c);
    }
    const rank = (k) => (order.indexOf(k) === -1 ? order.length : order.indexOf(k));
    return [...counts.values()].sort((a, b) => rank(a.key) - rank(b.key));
  });

  // Other reviews for the sidebar: same category first, then highest rated
  eleventyConfig.addFilter('relatedReviews', (reviews, current, limit = 4) => {
    const others = (reviews || []).filter((r) => r.slug !== current.slug);
    const same = others.filter((r) => r.category === current.category);
    const rest = others.filter((r) => r.category !== current.category);
    return same.concat(rest).slice(0, limit);
  });

  // schema.org Review markup for an editorial (third-party) product review,
  // with pros and cons as the Review's positiveNotes / negativeNotes.
  eleventyConfig.addFilter('reviewSchema', (review, site, pageUrl) => {
    const notes = (items) => ({
      '@type': 'ItemList',
      itemListElement: items.map((name, i) => ({ '@type': 'ListItem', position: i + 1, name }))
    });
    const itemReviewed = { '@type': 'Product', name: review.product };
    if (review.thumbnail) itemReviewed.image = new URL(review.thumbnail.replace(/^(?!\/|https?:)/, '/'), site.url).href;

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Review',
      name: review.title,
      url: new URL(pageUrl, site.url).href,
      description: review.summary,
      itemReviewed,
      author: { '@type': 'Organization', name: site.name, url: site.url },
      publisher: { '@type': 'Organization', name: site.name, url: site.url }
    };
    if (review.pros.length) schema.positiveNotes = notes(review.pros);
    if (review.cons.length) schema.negativeNotes = notes(review.cons);
    if (review.score) {
      schema.reviewRating = { '@type': 'Rating', ratingValue: String(review.score), bestRating: '10', worstRating: '1' };
    }
    return schema;
  });

  // JSON safe to embed inside a <script> tag
  eleventyConfig.addFilter('jsonScript', (value) =>
    JSON.stringify(value)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
  );

  return {
    dir: {
      input: 'src',
      includes: '_includes',
      data: '_data',
      output: '_site'
    },
    templateFormats: ['njk', 'md', '11ty.js'],
    htmlTemplateEngine: 'njk'
  };
};
