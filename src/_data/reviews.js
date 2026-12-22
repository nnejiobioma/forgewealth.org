/**
 * Loads every review written in Decap CMS (content/reviews/*.json).
 * The file name is the slug, so content/reviews/foo.json is published at /reviews/foo/.
 */
const fs = require('fs');
const affiliateLinks = require('./affiliateLinks.js');
const path = require('path');

const REVIEWS_DIR = path.join(__dirname, '..', '..', 'content', 'reviews');

const CATEGORY_LABELS = {
  laptops: 'Laptops & PCs',
  audio: 'Audio & Headphones',
  accessories: 'Accessories & Desk',
  hosting: 'Cloud & Hosting',
  software: 'Software & SaaS',
  deals: 'Deals'
};

const CATEGORY_SHORT = {
  laptops: 'Laptops',
  audio: 'Audio',
  accessories: 'Accessories',
  hosting: 'Web Hosting',
  software: 'Software',
  deals: 'Deals'
};

module.exports = function () {
  return fs.readdirSync(REVIEWS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((file) => {
      const slug = file.replace(/\.json$/, '');
      const data = JSON.parse(fs.readFileSync(path.join(REVIEWS_DIR, file), 'utf8'));
      const category = data.category || 'laptops';
      return {
        ...data,
        slug,
        url: `/reviews/${slug}/`,
        category,
        categoryLabel: CATEGORY_LABELS[category] || category,
        categoryShort: CATEGORY_SHORT[category] || category,
        // Product name for schema, sidebar and CTA; falls back to the headline before any colon
        product: data.product || (data.title || slug).split(':')[0].trim(),
        // CMS link if set, otherwise the one in affiliateLinks.js
        affiliate_url: (data.affiliate_url || '').trim() || affiliateLinks[slug] || '',
        score: data.score || '',
        pros: Array.isArray(data.pros) ? data.pros : [],
        cons: Array.isArray(data.cons) ? data.cons : [],
        isHosting: category === 'hosting'
      };
    })
    .sort((a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0) || a.title.localeCompare(b.title));
};
