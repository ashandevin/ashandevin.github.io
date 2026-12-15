# Devindu Charles — Portfolio

**Public site (Coming Soon):** https://ashandevin.github.io/  
**Repository:** https://github.com/ashandevin/ashandevin.github.io

A single-page portfolio built with plain HTML, CSS, and JavaScript. No build step, no dependencies.

## Branch architecture

| Branch | Purpose | Published? |
| --- | --- | --- |
| `main` | **Production.** Contains only the temporary Coming Soon landing page (`index.html`), `.nojekyll`, and the Pages workflow. | Yes — https://ashandevin.github.io/ |
| `development` | **Full portfolio source** — all sections, assets, QA scripts, and documentation. All development happens here. | No |

How the split stays safe:

- `.github/workflows/pages.yml` runs only on pushes to `main`, and its `deploy` job has a guard (`if: github.ref == 'refs/heads/main'`) so manual runs from any other branch are skipped.
- `.github/workflows/qa.yml` runs only on pushes to `development` — it runs checks and never deploys.
- Pushing to `development` therefore runs QA only and leaves the public Coming Soon page untouched. The public site only ever contains the files on `main`.
- Both workflows download the exact commit archive instead of using `actions/checkout`, because this repository uses the SHA-256 object format and `actions/checkout` cannot fetch it.

### Repository visibility

The website is public, and this architecture works with the repository staying **public**. Keep in mind that a public repository also makes the `development` branch, git history, and assets (including the CV PDF) browsable on GitHub; the hidden part is the live website, not the code. If the unfinished code must also be hidden, the repository would need to be **private** — GitHub Pages on a private repository requires a paid GitHub plan (or host the private portfolio elsewhere and keep only the public landing in this repo).

## Local development

```bash
cd ~/portfolio
git switch development
python3 -m http.server 8000
```

Open http://localhost:8000 to preview the real portfolio. To preview the production Coming Soon page locally:

```bash
git switch main
python3 -m http.server 8001
# open http://localhost:8001, then:
git switch development
```

(Or use `git worktree add ../coming-soon main` to preview both branches side by side.)

### Daily workflow

```bash
git switch development
# edit files...
git add -A
git commit -m "your message"
git push origin development     # runs QA checks only — never publishes
```

Do not add portfolio work to `main` while Coming Soon is live; `main` contains only the landing page until release.

## Releasing the portfolio (replace Coming Soon)

When the portfolio on `development` is tested and ready:

```bash
git switch development
git pull --ff-only origin development
git merge -s ours main -m "Release: publish portfolio over Coming Soon"
git switch main
git merge --ff-only development
git push origin main development
git switch development
```

Pushing `main` triggers the Pages workflow and replaces the public Coming Soon page with the portfolio. The `-s ours` merge records the Coming Soon history while keeping the full portfolio tree, so `main` fast-forwards cleanly.

For later releases (`main` is then an ancestor of `development`):

```bash
git switch main
git merge --ff-only development
git push origin main development
git switch development
```

## Structure (development branch)

```
portfolio/
├── index.html                         # All sections and content
├── 404.html                           # Branded not-found page
├── robots.txt                         # Crawl rules
├── sitemap.xml                        # Single-page sitemap
├── css/styles.css                     # Design system + responsive layout
├── js/main.js                         # Interactions, modals, filters, GitHub fetch
├── scripts/qa.py                      # Automated link, metadata, CSP and HTML checks
├── .github/workflows/                 # pages.yml (production deploy) + qa.yml (checks)
└── assets/
    ├── profile.webp / profile.jpg     # Hero portrait
    ├── github-avatar.jpg              # GitHub profile card avatar
    ├── og-card.jpg                    # 1200×630 social preview image
    ├── Devindu_Charles_CV.pdf         # Linked from every "Download CV" button
    └── favicon.svg
```

Production `main` contains only `index.html` (Coming Soon landing), `.nojekyll`, and `.github/workflows/pages.yml`. While Coming Soon is live, portfolio URLs such as `/assets/...`, `/css/...`, `/js/...`, `/robots.txt`, `/sitemap.xml` and the Google verification HTML file return 404 publicly; they return when the portfolio is released.

## Sections

Hero · About · Skills · Projects · Experience (Education / Awards & Leadership) · GitHub · Notes · Contact · Footer

## How to update things

- **Photo:** replace `assets/profile.webp` and `assets/profile.jpg` with the same filename. A square crop works best; the hero frame is circular and crops to center.
- **CV:** replace `assets/Devindu_Charles_CV.pdf`. All download buttons point at this exact path.
- **Project cards:** edit the card content in `index.html`. Full project-detail content lives in the `PROJECTS` object in `js/main.js`.
- **Notes:** the two "engineering notes" are in the `NOTES` object in `js/main.js`. Edit the HTML strings to replace them with real articles.
- **GitHub stats:** the GitHub card fetches the live public profile and repositories from `api.github.com` at page load. The two requests run independently, each with a 6-second timeout; static values in `index.html` are the fallback for whichever request fails.
- **Contact form:** there is no backend. Submitting opens the visitor's email client with a pre-filled message to `ashandevin@gmail.com`. To use a form service later, replace the submit handler in `js/main.js`.
- **Colors:** all tokens are at the top of `css/styles.css` under `:root` (background, ink, primary blue, borders, fonts).
- **Coming Soon landing:** it lives only on `main` (`index.html`, self-contained HTML/CSS). Edit it with `git switch main`, commit, and push — that triggers the production deploy.

## QA checks

Run the lightweight checks locally (on `development`):

```bash
python3 scripts/qa.py                # local links/assets/anchors, metadata, JSON-LD, sitemap, CSP hashes, workflows + W3C HTML validation
python3 scripts/qa.py --skip-online  # same, without the validator network call
```

Checks cover broken local links and assets, internal anchors, required metadata, JSON-LD, `robots.txt`/`sitemap.xml` consistency, the Content-Security-Policy (including inline-script hashes), the SHA-256 workflow invariants (including the production-only deploy guard), and HTML validity for `index.html` and `404.html`.

On every push to `development`, `.github/workflows/qa.yml` runs the same checks from a commit snapshot. The deploy workflow (`.github/workflows/pages.yml`) uses the same snapshot workaround and a `github.ref == 'refs/heads/main'` guard. Both workflows skip `actions/checkout` because this repository uses the SHA-256 object format.

If you edit an inline `<script>` in `index.html`, update the matching `'sha256-...'` value in the CSP `<meta>` tag — `scripts/qa.py` prints the expected hash when it is out of date.

## Deployment

GitHub Pages is configured with **Source: GitHub Actions** (`build_type: workflow`). The `Deploy portfolio to GitHub Pages` workflow publishes the exact contents of `main` at **https://ashandevin.github.io/**. The site is static, so the same artifact can be hosted anywhere else unchanged.
