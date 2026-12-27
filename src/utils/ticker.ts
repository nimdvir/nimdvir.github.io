// The lists of links that move at the top right of each main page.
import { courses } from "../data/courses";
import { questionTopics, talks } from "../data/speaking";
import { featuredInterviews, getArticles, isPersonPiece } from "./articles";
import { canonicalTag, topicsIn } from "./tags";

export interface TickerItem {
  label: string;
  href: string;
}

export const allTopics: TickerItem = { label: "All topics", href: "/tags/" };

// Topics used in the given collections, most used first.
export async function topicItems(collections: string[], minimum = 1): Promise<TickerItem[]> {
  return (await topicsIn(collections))
    .filter((topic) => topic.count >= minimum)
    .map(({ slug, label }) => ({ label, href: `/tags/${slug}/` }));
}

// The same, without formats, places and audiences.
export async function professionalTopics(collections: string[]): Promise<TickerItem[]> {
  return (await topicItems(collections)).filter(
    ({ label }) => canonicalTag(label).group === "Research, teaching and professional topics",
  );
}

const courseLink = (id: string) => `/teaching/#${id}`;
export const courseItems: TickerItem[] = courses.map(({ id, code, title }) => ({
  label: code ? `${code} · ${title}` : title,
  href: courseLink(id),
}));

export const speakingItems: TickerItem[] = mix(
  questionTopics.map(({ title, href }) => ({ label: title, href })),
  talks.map(({ name, link }) => ({ label: name, href: link })),
);

// Everyone with an interview in the archive, once each.
export async function peopleItems(): Promise<TickerItem[]> {
  const rank = (id: string) => (featuredInterviews.indexOf(id) + 1) || Infinity;
  const interviews = (await getArticles()).filter(isPersonPiece);
  return unique(
    [...interviews.filter((a) => rank(a.id) < Infinity).sort((a, b) => rank(a.id) - rank(b.id)), ...interviews]
      .flatMap((a) => {
        const name = a.data.interviewee || a.data.subjects[0];
        return name ? [{ label: name, href: `/articles/${a.id}/` }] : [];
      }),
  );
}

const courseTitles = courses.map(({ id, title }) => ({ label: title, href: courseLink(id) }));

export async function cvItems(): Promise<TickerItem[]> {
  return mix(await professionalTopics(["Research", "Publications"]), courseTitles);
}

export async function contactItems(): Promise<TickerItem[]> {
  return mix(
    (await professionalTopics(["Research", "Publications"])).slice(0, 8),
    questionTopics.map(({ title, href }) => ({ label: title, href })),
    courseTitles.slice(0, 5),
    [{ label: "Journalism and interviews", href: "/media/#journalism" }],
  );
}

function unique(items: TickerItem[]) {
  const seen = new Set<string>();
  return items.filter(({ label }) => !seen.has(label) && seen.add(label));
}

// Alternate between lists, so no subject takes over the box.
export function mix(...lists: TickerItem[][]) {
  const longest = Math.max(...lists.map((list) => list.length));
  return unique(Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat());
}
