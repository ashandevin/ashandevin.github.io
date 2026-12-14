# Devindu Charles — Portfolio

**Live site:** https://ashandevin.github.io/

A single-page portfolio built with plain HTML, CSS, and JavaScript. No build step, no dependencies.

## Preview locally

Either open `index.html` directly in a browser, or serve it (recommended, so the CV download and fonts behave exactly as they will online):

```bash
cd ~/portfolio
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Structure

```
portfolio/
├── index.html                         # All sections and content
├── 404.html                           # Branded not-found page
├── robots.txt                         # Crawl rules
├── sitemap.xml                        # Single-page sitemap
├── css/styles.css                     # Design system + responsive layout
├── js/main.js                         # Interactions, modals, filters, GitHub fetch
└── assets/
    ├── profile.webp / profile.jpg     # Hero portrait
    ├── github-avatar.jpg              # GitHub profile card avatar
    ├── og-card.jpg                    # 1200×630 social preview image
    ├── Devindu_Charles_CV.pdf         # Linked from every "Download CV" button
    └── favicon.svg
```

## Sections

Hero · About · Skills · Projects · Experience (Education / Awards & Leadership) · GitHub · Notes · Contact · Footer

## How to update things

- **Photo:** replace `assets/profile.webp` and `assets/profile.jpg` with the same filename. A square crop works best; the hero frame is circular and crops to center.
- **CV:** replace `assets/Devindu_Charles_CV.pdf`. All download buttons point at this exact path.
- **Project cards:** edit the card content in `index.html`. Full project-detail content lives in the `PROJECTS` object in `js/main.js`.
- **Notes:** the two "engineering notes" are in the `NOTES` object in `js/main.js`. Edit the HTML strings to replace them with real articles.
- **GitHub stats:** the GitHub card fetches the live public profile and repositories from `api.github.com` at page load. Static values in `index.html` are the fallback shown if the request fails.
- **Contact form:** there is no backend. Submitting opens the visitor's email client with a pre-filled message to `ashandevin@gmail.com`. To use a form service later, replace the submit handler in `js/main.js`.
- **Colors:** all tokens are at the top of `css/styles.css` under `:root` (background, ink, primary blue, borders, fonts).

## Deploy

This repository is published with GitHub Pages at **https://ashandevin.github.io/**. Every push to `main` deploys automatically. The site is static, so any other host (Netlify, Vercel, Cloudflare Pages) works without configuration.
