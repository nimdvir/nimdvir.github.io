import { getCollection } from "astro:content";
import registry from "../data/tags.json";
import { verifiedResearch } from "../data/profile";
import { getPosts } from "./editorial";
import { getArticles, articleKindLabel } from "./articles";

export interface TagInfo {
  slug: string;
  label: string;
  group: string;
  description: string;
  searchTitle?: string;
  searchDescription?: string;
}

export interface TaggedEntry {
  image?: string;
  title: string;
  url: string;
  summary: string;
  collection: string;
  kind: string;
  date: string;
  sortKey: string;
  tags: string[];
}

// Keep an entry’s existing art direction on the smaller topic cards.
export function thumbnail(src: string) {
  return src.replace(/\/image\/upload\/[^/]*c_limit\//, "/image/upload/f_auto,q_auto,w_480,c_limit/");
}

export function tagSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/\+/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const byLabel = new Map<string, TagInfo>();
const byAlias = new Map<string, TagInfo>();
for (const tag of registry.tags) {
  const info: TagInfo = {
    slug: tagSlug(tag.label),
    label: tag.label,
    group: tag.group,
    description: tag.description,
    searchTitle: tag.searchTitle,
    searchDescription: tag.searchDescription,
  };
  byLabel.set(tag.label.toLowerCase(), info);
  for (const alias of tag.aliases ?? [])
    byAlias.set(alias.toLowerCase(), info);
}

// Resolve a label as written in frontmatter to its canonical registry tag.
export function canonicalTag(label: string): TagInfo {
  const key = label.trim().toLowerCase();
  return (
    byLabel.get(key) ??
    byAlias.get(key) ?? {
      slug: tagSlug(label),
      label: label.trim(),
      group: "Other",
      description: "",
    }
  );
}

export function canonicalTags(labels: string[]): TagInfo[] {
  const seen = new Set<string>();
  const out: TagInfo[] = [];
  for (const label of labels) {
    const info = canonicalTag(label);
    if (seen.has(info.slug)) continue;
    seen.add(info.slug);
    out.push(info);
  }
  return out;
}

export const tagGroups = [...new Set(registry.tags.map((t) => t.group))];

// Every public page or listing entry that carries tags, across collections.
export async function collectTagged(): Promise<TaggedEntry[]> {
  const entries: TaggedEntry[] = [];
  for (const a of await getArticles()) {
    entries.push({
      title: a.data.title,
      image: a.data.thumb ?? a.data.image,
      url: `/articles/${a.slug}/`,
      summary: a.data.summary,
      collection: "Articles",
      kind: `${articleKindLabel(a.data.kind)} · ${a.data.source}`,
      date: a.data.date,
      sortKey: a.data.date,
      tags: a.data.tags,
    });
  }
  for (const post of await getPosts()) {
    entries.push({
      title: post.data.title,
      image: post.data.cardImage ?? post.data.image,
      url: `/blog/${post.slug}/`,
      summary: post.data.summary,
      collection: "Blog",
      kind: post.data.category ? `Blog · ${post.data.category}` : "Blog",
      date: post.data.date,
      sortKey: post.data.date,
      tags: post.data.tags,
    });
  }
  for (const r of await getCollection("research")) {
    if (!verifiedResearch.includes(r.slug)) continue;
    entries.push({
      title: r.data.title,
      image: r.data.cardImage ?? r.data.image,
      url: `/research/${r.slug}/`,
      summary: r.data.summary,
      collection: "Research",
      kind: r.data.category ? `Research · ${r.data.category}` : "Research",
      date: r.data.year,
      sortKey: `${r.data.year}-00-00`,
      tags: r.data.tags,
    });
  }
  // Keep projects with the same date in a stable order across independent builds.
  const projects = await getCollection("projects");
  for (const p of projects.sort((a, b) => a.slug.localeCompare(b.slug))) {
    entries.push({
      title: p.data.title,
      image: p.data.image,
      url: `/projects/${p.slug}/`,
      summary: p.data.summary,
      collection: "Projects",
      kind: `Project · ${p.data.category}`,
      date: p.data.year ?? "",
      sortKey: `${p.data.year ?? "0000"}-00-00`,
      tags: p.data.tags,
    });
  }
  for (const pub of await getCollection("publications")) {
    if (pub.data.draft || !pub.data.pageReady) continue;
    entries.push({
      title: pub.data.title,
      image: pub.data.image,
      url: `/publications/${pub.slug}/`,
      summary: pub.data.summary ?? pub.data.venue,
      collection: "Publications",
      kind: `Publication · ${pub.data.venue}`,
      date: pub.data.year,
      sortKey: pub.data.publicationDate ?? `${pub.data.year}-00-00`,
      tags: pub.data.tags,
    });
  }
  // Every page gets at least one topic (Nim, 2026-11-25).
  const untagged = entries.filter((e) => e.tags.length === 0).map((e) => e.url);
  if (untagged.length)
    throw new Error(`Pages without tags: ${untagged.join(", ")}`);
  return entries.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
}

// Topics used by entries in the given collections, most used first.
export async function topicsIn(collections: string[]) {
  const counts = new Map<string, { slug: string; label: string; count: number }>();
  for (const entry of await collectTagged()) {
    if (!collections.includes(entry.collection)) continue;
    for (const t of canonicalTags(entry.tags)) {
      const cur = counts.get(t.slug) ?? { slug: t.slug, label: t.label, count: 0 };
      cur.count += 1;
      counts.set(t.slug, cur);
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );
}

export interface TagArchive extends TagInfo {
  entries: TaggedEntry[];
}

const coreTopics = new Set([
  "information-engagement", "computational-linguistics", "ux-research", "decision-making",
  "content-strategy", "nlp", "ai-literacy", "behavioral-design", "consumer-behavior",
  "databases", "hci",
]);

export function indexTopic(tag: TagArchive): boolean {
  if (coreTopics.has(tag.slug)) return true;
  // The 2010 poster post, like the translated pieces, belongs to the journalism archive.
  const archiveOnly = tag.entries.every((entry) =>
    entry.collection === "Articles" || entry.url === "/blog/sex-and-the-city-2-poster/",
  );
  return tag.entries.length >= 3 && !archiveOnly;
}

// Tags that have at least one public entry, with their entries.
export async function tagArchives(): Promise<TagArchive[]> {
  const tagged = await collectTagged();
  const map = new Map<string, TagArchive>();
  for (const entry of tagged) {
    for (const info of canonicalTags(entry.tags)) {
      const archive = map.get(info.slug) ?? { ...info, entries: [] };
      archive.entries.push(entry);
      map.set(info.slug, archive);
    }
  }
  return [...map.values()].sort(
    (a, b) =>
      b.entries.length - a.entries.length || a.label.localeCompare(b.label),
  );
}
