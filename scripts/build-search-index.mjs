// Writes dist/search-index.json for the search page from the finished HTML, so
// search covers exactly what visitors can read. Runs after the sitemap, which
// decides the pages to include.
import { readFile, writeFile } from "node:fs/promises";
import { parse } from "parse5";

const dist = new URL("../dist/", import.meta.url);
const sitemap = await readFile(new URL("sitemap.xml", dist), "utf8");
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);

const skipTags = new Set(["script", "style", "svg", "nav", "button", "noscript", "template", "form", "iframe", "h1"]);
// Links between pages, repeated on many of them. Mark other parts with data-search-skip.
const skipClasses = ["back-link", "button-row", "tag-chips", "related-articles", "more-posts", "article-rail", "topic-panel",
  "article-topbar", "article-hero", "article-byline", "post-meta", "byline", "chapter-pill"];
const inline = new Set(["a", "abbr", "b", "cite", "code", "em", "i", "mark", "small", "span", "strong", "sub", "sup", "time"]);
const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
const tidy = (text) => text.replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").trim();

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}
function text(node) {
  if (node.nodeName === "#text") return node.value;
  if (!node.childNodes || skipTags.has(node.tagName) || attr(node, "data-search-skip") !== undefined) return "";
  const classes = (attr(node, "class") ?? "").split(/\s+/);
  if (skipClasses.some((name) => classes.includes(name))) return "";
  const inner = node.childNodes.map(text).join("");
  return !node.tagName || inline.has(node.tagName) ? inner : ` ${inner} `;
}
const heading = (node) => tidy((node.childNodes ?? []).map((child) => child.nodeName === "#text" ? child.value : heading(child)).join(" "));

const types = { articles: "Journalism", blog: "Blog", projects: "Project", research: "Research", publications: "Publication", tags: "Topic" };
const docs = [];
for (const path of paths) {
  const nodes = [...walk(parse(await readFile(new URL(`.${path}index.html`, dist), "utf8")))];
  const meta = (name) => attr(nodes.find((n) => n.tagName === "meta" && (attr(n, "name") ?? attr(n, "property")) === name) ?? {}, "content") ?? "";
  const main = nodes.find((n) => n.tagName === "main");
  const h1 = nodes.find((n) => n.tagName === "h1");
  if (!main || !h1) throw new Error(`${path}: no main content or title to index`);
  const [section, slug] = path.split("/").filter(Boolean);
  const type = slug ? types[section] ?? "Page" : "Page";
  const own = type !== "Page" && type !== "Topic";
  // Interviews show the person's name above a headline that may not include it.
  const person = heading(nodes.find((n) => attr(n, "class") === "person-name") ?? {});
  const name = heading(h1);
  // Every page carries Nim's names as keywords; they say nothing about this one.
  const keywords = meta("keywords").split(", ").filter((word) => !["Nim Dvir", "Nimrod Dvir"].includes(word));
  docs.push({
    url: path,
    type,
    ...(own && { date: meta("article:published_time") || undefined, source: attr([...walk(main)].find((n) => n.tagName === "article") ?? {}, "data-source") }),
    title: path === "/" ? "Home" : person && !name.includes(person) ? `${person}: ${name}` : name,
    keywords: keywords.join(", "),
    description: meta("description"),
    headings: [...walk(main)].filter((n) => ["h2", "h3"].includes(n.tagName)).map(heading).join(" | "),
    // A topic page repeats the summaries of everything filed under it.
    text: type === "Topic" ? "" : tidy(text(main)),
  });
}
const json = JSON.stringify(docs);
await writeFile(new URL("search-index.json", dist), json);
console.log(`Created search-index.json: ${docs.length} pages, ${Math.round(json.length / 1024)} KB`);
