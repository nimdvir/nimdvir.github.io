# Personal website instructions

Use https://nimdvir.com as the canonical public domain for this website.

## Writing

- Do not use em dashes in new or revised copy.
- Let specific facts describe Nim's work. Avoid slogans, self-promotion, grand claims, and sales language.
- Write naturally, with contractions and occasional dry humor when it fits. Do not invent anecdotes or force jokes into every page.
- Preserve attribution, research status, and the distinction between Nim's work and student work he advised.
- Nim approved the revised content outline and publication on October 2, 2026. Future substantial copy revisions should follow the same review process.

## Navigation

- The main navigation uses CV in place of About. `/about/` redirects to the complete CV at `/cv/`.
- Projects and research are one section (Nim, 2026-11-23): the Research page holds the project grid, `/projects/` redirects to `/research/#projects`, and project pages keep their `/projects/<slug>/` URLs.
- The journalism archive is part of the Media page (Nim, 2026-12-27): `/journalism/` and `/articles/` redirect to `/media/#journalism`. Media runs in this order: television, journalism archive, press kit. "Questions I can speak to" closes the Speaking page.
- Search (Nim, 2026-12-31) is a page at `/search/`, opened from the header icon or with `/`. It forgives spelling and lists pages about the query first (title and keywords), then pages that only mention it. Mark repeated boilerplate with `data-search-skip` so it doesn't count as a mention.
- The 404 page (Nim, 2026-12-31) is a medallion that turns between Nim and Jeffrey, with a search box filled from the address that failed. To add a Jeffrey, add an entry to `jeffreys` in `src/pages/404.astro`.
- Home and Contact share the same buttons through `src/components/ProfileButtons.astro`.
- The certificate page keeps its own UAlbany design and must always show a link back to this site.
- Every main page except Home has a slowly moving list of links at the top right (Nim, 2026-12-27): `src/components/TopicTicker.astro`, with the lists built in `src/utils/ticker.ts` from existing content. It keeps a pause button, stops for reduced motion, and at 1100px and below it starts open at a moderate height, where its title folds it. Pages with an intro photo keep the photo, with the list under it. Articles, posts, project and research detail pages and the certificate page don't get one.
- Internal pages, local files, and section anchors open in the same tab.
- External websites open in a new tab with `rel="noopener noreferrer"`.
- The CCE workshop is a separate site even though it shares the GitHub Pages hostname.
- Email and telephone links use their normal handlers.
- Do not add a global `base target="_blank"`.

## Home gallery

- "Home gallery" is the rotating photo gallery on the home page. Each slide is an entry in `src/data/home-gallery.ts`; the component is `src/components/HomeGallery.astro`. Upload new photos to Cloudinary first, then add an entry. When adding photos, suggest other good candidates too.

## Review and publishing

- Work directly on `main`, keep files organized, and commit/push requested work there. Nim authorized this workflow on October 24, 2026. Do not create a review branch or require a PR unless Nim asks.
- Saving to `main` and publishing are separate actions. Pushes run build and verification only. Never publish or run the Pages workflow with `publish: true` until Nim explicitly approves publication.
- When Nim says "merge", that means the whole release: merge into `main`, build, verify, and publish (run the Pages workflow with `publish: true`). Nim set this on December 7, 2026.
- Keep source packages, translation drafts and templates outside `src/content/` until publication is requested. The current interviews collection does not enforce `draft` visibility.
- For this repository, these instructions replace earlier branch-first and push-approval wording in templates, reports and the article-inventory skill. Other article-preservation and translation rules still apply.
- For review in ChatGPT, present Markdown as formatted text directly in the chat by default. Do not require Nim to download Markdown files. Offer a native ChatGPT Page for a longer standalone reading view; the repository remains authoritative.
- Nim explicitly approved publishing PR #37, including the complete designed CV and pending domain/discoverability changes, on October 2, 2026.
- Keep `compressHTML: true` in `astro.config.mjs`. The Astro 7 default removes line breaks next to links and joins the words.
- Build with `npm run build` and check links with `python scripts/verify_site.py`.

## Writing pipeline

- Nim's article list is `data-source/writing/articles.csv`; its columns are explained in `data-source/writing/README.md`.
- Use `.agents/skills/capture-article/SKILL.md` for Hebrew-first extraction and archive inventory updates, then `translate-article` for Claude translation after Nim selects articles. Hebrew capture does not authorize translation.
- Write in Nim's voice with the `write-as-nim` skill (`G:\My Drive\0-knowledge-base\skills\write-as-nim\`, private, outside this repository; since December 20, 2026): a short core and one reference per kind of writing, including `references/hebrew-and-translation.md` for translations and `references/web-and-blog.md` for site copy and captions. Use it before translating or drafting on Nim's behalf; the individual article leads where they differ. Its evidence (the December 19 master guide, the November 24 guide, the voice profile and the translation brief) is in the private Google Drive folder `Website-and-Social/voice-and-style/`, moved out of this public repository on December 18, 2026; don't copy any of it back.
- Python dependencies for the scripts in `scripts/writing/` are in `requirements.txt`.

## Author name and URLs

- The byline ("By Nimrod Dvir" on articles, "By Nim Dvir" on posts) stands outside the title card, under the topics and above the text (Nim, 2026-12-31): `src/components/Byline.astro`.
- Every page built with the main layout names both "Nim Dvir" and "Nimrod Dvir" in its author and keywords tags. Pass a page's own terms in the layout's `keywords`.
- Keep URLs short and named after the subject, such as `/articles/lady-gaga/`. Don't add the outlet or Nim's name, and don't rename published pages (Nim, 2026-12-31): words in a path barely affect ranking, and GitHub Pages can't send permanent redirects.

## Article formatting

- Every article page and blog post gets a side navigation automatically (`src/components/ReadingNav.astro`, used by the article and blog post templates; the text element carries `data-reading-body`). It lists only the article's `##` subheadings, as teasers ("Five Years Back, at NYU"), marks what the reader has passed, and shows minutes left and an "Up next" article. On narrow screens it rests as a small circle under the header (a progress ring with the section number, "2/4"). It opens for a moment to name each new subheading as the reader reaches it, then shrinks back; tapping the circle opens the full list. No timer on small screens.
- Format every translation so this works: each intertitle from the Hebrew is a `##` subheading. Don't invent subheadings the original doesn't have. When an article has fewer than two, up to five of its own interview questions, spread through the piece, stand in; a piece with neither still gets "Up next".
- Each interviewer prompt is its own paragraph, entirely in bold (styled as a question by `markQaPrompts` in `astro.config.mjs`). Nim's questions get a gold highlighter-marker stroke (`p.qa-prompt` in `public/styles/site.css`, Nim, 2026-12-07); keep it for every interview. Bold inside a sentence, such as a name, stays inline; never bold a whole paragraph that isn't a prompt.
- Article pages open with the big picture, then the person's name (interviews), title, subtitle and one meta line, with a small "Archived Hebrew" link at the top.
