import type { CollectionEntry } from "astro:content";
import { getCollection } from "astro:content";

export async function getPublications() {
  return (await getCollection("publications", ({ data }) => !data.draft)).sort(
    (a, b) =>
      b.data.year.localeCompare(a.data.year) ||
      a.data.title.localeCompare(b.data.title),
  );
}

// Reuse the same author order and identifiers on study and publication pages.
export function scholarlyArticle(entry: CollectionEntry<"publications">, site: URL) {
  const paper = entry.data;
  const pageUrl = paper.pageReady
    ? new URL(`/publications/${entry.slug}/`, site).href
    : paper.url;
  return {
    "@type": "ScholarlyArticle",
    "@id": paper.pageReady ? `${pageUrl}#paper` : paper.url,
    url: pageUrl,
    headline: paper.title,
    image: paper.image ? new URL(paper.image, site).href : undefined,
    name: paper.title,
    description: paper.summary,
    abstract: paper.abstract,
    author: paper.authors.map((name) => ({
      "@type": "Person",
      name,
      ...(["Nim Dvir", "Nimrod Dvir"].includes(name)
        ? {
            "@id": new URL("#person", site).href,
            url: site.href,
          }
        : {}),
    })),
    datePublished: paper.publicationDate ?? paper.year,
    creativeWorkStatus: paper.status,
    sameAs: [...new Set([paper.url, paper.doi && `https://doi.org/${paper.doi}`].filter(Boolean))],
    ...(paper.doi
      ? {
          identifier: {
            "@type": "PropertyValue",
            propertyID: "DOI",
            value: paper.doi,
          },
        }
      : {}),
    ...(paper.journal || paper.conference
      ? {
          isPartOf: {
            "@type": paper.journal ? "Periodical" : "CreativeWork",
            name: paper.journal ?? paper.conference,
          },
        }
      : {}),
    ...(paper.pdf
      ? {
          encoding: {
            "@type": "MediaObject",
            contentUrl: new URL(paper.pdf, site).href,
            encodingFormat: "application/pdf",
          },
        }
      : {}),
    ...(paper.licenseUrl ? { license: paper.licenseUrl } : {}),
  };
}
