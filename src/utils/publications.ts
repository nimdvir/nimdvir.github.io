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
  // A number of older records only have a DOI resolver URL.
  const doi = paper.doi ?? paper.url?.match(/^https:\/\/doi\.org\/(10\.\d+\/.+)$/i)?.[1];
  const periodical = paper.journal ? { "@type": "Periodical", name: paper.journal } : undefined;
  const volume = periodical && paper.volume
    ? { "@type": "PublicationVolume", volumeNumber: paper.volume, isPartOf: periodical }
    : periodical;
  const journal = volume && paper.issue
    ? { "@type": "PublicationIssue", issueNumber: paper.issue, isPartOf: volume }
    : volume;
  const pageUrl = paper.pageReady
    ? new URL(`/publications/${entry.slug}/`, site).href
    : paper.url;
  return {
    "@type": "ScholarlyArticle",
    mainEntityOfPage: paper.pageReady ? { "@id": pageUrl + "#webpage" } : undefined,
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
    sameAs: [...new Set([paper.url, doi && `https://doi.org/${doi}`].filter(Boolean))],
    ...(doi
      ? {
          identifier: {
            "@type": "PropertyValue",
            propertyID: "DOI",
            value: doi,
          },
        }
      : {}),
    pageStart: paper.firstPage,
    pageEnd: paper.lastPage,
    isPartOf: journal ?? (paper.conference ? { "@type": "CreativeWork", name: paper.conference } : undefined),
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
