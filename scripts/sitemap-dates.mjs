import { execFileSync } from "node:child_process";

// Use the last committed content change. A fresh checkout resets mtimes, and a
// shallow clone can make every file look as if it changed in the latest commit.
export function contentDates(routes) {
  const git = (...args) => execFileSync("git", args, {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  const dates = new Map();
  try {
    if (git("rev-parse", "--is-shallow-repository").trim() !== "false") {
      throw new Error("shallow checkout");
    }
    const history = git("log", "--format=@%cI", "--name-only", "--no-renames", "--",
      "src/content", "src/data", "src/pages", "public/business-analytics-certificate/index.html");
    let timestamp;
    for (const line of history.split("\n")) {
      if (line.startsWith("@")) timestamp = new Date(line.slice(1)).toISOString();
      else if (line && !dates.has(line)) dates.set(line, timestamp);
    }
  } catch {
    console.warn("Sitemap lastmod omitted. Build from a full Git checkout for content dates.");
    return () => undefined;
  }

  const entries = new Set(routes.filter((route) => route.includes("/") && !route.startsWith("tags/")));
  return (route, html) => {
    // Detail pages follow their own Markdown, independently of the shared template.
    if (entries.has(route)) return dates.get(`src/content/${route}.md`);
    const sources = [`src/pages/${route}.astro`];
    if (route === "business-analytics-certificate" && !dates.has(sources[0])) {
      sources.push("public/business-analytics-certificate/index.html");
    }
    if (route === "cv") sources.push("src/data/cv-public.md");
    if (route === "media" || route === "index") sources.push("src/data/home-gallery.ts");
    if (route === "work-with-me") sources.push("src/content/projects/claimfame.md");
    // Only include entries actually shown in a listing. The topic directory
    // displays counts for all topics, so it depends on all public collections.
    if (route === "tags") {
      sources.push("src/data/tags.json", "src/pages/tags/index.astro");
      for (const entry of entries) sources.push(`src/content/${entry}.md`);
    } else if (["index", "blog", "research", "journalism"].includes(route) || route.startsWith("tags/")) {
      if (route.startsWith("tags/")) sources.push("src/data/tags.json", "src/pages/tags/[slug].astro");
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";
      for (const [, entry] of main.matchAll(/href="\/([^"]+?)\/(?=["#?])/g)) {
        if (entries.has(entry)) sources.push(`src/content/${entry}.md`);
      }
    }
    return sources.map((source) => dates.get(source)).filter(Boolean).sort().at(-1);
  };
}
