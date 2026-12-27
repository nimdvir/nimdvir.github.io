// @ts-check
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import { contentDates } from "./scripts/sitemap-dates.mjs";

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

// Follow the rendered index policy, including the per-topic thresholds.
const indexable = new Map();
const collectSitemap = {
  name: "sitemap-metadata",
  hooks: {
    "astro:build:done": (/** @type {import('astro').HookParameters<'astro:build:done'>} */ { dir, pages }) => {
      indexable.clear();
      const routes = pages.map(({ pathname }) => pathname.replace(/^\/|\/$/g, "") || "index");
      const lastModified = contentDates(routes);
      for (const route of routes) {
        if (route === "404") continue;
        const file = route === "index" ? "index.html" : `${route}/index.html`;
        const html = readFileSync(new URL(file, dir), "utf8");
        if (/<meta\b[^>]*name="robots"[^>]*content="noindex/i.test(html)) continue;
        indexable.set(route === "index" ? "/" : `/${route}/`, lastModified(route, html));
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: "https://nimdvir.com",
  base: "/",
  trailingSlash: "always",
  // Astro 7 defaults to "jsx", which deletes a line break next to a link and
  // runs the words together ("UAlbany’sUndergraduate Certificate").
  compressHTML: true,
  prefetch: true,
  redirects: {
    "/about/": "/cv/",
    // Old Google Sites address, still requested by search engines.
    "/home/": "/",
    "/journalism/": "/media/#journalism",
    "/articles/": "/media/#journalism",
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
    collectSitemap,
    sitemap({
      serialize(item) {
        const { pathname } = new URL(item.url);
        if (indexable.has(pathname)) return { ...item, lastmod: indexable.get(pathname) };
      },
    }),
  ],
  markdown: {
    processor: unified({ remarkPlugins: [markQaPrompts] }),
  },
  devToolbar: {
    enabled: false,
  },
});
