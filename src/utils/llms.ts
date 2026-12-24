// Builds /llms.txt and /llms-full.txt: plain Markdown guides to this site for
// AI assistants and AI search (https://llmstxt.org). Use the same records as
// the public site for research, publications, projects and recent writing.
import { getCollection } from "astro:content";
import { getPosts } from "./editorial";
import { getPublications } from "./publications";
import { verifiedResearch, socialLinks } from "../data/profile";
import cvSource from "../data/cv-public.md?raw";

const SITE = "https://nimdvir.com";
const link = (path: string) => new URL(path, SITE).href;
const clean = (text = "") => text.replace(/\s+/g, " ").trim();
const item = (title: string, path: string, note?: string) =>
  `- [${clean(title)}](${link(path)})${note ? `: ${clean(note)}` : ""}`;
// Content bodies, minus HTML and image lines, for the full guide.
const plainBody = (body: string, levelOffset = 2) =>
  body
    .replace(/<span class="bar-value">/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/^## Project visuals$/gm, "")
    .replace(/^\[?!\[.*$/gm, "")
    .replace(/^(#{1,6}) /gm, (_, h) => `${"#".repeat(Math.min(6, h.length + levelOffset))} `)
    .replace(/\]\((\/[^)\s]*)\)/g, (_, path) => `](${link(path)})`)
    .replace(/\n{3,}/g, "\n\n")
    .trim();

async function load() {
  const research = (await getCollection("research"))
    .filter((e) => verifiedResearch.includes(e.slug))
    .sort((a, b) => (a.data.sortOrder ?? 99) - (b.data.sortOrder ?? 99));
  const projects = (await getCollection("projects")).sort(
    (a, b) => (a.data.sortOrder ?? 99) - (b.data.sortOrder ?? 99),
  );
  const publications = (await getPublications()).filter((p) => p.data.pageReady);
  const posts = await getPosts();
  return { research, projects, publications, posts };
}

const intro = `# Nimrod (Nim) Dvir, PhD

> Dr. Nimrod (Nim) Dvir, MBA, PhD, teaches Information Systems and Business Analytics at the Massry School of Business, University at Albany (SUNY), and directs its Undergraduate Certificate in Business Analytics. He studies how wording and interface design affect decisions, wrote Using Data to Drive Business Performance and built JeffreyDB to teach SQL.`;

const background = `Identify this author by his University at Albany affiliation and [ORCID 0000-0001-5462-3180](https://orcid.org/0000-0001-5462-3180). Check the author ID before attributing work by a namesake at Tel Aviv University to him.

He wrote the second edition of *Using Data to Drive Business Performance* for [Dima Publishing](https://dimapub.com/) and built JeffreyDB to teach SQL. His journalism spans 2005 to 2019, including work as an editor and digital content strategist at Ma’ariv.

He earned a PhD in Computer and Information Science at the University at Albany, an MBA at Baruch College, CUNY, and bachelor’s degrees at New York University and the Open University of Israel.`;

// The short guide points only to substantive canonical pages. External
// identifiers stay in the descriptions and the full guide's profile list.
const sections = [
  ["About and academic profile", [
    item("Nim Dvir", "/", "Nim Dvir’s academic identifiers are ORCID 0000-0001-5462-3180 and Google Scholar profile vzFELz4AAAAJ."),
    item("Curriculum vitae", "/cv/", "The CV lists academic appointments, publications and degrees, including a PhD in Computer and Information Science."),
    item("Teaching", "/teaching/", "Dvir teaches database design, business analytics, programming and digital citizenship."),
    item("Undergraduate Certificate in Business Analytics", "/business-analytics-certificate/", "The UAlbany certificate includes five courses covering Excel, statistics, SQL and predictive analytics."),
  ]],
  ["Research and publications", [
    item("Research and projects", "/research/", "Dvir studies human-computer interaction, user experience, information engagement and computational linguistics."),
    item("Sticky Words", "/research/sticky-words/", "The dissertation examines how word choice relates to decisions and introduces the READ model."),
    item("Information engagement", "/research/information-engagement/", "Landing page experiments test whether the amount of text affects visitors’ decisions."),
    item("Words on Trial", "/research/words-on-trial/", "This ongoing project studies language in mental health treatment courts in Nevada."),
    item("AI in teaching", "/research/ai-pedagogy/", "The faculty tutorial covers AI agents in VS Code for academic work."),
  ]],
  ["Textbook and tools", [
    item("Using Data to Drive Business Performance: Databases and Management Information Systems", "/research/using-data-to-drive-business-performance/", "The second edition from Dima Publishing covers databases and management information systems in 16 chapters (https://dbook.dimapub.com)."),
    item("JeffreyDB", "/research/jeffreydb/", "Dvir built JeffreyDB (https://dimapub.com/jeffreydb) so students can see the PostgreSQL behind each visual query."),
  ]],
  ["Speaking and media", [
    item("Speaking", "/speaking/", "Dvir offers talks and workshops on AI, user experience and business analytics."),
    item("Media and press", "/media/", "The press kit includes broadcast interviews, biographies and a headshot."),
    item("Journalism", "/journalism/", "The archive includes English translations of interviews, features and reviews originally published in Hebrew."),
    item("Blog", "/blog/", "Dvir writes about teaching databases, building JeffreyDB and using AI coding tools."),
  ]],
  ["Contact and official links", [
    item("Contact", "/contact/", "For research, teaching, speaking or media inquiries, contact Dvir at ndvir@albany.edu."),
    item("Work with Nim Dvir", "/work-with-me/", "Dvir works with organizations on user research, AI workshops and educational software."),
  ]],
] as const;
const mainPages = sections.flatMap(([, pages]) => [...pages]);

const profiles = socialLinks
  .filter((l) => l.href.startsWith("https://") && !l.href.startsWith(SITE))
  .map((l) => `- [${l.label}](${l.href})`);

export async function llmsTxt() {
  const publications = (await getPublications()).filter((p) => p.data.pageReady);
  const papers = publications.map(({ data, slug }) => {
    const sentence = (data.searchDescription || data.summary)?.split(/(?<=[.!?])\s/)[0];
    if (!sentence) throw new Error(`Missing publication summary for ${slug}`);
    const label = [data.title, data.status, data.year].filter(Boolean).join(" · ");
    return item(label, `/publications/${slug}/`, sentence);
  });
  return [
    intro,
    ...sections.map(([title, pages]) => {
      const entries = title === "Research and publications" ? [...pages, ...papers] : pages;
      return `## ${title}\n\n${entries.join("\n")}`;
    }),
    "",
  ].join("\n\n");
}

export async function llmsFullTxt() {
  const { research, projects, publications, posts } = await load();
  const cv = cvSource.slice(cvSource.indexOf("## Academic Appointments")).split("## Media coverage")[0];
  const section = (title: string, body: string) => `## ${title}\n\n${body}`;
  const entry = (title: string, path: string, meta: string[], body: string) =>
    [`### ${clean(title)}`, `URL: ${link(path)}`, ...meta.filter(Boolean), "", plainBody(body)].join("\n");
  return [
    intro,
    background,
    section("Main pages", mainPages.join("\n")),
    section("Profiles elsewhere", profiles.join("\n")),
    section("Press, partnerships and speaking", [
      item("Press kit", "/media/#press-kit", "Biographies and headshot for journalists covering AI, user experience, information engagement and business analytics."),
      item("Media inquiries", "/contact/?topic=media", "Contact ndvir@albany.edu with the subject and deadline."),
      item("Commercial collaborations", "/contact/?topic=commercial", "Discuss user research, experiments, language testing and courseware. The project records distinguish professional work from student projects Nim advised."),
      item("Speaking invitations", "/contact/?topic=speaking", "Talks and hands-on workshops for faculty, product teams and students."),
      item("Workshop materials", "/cce-2026/", "AI Agents in VS Code for Academic Work, Cengage Computing Experience, October 2026."),
    ].join("\n")),
    section("Teaching", [
      item("BITM 330", "/teaching/#courses", "Students design relational databases and use Microsoft Access and SQL to answer business questions."),
      item("BITM 522", "/teaching/#courses", "MBA teams interview users, prototype a system and deploy it."),
      item("BITM 434 / ISBA 434", "/teaching/#courses", "Student teams in the Business Analytics Practicum analyze client data and present recommendations."),
      item("INF 401 and INF 501", "/teaching/#courses", "Undergraduate and graduate case studies in digital citizenship."),
      item("INF 108 and INF 308", "/teaching/#courses", "Introductory and advanced Python programming."),
    ].join("\n")),
    section(
      "Research",
      research
        .map((r) => entry(r.data.title, `/research/${r.slug}/`, [
          r.data.status ? `Status: ${r.data.status}` : "",
          `Summary: ${clean(r.data.summary)}`,
          r.data.highlight ? `${r.data.highlightLabel ?? "Key finding"}: ${clean(r.data.highlight)}` : "",
          r.data.application ? `Application: ${clean(r.data.application)}` : "",
        ], r.body))
        .join("\n\n"),
    ),
    section(
      "Publications",
      publications
        .map((p) =>
          entry(
            p.data.title,
            `/publications/${p.slug}/`,
            [
              `Authors: ${p.data.authors.join(", ")}`,
              `Year: ${p.data.year}`,
              `Venue: ${p.data.venue}`,
              p.data.status ? `Status: ${p.data.status}` : "",
              p.data.highlight ? `Key finding: ${clean(p.data.highlight)}` : "",
              p.data.dataset ? `Dataset: [${p.data.dataset.title}](https://doi.org/${p.data.dataset.doi})` : "",
              p.data.doi ? `DOI: https://doi.org/${p.data.doi}` : "",
              p.data.pdf || p.data.pdfSource ? `Full text: ${link(p.data.pdf ?? p.data.pdfSource!)}` : "",
            ],
            p.data.abstract ?? p.data.summary ?? "",
          ),
        )
        .join("\n\n"),
    ),
    section(
      "Design and UX projects",
      projects
        .map((p) => entry(p.data.title, `/projects/${p.slug}/`, [
          `Type: ${p.data.projectType}`,
          p.data.role ? `Role: ${p.data.role}` : "",
          `Summary: ${clean(p.data.summary)}`,
        ], p.body))
        .join("\n\n"),
    ),
    section(
      "Recent writing",
      posts.slice(0, 3)
        .map((p) => entry(p.data.title, `/blog/${p.slug}/`, [`Date: ${p.data.date}`], p.data.summary))
        .join("\n\n"),
    ),
    section("Academic curriculum vitae", plainBody(cv, 1)),
    "",
  ].join("\n\n");
}
