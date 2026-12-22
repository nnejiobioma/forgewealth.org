# Smart Tech Reviews (STR)

> **Smart Choices. Better Tech.**
> An independent technology review platform benchmarking laptops, audio gear, desk hardware, and cloud hosting providers.

![Smart Tech Reviews Logo](assets/logo.png)

## Overview

Smart Tech Reviews is an editorial hardware and cloud review website built with modern HTML5, CSS3, and JavaScript. Designed with an **Obsidian & Warm Stone Bento aesthetic**, Space Grotesk + JetBrains Mono typography, and cyber indigo accents.

### Features

- **Cloud & Web Hosting Comparison**: Head-to-head performance matrix comparing SiteGround, Cloudways, Kinsta, and Bluehost (`hosting.html`).
- **Tech & Gadget Reviews**: In-depth reviews and buyer guides for laptops, noise-cancelling headphones, power banks, and desk accessories (`gadgets.html`).
- **Interactive Decision Tools**:
  - *Cloud Plan Finder Quiz*: Recommends the right plan based on site type and traffic.
  - *Hosting Buyer's Checklist*: Five things to check (renewal price, term, limits) before buying hosting.
  - *Instant Search Filter*: Real-time modal search across reviews and categories.
- **FTC & Legal Compliance**: Dedicated affiliate disclosure and privacy policy (`disclosure.html`) compliant with FTC endorsement standards.

## Project Structure

The site is built with [Eleventy](https://www.11ty.dev/). Templates live in `src/`, review content lives in `content/reviews/` (edited through Decap CMS at `/admin`), and the built site is written to `_site/`.

```
├── eleventy.config.js         # Eleventy config: filters, passthrough copies, markdown
├── src/
│   ├── _data/
│   │   ├── site.js            # Site name, URL, nav
│   │   └── reviews.js         # Loads content/reviews/*.json for every template
│   ├── _includes/
│   │   ├── layouts/base.njk   # Shared <head>, header, footer, search modal
│   │   └── partials/review-card.njk
│   ├── index.njk              # Homepage            -> /
│   ├── gadgets.njk            # Tech & gadgets      -> /gadgets.html
│   ├── hosting.njk            # Hosting comparison  -> /hosting.html
│   ├── about.njk              # About & methodology -> /about.html
│   ├── disclosure.njk         # FTC disclosure      -> /disclosure.html
│   ├── reviews/review.njk     # One page per review -> /reviews/<slug>/
│   ├── post.njk               # Redirects old /post.html?slug=… links
│   ├── sitemap.njk            # -> /sitemap.xml
│   └── robots.njk             # -> /robots.txt
├── content/reviews/*.json     # Review content (Decap CMS); file name = URL slug
├── admin/                     # Decap CMS
├── styles.css                 # Design system
├── app.js                     # Client-side search, quiz, filters, menu
├── assets/                    # Images
├── serve.js                   # Static preview server for _site/
├── deploy.js                  # Uploads _site/ to Hostinger
└── audit-responsive.js        # Responsive overflow audit (Chrome)
```

## Local Development

```bash
npm install          # first time only
npm start            # Eleventy dev server with live reload at http://localhost:3000/
```

Other commands:

```bash
npm run build        # build the site into _site/
npm run preview      # serve the built _site/ at http://127.0.0.1:3000/
node audit-responsive.js   # with a server running on port 3000
```

## Adding a Review

Create a post in Decap CMS (`/admin`) or add a JSON file to `content/reviews/`. The file name becomes the URL: `content/reviews/my-product.json` is published at `/reviews/my-product/`, and it appears on the homepage, the gadgets page (non-hosting reviews), in search, in the footer and in the sitemap.

Publishing a review commits it to `main`, which triggers the auto-deploy; it is live a few minutes later.

## Affiliate Links

Every "Check price" and "Visit" button gets its link from `src/_data/affiliateLinks.js`, keyed by review slug (or host id for hosts without a review). They are currently **placeholders**: plain links to each product or provider, with no tracking. When you join a program, paste your tracking link over the placeholder and push.

A link entered in a review's "Affiliate Link" field in the CMS overrides the file.

## Deploying

**Automatic:** every push to `main` (including reviews published in Decap CMS) runs the **Build & Deploy to Hostinger** GitHub Action (`.github/workflows/deploy.yml`). It builds the site and commits the contents of `_site/` to the **`deploy` branch** (`scripts/publish-deploy-branch.sh`). Hostinger's Git integration is connected to that branch and pulls it into `public_html` whenever it changes. Pushes that only change Markdown files or dev scripts are skipped; you can also start a build from the **Actions** tab with **Run workflow**.

Never edit the `deploy` branch by hand: it is overwritten from `main` on every build.

GitHub doesn't upload to Hostinger directly because Hostinger's file server often times out for GitHub's runners.

**Manual (emergency only):**

```bash
npm run deploy       # builds, then uploads _site/ to Hostinger over its API
```

Locally, `deploy.js` reads `HOSTINGER_API_TOKEN` from a `.env` file. A manual upload is overwritten by the next Git deploy, so use it only if the automatic route is down.

---

&copy; 2026 Smart Tech Reviews. All rights reserved.
