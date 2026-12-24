# SEO and analytics deployment

GitHub Pages serves [nimdvir.com](https://nimdvir.com/). Keep the Cloudflare Workers preview private with `noindex`. No hosting or DNS routing change is needed.

## 1. Configure the build

Before release, confirm the previous public GA4 and Search Console values in your accounts and migrate them below. **Blank values disable collection or omit the verification meta tag.** Preserve the existing Google verification file and DNS records.

| Public build variable | Value |
| --- | --- |
| `PUBLIC_GA4_MEASUREMENT_ID` | Copy the site's measurement ID from **GA4 → Admin → Data streams → Web**. |
| `PUBLIC_GSC_VERIFICATION` | For URL-prefix verification, copy only the HTML tag's `content` value. Optional with DNS verification. |
| `PUBLIC_GA4_DEBUG` | Default `false`. Set `true` only for a test stream. This enables debug events and collection on localhost and previews. |
| `PUBLIC_GA4_CROSS_DOMAIN` | Default `false`. Set to `true` after configuring the participating sites below. |

Use public values only. Rebuild after each change. A manual workflow run can supply the public stream ID and verification string as one-time inputs. Repository variables take priority. Inputs are visible in GitHub Actions, so never enter credentials, tokens for API access or analytics secrets. A publish run always disables debug mode.

1. In **GitHub → Settings → Secrets and variables → Actions → Variables → New repository variable**, enter each variable. Keep debug disabled. Under **Settings → Pages**, confirm the source is **GitHub Actions**.
2. In **Cloudflare → Workers & Pages**, select the project. For Workers Builds, use **Settings → Build → Build variables and secrets**. For Pages, use **Settings → Variables and Secrets → Preview**. Leave Google IDs blank on private previews by default. If another CI system builds `dist/`, set variables there. Runtime bindings cannot change static HTML.
3. Locally, copy the relevant entries from `.env.example` into an untracked `.env`. Use Node 22, Python 3.12 available as `python`, and full Git history for sitemap dates.

```sh
npm ci
npm run verify:seo
```

This builds `dist/`, tests analytics offline and runs `scripts/verify_site.py` and `scripts/verify_seo.py`.

## 2. Check analytics before release

1. Where prior consent is required, leave GA4 disabled until consent controls are in place. In **Enhanced measurement**, disable automated outbound clicks, file downloads and browser-history page changes to avoid overlapping counts or exposing raw contact links. Enable email and sensitive query parameter redaction.
2. For cross-domain attribution, install the same GA4 web stream on all participating sites. Under **Configure tag settings → Configure your domains**, include `nimdvir.com`, `dimapub.com` and `dbook.dimapub.com`. Enable the linker. Verify redirects preserve `_gl` and check session continuity in Tag Assistant.
3. Build with the test stream and debug enabled. Run `npm run preview`, visit the local URL and select the device in **GA4 → Admin → DebugView**. Expect one `page_view` per page load and none on contact topic changes.

| Action | Expected event |
| --- | --- |
| Download the HTML CV on the device | `cv_download` |
| Open the textbook or publisher | `book_cta_click` |
| Open JeffreyDB or its research page | `jeffreydb_click` |
| Visit LinkedIn, Scholar, GitHub, ORCID or the UAlbany faculty profile | `outbound_profile_click` with a fixed `profile` label |
| Click a contact, speaking, email or telephone link | `contact_or_speaking_click` |

Events count clicks, which cannot confirm a file save or message delivery. Check for the canonical page URL and referrer origin. Ensure custom parameters exclude raw links, emails, phone numbers and form values. Rebuild with debug off and confirm localhost and previews make no Google Analytics requests.

## 3. Publish only with explicit approval

Pushes to `main` and pull requests run verification only. In **Actions → Deploy to GitHub Pages → Run workflow**, select `main` and leave `publish` unchecked to validate. Once Nim approves publication, confirm the intended revision and production variables. If repository variables are unavailable, enter both verified public values again on every release. Run the workflow on `main` with `publish` checked. Confirm the build and deploy jobs both pass.

After release, check anonymous GET requests to [robots.txt](https://nimdvir.com/robots.txt), [llms.txt](https://nimdvir.com/llms.txt) and [sitemap.xml](https://nimdvir.com/sitemap.xml). Expect HTTP 200, `text/plain` for both text files and XML for the sitemap. Confirm a nonexistent URL returns HTTP 404 with `noindex`. Check the live home and certificate page source for the configured tags. Verify normal page views in GA4 Realtime.

## 4. Verify ownership and search visibility

1. In [Search Console](https://search.google.com/search-console), choose **Add property → Domain** (recommended) and enter `nimdvir.com`. Copy Google's complete TXT value. With approval, if Cloudflare hosts DNS, add it under **DNS → Records → Add record**, type **TXT**, name `@`, TTL **Auto**. Keep existing records. After propagation, select **Verify** in Google and retain the TXT record.
2. Alternatively, choose **URL prefix** for `https://nimdvir.com/` and **HTML tag**. Set the verification variable, rebuild and publish with approval, then select **Verify**. This method covers only that prefix.
3. Under **Sitemaps**, submit [https://nimdvir.com/sitemap.xml](https://nimdvir.com/sitemap.xml). Confirm Google reads it and review errors. Use **URL Inspection → Test live URL** on the homepage, a publication and a blog post.
4. Test representative live pages in [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/). Check the profile, book and software identities, article bylines and breadcrumbs. Google tests only supported rich result types. Valid schema does not guarantee indexing or a rich result.

## 5. Monitor AI crawler requests

For a **proxied** hostname, open the Cloudflare zone's **Analytics & Logs → HTTP Traffic**. Filter by `nimdvir.com`, time range and path `/llms.txt`. Compare status codes and request counts for `/robots.txt`, `/sitemap.xml` and key pages. Where available, use **AI Crawl Control**, HTTP logs or user-agent filters to compare `OAI-SearchBot`, `ChatGPT-User` and `GPTBot`. Review blocks or challenges against the intended `robots.txt` policy. Features, sampling and retention depend on the plan.

With **DNS only**, GitHub Pages requests bypass Cloudflare. DNS analytics cannot show paths or crawler identities. GA4 misses clients that skip JavaScript. User agents can be spoofed, and a request does not prove a search citation or training use.

## Audit and file changes

The starting revision was `772dc58`. Astro 5 builds static directory routes with trailing slashes. GitHub Pages serves the `dist/` artifact. The main layout already had canonical URLs, social cards and a JSON-LD graph. Both it and the standalone certificate embedded Google settings. The sitemap listed 156 pages without modification dates. All 35 legacy redirects led to a final page. These are HTML refreshes on GitHub Pages, not server-side 301 responses.

The biography, research, teaching, textbook, JeffreyDB, speaking and CV text was present in the original HTML. JavaScript enhances the gallery, CV controls and certificate planner. The embedded application form still depends on its external provider. Astro uses full document navigation, so one Google configuration per load handles page views.

| Files | Change |
| --- | --- |
| `.env.example`, `.github/workflows/deploy.yml`, `package.json` | Document and pass public settings, fetch Git history and run the combined build and verification command. |
| `astro.config.mjs`, `scripts/sitemap-dates.mjs`, `scripts/finalize-sitemap.mjs` | Filter the sitemap by rendered index policy, derive dates from committed content and normalize redirect metadata. Directory pages also consider the content they list. A shallow or exported checkout lacks reliable dates and fails the release check. |
| `src/layouts/Layout.astro`, `src/components/JsonLd.astro` | Share the Google component, link the sitemap and connect the university, person, website, book, software and certificate program. |
| `src/components/Analytics.astro`, `public/js/analytics.js` | Check configuration, gate loading by origin, enable optional linking and classify clicks without sending raw contact details. |
| `public/business-analytics-certificate/index.html` → `src/pages/business-analytics-certificate.astro` | Move the existing certificate page into the build at the same URL. Reuse the Google component and graph while retaining its own styling and program data. |
| `src/pages/index.astro`, `contact.astro`, `journalism.astro`, `teaching.astro`, `404.astro` | Refine search snippets, expose the ORCID profile, connect teaching resources and preserve the noindex error page. |
| `src/pages/cv.astro` | Offer an offline HTML download generated from the public CV, without a separate indexed file or PDF. |
| `src/pages/articles/[...slug].astro`, `src/pages/blog/[...slug].astro`, `src/content/config.ts` | Allow dedicated search copy while preserving visible headlines and bylines. |
| `src/content/blog/` documents `building-jeffreydb.md`, `cehc-sign.md`, `commencement-2023.md`, `database-book-second-edition.md`, `rebuilding-this-website.md`, `sex-and-the-city-2-poster.md` | Provide titles or summaries for search and point the edition announcement at the current reader. |
| `src/content/projects/golf-buddy.md`, `src/content/research/less-is-more.md`, `sticky-words.md`, `transparency-in-online-marketing.md` | Clarify descriptions and shorten the Sticky Words search title. |
| `src/data/tags.json`, `src/pages/tags/index.astro`, `src/pages/tags/[slug].astro` | Set topic metadata while keeping thin and archive-only topics out of the sitemap. |
| `public/design/index.html`, `public/dima-publishing/index.html`, `public/dima-publishing/database-book/index.html`, `public/dima-publishing/database-book/database-book-files/index.html`, `public/share/comet-684613/index.html`, `public/share/sticky-words/index.html` | Keep noindex, add self-canonicals, social previews and breadcrumbs, correct heading or landmark markup and update the design reference links. These utility pages omit analytics. |
| `src/pages/robots.txt.ts`, `src/utils/llms.ts` | Separate training rules from search permissions. Generate the short guide from canonical pages and publication records, retaining the longer academic guide. |
| `scripts/analytics.test.mjs`, `scripts/verify_seo.py` | Check the GA guard and events, metadata ranges, graph identities, redirect destinations, sitemaps, Google settings and AI files. |
| `SEO_ANALYTICS_HANDOFF.md` | Record configuration, release checks, audit findings and file changes. |

The publisher appears in the person’s `sameAs` list as requested and separately as the book’s publisher. The publisher domain represents an organization. ORCID and the faculty page are the stronger personal identifiers. A crawler permission or a guide cannot guarantee inclusion in search results.
