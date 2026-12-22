/**
 * Web hosting providers shown in the comparison tables (homepage and /hosting.html).
 * Prices change often: check each provider's pricing page before updating.
 * `review` links to a full review page when one exists.
 * Visit links come from affiliateLinks.js.
 */
const links = require('./affiliateLinks.js');

module.exports = [
  {
    id: 'siteground',
    name: 'SiteGround',
    plan: 'StartUp / GrowBig',
    bestFor: 'Best overall',
    score: '8.7',
    infrastructure: 'Google Cloud',
    infraNote: 'SuperCacher + CDN',
    sites: '1 – unlimited sites',
    storage: '10GB – 20GB SSD',
    perks: 'Free SSL, daily backups, CDN, email',
    price: '$2.99',
    priceNote: 'Renews at $17.99/mo',
    url: links['siteground-cloud'],
    review: '/reviews/siteground-cloud/'
  },
  {
    id: 'cloudways',
    name: 'Cloudways',
    plan: 'Managed Cloud',
    bestFor: 'Best managed cloud',
    score: '8.4',
    infrastructure: 'DigitalOcean / AWS / GCP',
    infraNote: 'Your choice of cloud',
    sites: 'Unlimited sites',
    storage: '25GB NVMe + dedicated RAM',
    perks: 'Dedicated IP, staging, object caching',
    price: '$14.00',
    priceNote: 'Pay monthly, no lock-in',
    url: links['cloudways-managed'],
    review: '/reviews/cloudways-managed/'
  },
  {
    id: 'kinsta',
    name: 'Kinsta',
    plan: 'Managed WordPress',
    bestFor: 'Best for enterprise WordPress',
    score: '8.2',
    infrastructure: 'Google Cloud',
    infraNote: 'Cloudflare edge network',
    sites: 'Isolated container per site',
    storage: '10GB SSD',
    perks: 'Cloudflare integration, free migrations, APM',
    price: '$35.00',
    priceNote: 'Billed monthly; about $30/mo billed yearly',
    url: links.kinsta,
    review: ''
  },
  {
    id: 'bluehost',
    name: 'Bluehost',
    plan: 'Basic / Choice Plus',
    bestFor: 'Best budget starter',
    score: '7.6',
    infrastructure: 'Shared hosting',
    infraNote: 'NVMe storage',
    sites: '1 – 3 sites',
    storage: '10GB – 40GB NVMe',
    perks: 'Free domain (1st year), free SSL, CDN',
    price: '$2.95',
    priceNote: 'On a 36-month term; renews at $11.99/mo',
    url: links.bluehost,
    review: ''
  }
];
