/**
 * Every "Check price" / "Visit" link on the site, in one place.
 *
 * PLACEHOLDERS: none of these are affiliate links yet. Each one points at the
 * product's normal page (or an Amazon search for it) so the buttons work, but
 * they earn no commission. When you join a program, paste your tracking link
 * over the placeholder and push; the site rebuilds automatically.
 *
 * Keys are review slugs (the file name in content/reviews/) or, for hosts
 * without a review, the host id in src/_data/hosts.js.
 * A link entered in the CMS "Affiliate Link" field overrides the one here.
 */
module.exports = {
  // Web hosting (also used by the comparison tables)
  'siteground-cloud': 'https://www.siteground.com/',
  'cloudways-managed': 'https://www.cloudways.com/',
  kinsta: 'https://kinsta.com/',
  bluehost: 'https://www.bluehost.com/',

  // Tech & gear
  'macbook-pro-14': 'https://www.amazon.com/s?k=Apple+MacBook+Pro+14-inch+M6',
  'sony-wh-1000xm5': 'https://www.amazon.com/s?k=Sony+WH-1000XM5',
  'anker-prime-20000': 'https://www.amazon.com/s?k=Anker+Prime+Power+Bank+20000mAh+200W',
  'keychron-q1-pro': 'https://www.keychron.com/search?q=Q1+Pro'
};
