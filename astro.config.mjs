// @ts-check
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Interview questions are paragraphs that are entirely bold. Give them the
// `qa-prompt` class (so the CSS can style them without catching a sentence
// that bolds one name) and an anchor, and list them for the article side
// navigation as remarkPluginFrontmatter.questions.
function markQaPrompts() {
  /** @param {any} node @returns {string} */
  const text = (node) => node.value ?? (node.children || []).map(text).join("");
  return (/** @type {any} */ tree, /** @type {any} */ file) => {
    const questions = [];
    for (const node of tree.children) {
      if (node.type !== "paragraph") continue;
      const kids = node.children.filter(
        (/** @type {any} */ c) => !(c.type === "text" && !c.value.trim()),
      );
      if (kids.length !== 1 || kids[0].type !== "strong") continue;
      const id = `q-${questions.length + 1}`;
      node.data = {
        ...node.data,
        hProperties: { ...node.data?.hProperties, id, className: ["qa-prompt"] },
      };
      questions.push({ id, text: text(kids[0]).trim() });
    }
    if (file.data.astro?.frontmatter) file.data.astro.frontmatter.questions = questions;
  };
}

// Read the built tag page so the sitemap follows the same index policy as its metadata.
const unlisted = new Set();
const collectUnlisted = {
  name: "unlisted-topics",
  hooks: {
    "astro:build:done": (/** @type {import('astro').HookParameters<'astro:build:done'>} */ { dir, pages }) => {
      unlisted.clear();
      for (const { pathname } of pages) {
        if (!/^\/?tags\/[^/]+\/?$/.test(pathname)) continue;
        const route = pathname.replace(/^\/|\/$/g, "");
        const html = readFileSync(new URL(`${route}/index.html`, dir), "utf8");
        if (html.includes('name="robots" content="noindex')) unlisted.add(`/${route}/`);
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://nimdvir.com",
  base: "/",
  trailingSlash: "always",
  prefetch: true,
  redirects: {
    "/about/": "/cv/",
    // Old Google Sites address, still requested by search engines.
    "/home/": "/",
    "/articles/": "/journalism/",
    "/portfolio/projects/": "/research/#projects",
    "/news/": "/blog/",
    "/projects/": "/research/#projects",
    "/interviews/jamie-foxx/": "/articles/jamie-foxx/",
    "/interviews/jim-carrey/": "/articles/jim-carrey/",
    "/interviews/julia-louis-dreyfus/": "/articles/julia-louis-dreyfus/",
    "/interviews/lady-gaga/": "/articles/lady-gaga/",
    "/interviews/rupaul/": "/articles/rupaul/",
    "/interviews/michael-fassbender/": "/articles/michael-fassbender/",
  },
  integrations: [
    collectUnlisted,
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return !pathname.startsWith("/design/") && !unlisted.has(pathname);
      },
      // Static page in public/, so the sitemap needs it listed explicitly.
      customPages: ["https://nimdvir.com/business-analytics-certificate/"],
    }),
  ],
  markdown: {
    remarkPlugins: [markQaPrompts],
  },
  devToolbar: {
    enabled: false,
  },
});
