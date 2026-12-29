import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const taxonomyFields = {
  tags: z.array(z.string()).default([]),
  image: z.string().optional(),
  heroImage: z.string().optional(),
  featured: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
};

const validDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  Number.isFinite(Date.parse(`${date}T12:00:00Z`)) &&
  new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date;
const editorialChecks = (
  data: { draft: boolean; date: string; image?: string; imageAlt?: string },
  ctx: z.RefinementCtx,
) => {
  if (!data.draft && !validDate(data.date))
    ctx.addIssue({
      code: "custom",
      path: ["date"],
      message: "Published entries need a valid YYYY-MM-DD date.",
    });
  if (!data.draft && data.image && !data.imageAlt?.trim())
    ctx.addIssue({
      code: "custom",
      path: ["imageAlt"],
      message: "Add descriptive alternative text for the cover image.",
    });
};

const searchFields = {
  searchTitle: z.string().optional(),
  searchDescription: z.string().optional(),
};

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
  schema: z
    .object({
      title: z.string(),
      date: z.string(),
      ...taxonomyFields,
      ...searchFields,
      summary: z.string(),
      category: z.string().optional(),
      draft: z.boolean().default(true),
      imageAlt: z.string().optional(),
      imageCaption: z.string().optional(),
      // A ready-sized 720x450 Cloudinary URL for post cards; falls back to image.
      cardImage: z.string().optional(),
      // A short looping video shown in place of the cover image; image is its poster.
      heroVideo: z.string().optional(),
    })
    .superRefine(editorialChecks),
});

const research = defineCollection({
  loader: glob({ base: "./src/content/research", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    year: z.string(),
    ...searchFields,
    ...taxonomyFields,
    summary: z.string(),
    subtitle: z.string().optional(),
    category: z.string().optional(),
    status: z.string().optional(),
    imageAlt: z.string().optional(),
    galleryImages: z.array(z.string()).optional(),
    researchAreas: z.array(z.string()).optional(),
    methods: z.array(z.string()).optional(),
    highlight: z.string().optional(),
    highlightLabel: z.string().optional(),
    application: z.string().optional(),
    relatedPublicationSlugs: z.array(z.string()).optional(),
    relatedTalkSlugs: z.array(z.string()).optional(),
    // A ready-sized 16:9 Cloudinary URL for the research card; falls back to image.
    cardImage: z.string().optional(),
    // A short looping video shown in place of the hero image; image is its poster.
    heroVideo: z.string().optional(),
  }),
});

export const articleKinds = [
  "interview",
  "column",
  "feature",
  "review",
  "coverage",
] as const;
// Portfolio sections on /articles/, set per piece from its translation review.
export const articleGroups = [
  "international-interview",
  "israeli-interview",
  "feature",
  "review",
  "column",
  "about-me",
] as const;
// Translated journalism from data-source/writing/translations, built by
// scripts/writing/build_article_pages.py. Images carry their own license.
const articles = defineCollection({
  loader: glob({ base: "./src/content/articles", pattern: "**/*.md" }),
  schema: z
    .object({
      articleId: z.string().regex(/^W\d{3}$/),
      title: z.string(),
      subtitle: z.string().optional(),
      summary: z.string(),
      kind: z.enum(articleKinds),
      group: z.enum(articleGroups).optional(),
      author: z.string(),
      authors: z.array(z.string()).default([]),
      thirdPartyCoverage: z.boolean().default(false),
      coauthored: z.boolean().default(false),
      editedForSite: z.boolean().default(false),
      // Short note above the article saying who the subject is.
      readerNote: z.string().optional(),
      readerNoteLabel: z.string().optional(),
      interviewee: z.string().optional(),
      subjects: z.array(z.string()).default([]),
      // Optional wording for search results and structured data.
      hebrewName: z.string().optional(),
      searchTitle: z.string().optional(),
      searchDescription: z.string().max(160).optional(),
      searchTerms: z.array(z.string()).default([]),
      date: z.string(),
      originalTitle: z.string(),
      originalLanguage: z.string().default("he"),
      source: z.string(),
      sourceUrl: z.url(),
      hebrewSource: z.url().optional(),
      citation: z.string().optional(),
      ...taxonomyFields,
      draft: z.boolean().default(true),
      imageAlt: z.string().optional(),
      imageCaption: z.string().optional(),
      imageCredit: z.string().optional(),
      imageLicense: z.string().optional(),
      imageLicenseUrl: z.url().optional(),
      imageSource: z.url().optional(),
      thumb: z.string().optional(),
      legacyPath: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (!validDate(data.date))
        ctx.addIssue({
          code: "custom",
          path: ["date"],
          message: "Articles need the original YYYY-MM-DD publication date.",
        });
      if (!data.draft && data.image && !data.imageAlt?.trim())
        ctx.addIssue({
          code: "custom",
          path: ["imageAlt"],
          message: "Add descriptive alternative text for the article image.",
        });
      if (!data.draft && data.image && !data.imageCredit?.trim())
        ctx.addIssue({
          code: "custom",
          path: ["imageCredit"],
          message: "Record the photographer and license for the article image.",
        });
    }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    ...searchFields,
    ...taxonomyFields,
    category: z.string(),
    year: z.string().optional(),
    status: z.string().optional(),
    client: z.string().optional(),
    imageAlt: z.string().optional(),
    projectType: z.enum(["Faculty-advised project", "Industry leadership", "Research project", "Industry project", "Independent project", "Design proposal"]),
    role: z.string().optional(),
    outcome: z.string().optional(),
    researchSlug: z.string().optional(),
  }),
});

const publications = defineCollection({
  loader: glob({ base: "./src/content/publications", pattern: "**/*.md" }),
  schema: z
    .object({
      title: z.string(),
      year: z.string(),
      authors: z.array(z.string()).default([]),
      venue: z.string(),
      summary: z.string().optional(),
      ...searchFields,
      ...taxonomyFields,
      type: z.string().optional(),
      status: z.string().optional(),
      url: z.url().optional(),
      draft: z.boolean().default(false),
      imageAlt: z.string().optional(),
      imageCaption: z.string().optional(),
      pageReady: z.boolean().default(false),
      workingPaper: z.boolean().default(false),
      manuscriptStatus: z.string().optional(),
      abstract: z.string().optional(),
      abstractSource: z.url().optional(),
      publicationDate: z.string().optional(),
      doi: z.string().optional(),
      arxivId: z.string().optional(),
      highlight: z.string().optional(),
      dataset: z.object({
        title: z.string(),
        doi: z.string(),
        description: z.string(),
        year: z.string(),
      }).optional(),
      journal: z.string().optional(),
      conference: z.string().optional(),
      institution: z.string().optional(),
      volume: z.string().optional(),
      issue: z.string().optional(),
      firstPage: z.string().optional(),
      lastPage: z.string().optional(),
      pdf: z.string().optional(),
      pdfSource: z.url().optional(),
      license: z.string().optional(),
      licenseUrl: z.url().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.draft || !data.pageReady) return;
      for (const field of [
        "abstract",
        "abstractSource",
        "summary",
        "publicationDate",
        "url",
      ] as const) {
        if (!data[field]?.trim())
          ctx.addIssue({
            code: "custom",
            path: [field],
            message:
              "Publication pages need verified citation details and a complete author-written abstract.",
          });
      }
      if (!data.authors.length || data.authors.some((author) => !author.trim()))
        ctx.addIssue({
          code: "custom",
          path: ["authors"],
          message: "List every author in publication order.",
        });
      const date = data.publicationDate ?? "";
      if (
        !(/^(\d{4})$/.test(date) || validDate(date)) ||
        date.slice(0, 4) !== data.year
      )
        ctx.addIssue({
          code: "custom",
          path: ["publicationDate"],
          message:
            "Use the cited publication year or a real YYYY-MM-DD date, matching year.",
        });
      if (
        data.pdf &&
        (!data.pdf.startsWith("/publications/") || !data.pdf.endsWith(".pdf"))
      )
        ctx.addIssue({
          code: "custom",
          path: ["pdf"],
          message:
            "Use a local PDF under /publications/the-paper-slug/. External PDFs belong in pdfSource.",
        });
      if (data.pdf && (!data.pdfSource || !data.licenseUrl))
        ctx.addIssue({
          code: "custom",
          path: ["pdf"],
          message: "Document the source and reuse license for a hosted PDF.",
        });
    }),
});

const talks = defineCollection({
  loader: glob({ base: "./src/content/talks", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    year: z.string(),
    event: z.string(),
    summary: z.string().optional(),
    ...taxonomyFields,
    location: z.string().optional(),
    status: z.string().optional(),
    url: z.url().optional(),
  }),
});

const courses = defineCollection({
  loader: glob({ base: "./src/content/courses", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    ...taxonomyFields,
    institution: z.string().optional(),
    term: z.string().optional(),
    level: z.string().optional(),
    status: z.string().optional(),
    syllabusUrl: z.url().optional(),
  }),
});

export const collections = {
  blog,
  research,
  articles,
  projects,
  publications,
  talks,
  courses,
};
