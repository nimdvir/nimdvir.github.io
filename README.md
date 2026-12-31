# Nim Dvir’s personal website

An Astro portfolio for research, teaching, applied UX and AI projects, and journalism. Hosted with GitHub Pages, with [nimdvir.com](https://nimdvir.com) as the canonical domain.

**Unfinished work:** the articles archive (voice translations, new Israeli interviews, portraits) is mid-way on the `website/articles-archive` branch. The plan to finish it is in [NEXT-STEPS.md](NEXT-STEPS.md).

## Domain and discoverability

The October 2 update sets domain metadata, adds four sourced publication pages and a publication template, and supplies an RSS feed. [Changes, verification, and publication checks](reports/2026-10-02-domain-discoverability.md).

The About page is now a [complete designed CV](https://nimdvir.com/cv/), with section navigation and a PDF download. [CV changes and verification](reports/2026-10-02-designed-cv.md).

## October 2026 website

The October 2 revision replaces promotional copy, adds Home navigation, corrects internal-link behavior, and publishes the website-rebuild post. [Change and verification record](reports/2026-10-02-copy-revision.md).

The responsive refresh was published on October 1 through PR #34. Production is the `main` branch; new work uses feature branches and pull requests.

- [Detailed execution report](reports/2026-10-01-website-refresh.md)
- [Visual review screenshots](reports/2026-10-01/screenshots/)
- [Legacy project migration inventory](migration/2026-10-01-project-inventory.md)
- [Blog and news templates and publishing instructions](templates/README.md)

## Run locally

```bash
git fetch origin
git switch main
git pull --ff-only
git switch -c feat/my-website-update
npm ci
npm run dev
```

Open the local URL printed by Astro. For a production build:

```bash
npm run build
python scripts/verify_site.py
python scripts/verify_seo.py
npm run preview
```

Use Node 24 locally and in GitHub Pages builds. Install the locked dependencies with `npm ci`.

## Where to edit

| Path | Purpose |
| --- | --- |
| `src/pages/` | Homepage, biography, research, projects, teaching, media, CV, and detail templates |
| `src/content/projects/` | The 12 legacy portfolio case studies with their original supporting links, and the interactive reader, whose clickable screenshots are in `src/components/ReaderTour.astro` |
| `src/content/research/` | Research descriptions; the verified public set is defined in `src/data/profile.ts` |
| `src/content/publications/` | Publication, proceeding, dissertation, and preprint records |
| `src/content/interviews/` | Existing interviews and source attribution |
| `src/content/blog/` | Blog posts; only explicit `draft: false` entries dated today or earlier are built |
| `templates/` | Reusable publication, blog, short-news, and full-news Markdown templates and authoring guide |
| `src/pages/search.astro` | Site search. `scripts/build-search-index.mjs` writes the index from the finished pages after each build, and `src/scripts/search-core.mjs` ranks the results. It needs a build, so it doesn’t work in `npm run dev` |
| `src/data/profile.ts` | Shared CV URL and social/professional links |
| `src/data/cv-public.md` | Public CV, based on September 16, 2026 source; excludes personal phone and referee contacts |
| `public/styles/site.css` | Shared design tokens, themes, typography, components, and responsive layouts |
| `public/js/theme-init.js` | Apply saved/system theme before first paint |
| `public/js/site.js` | Theme toggle, mobile navigation, link behavior, and project filters |
| `public/design/index.html` | Unlisted design reference at `/design/`; public, not access-controlled |
| `public/files/nim-dvir-portfolio.pdf` | Nim's portfolio, linked from the home, Contact and Research pages and the footer; replace the file and keep the name to update it |
| `public/portfolio/` | Compatibility redirects for legacy URLs |
| `reports/` | Durable execution reports, evidence, and review screenshots |

The `/design/` page loads the same CSS and scripts as the main website. Keep its token descriptions and specimens synchronized when changing the system. It is intentionally excluded from navigation and the sitemap and has `noindex` metadata. It must never contain secrets.

## Update the CV

Edit `src/data/cv-public.md`. The Astro build renders it as the `/cv/` page. The CV is not published as a PDF (Nim, 2026-11-25). `scripts/build-public-cv.py` can still make one for private use, but don't commit its output in `public/files/`.

## Add a post or news update

Copy a file from [templates](templates/README.md) into the appropriate content folder. Edit the title, date, summary, and body; keep `draft: true` until ready. Set `draft: false`, build, review, and publish through a pull request. The homepage shows the three latest published items of each type. Drafts are excluded from generated pages, but committed drafts remain visible in this public repository. Future dates require a rebuild on or after the date; there is no automatic publishing schedule.

## Publishing workflow

1. Work on a feature branch.
2. Build and run the local-link verifier.
3. Review phone, tablet, desktop, both themes, navigation, and download links.
4. Commit and push the feature branch; open a pull request for Nim’s review.
5. Merge into `main` only after approval. The existing GitHub Pages workflow then deploys it.

Pull requests run the build and both verifiers automatically. Production deploys only from `main`.

## Content boundaries

Claims should be supported by the current CV, original project materials, or Nim’s explicit instructions. Student concepts are labeled as advised project work; proposals do not imply shipped commercial products or measured outcomes. Three older research drafts and four older placeholder essays were removed from the repository; their former URLs still lead to current research or writing indexes. See the execution report for details.
