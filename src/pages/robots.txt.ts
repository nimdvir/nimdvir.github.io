import type { APIRoute } from "astro";

// Search engines and AI assistants are all welcome. The AI crawlers are named
// so the permission is explicit for each, not only implied by the wildcard.
const crawlers = [
  "Googlebot",
  "Meta-WebIndexer",
  "Meta-ExternalFetcher",
  "Amzn-SearchBot",
  "MistralAI-Index",
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Bingbot",
  "DuckAssistBot",
  "Amazonbot",
  "MistralAI-User",
];

const training = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "meta-externalagent",
  "anthropic-ai",
];

export const GET: APIRoute = ({ site }) => {
  const lines = [
    "# nimdvir.com: Nim Dvir's research, teaching, journalism and writing.",
    `# A plain-text guide for AI assistants: ${new URL("llms.txt", site)}`,
    "",
    "User-agent: *",
    "Allow: /",
    "",
    "# Search, indexing and requests made on a user's behalf",
    ...crawlers.flatMap((agent) => [`User-agent: ${agent}`, "Allow: /", ""]),
    "# Model training and extended uses",
    "# To opt out, change Allow: / to Disallow: / only in the groups below.",
    "# Leave the search and user-fetch groups above unchanged.",
    ...training.flatMap((agent) => [`User-agent: ${agent}`, "Allow: /", ""]),
    `Sitemap: ${new URL("sitemap.xml", site)}`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
