// Search logic shared by the search page and its tests.
// MiniSearch finds candidates (including misspellings); the ranking below puts
// pages about the query first, then pages that only mention it.
import MiniSearch from "minisearch";

/**
 * @typedef {{ url: string, type: string, date?: string, source?: string, title: string,
 *   keywords: string, headings: string, description: string, text: string }} SearchDoc
 * @typedef {SearchDoc & { about: boolean, mentions: number, terms: string[] }} SearchHit
 */

/** Lowercase, without accents, and with one kind of apostrophe. */
export const fold = (/** @type {string} */ text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`´]/g, "'").toLowerCase();

/** Words in a string: letters and digits, keeping an apostrophe inside a word. */
export const words = (/** @type {string} */ text) =>
  (fold(text).match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? []).map((word) => word.replace(/'s$/, ""));

const stopwords = new Set("a an and are at by for from in is it of on or the to was with".split(" "));
const boost = { title: 8, keywords: 6, description: 3, headings: 3, text: 1 };
const aboutFields = ["title", "keywords"];

const forgive = 0.25;
/** The same tolerance MiniSearch applies: one edit per four letters. */
function near(/** @type {string} */ found, /** @type {string} */ term) {
  const limit = term.length > 3 ? Math.round(term.length * forgive) : 0;
  if (Math.abs(found.length - term.length) > limit) return false;
  let row = Array.from({ length: found.length + 1 }, (_, i) => i);
  for (let i = 1; i <= term.length; i++) {
    const next = [i];
    for (let j = 1; j <= found.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (term[i - 1] === found[j - 1] ? 0 : 1));
    row = next;
  }
  return row[found.length] <= limit;
}

/** @param {SearchDoc[]} docs */
export function createSearch(docs) {
  const index = new MiniSearch({
    idField: "url",
    fields: Object.keys(boost),
    tokenize: words,
    processTerm: (term) => term,
  });
  index.addAll(docs);
  const byUrl = new Map(docs.map((doc) => [doc.url, doc]));
  // Exact words of each document, for phrase checks.
  const flat = new Map(docs.map((doc) => [doc.url, {
    title: ` ${words(doc.title).join(" ")} `,
    // The bar keeps two neighboring keywords from reading as one phrase.
    keywords: ` ${doc.keywords.split(", ").map((word) => words(word).join(" ")).join(" | ")} `,
    text: ` ${words(`${doc.description} ${doc.text}`).join(" ")} `,
  }]));
  const known = (/** @type {string} */ term, prefix = term.length > 2) =>
    index.search(term, { prefix, fuzzy: false }).length > 0;

  /**
   * @param {string} query
   * @returns {{ hits: SearchHit[], exact: boolean }}
   */
  return function search(query) {
    const all = words(query);
    const useful = all.filter((term) => !stopwords.has(term));
    const terms = [...new Set(useful.length ? useful : all)];
    if (!terms.length) return { hits: [], exact: true };

    const run = (/** @type {(term: string) => number | false} */ fuzzy, combineWith = "AND") =>
      index.search(terms.join(" "), {
        boost,
        combineWith: /** @type {"AND" | "OR"} */ (combineWith),
        prefix: (term) => term.length > 2,
        fuzzy,
        weights: { fuzzy: 0.35, prefix: 0.6 },
      });
    const slack = (/** @type {string} */ term) => (term.length > 3 ? forgive : false);

    // Forgive spelling only when the words as typed don't lead anywhere.
    const misspelled = new Set(terms.filter((term) => !known(term)));
    // Next to a misspelling, the start of another word may be one too ("ladi gagaa").
    if (misspelled.size) for (const term of terms) if (!known(term, false)) misspelled.add(term);
    let results = run((term) => misspelled.has(term) && slack(term));
    let exact = misspelled.size === 0;
    if (!results.length) {
      results = run(slack);
      exact = false;
    }
    if (!results.length) results = run(slack, "OR");

    const phrase = terms.length > 1 ? ` ${all.join(" ")} ` : "";
    let hits = results.map((result) => {
      const doc = /** @type {SearchDoc} */ (byUrl.get(result.id));
      const { title, keywords, text } = /** @type {Record<string, string>} */ (flat.get(result.id));
      // The forms of each typed word found on this page.
      const forms = terms.map((term) => result.terms.filter((form) =>
        form === term || (term.length > 2 && form.startsWith(term)) || (!exact && near(form, term))));
      // Each typed word must be in the title or keywords for a page to be "about" it.
      const about = forms.every((found) =>
        found.some((form) => result.match[form].some((field) => aboutFields.includes(field))));
      let score = result.score;
      const whole = phrase || ` ${terms[0]} `;
      if (title.includes(whole)) score *= title === whole ? 6 : 3;
      if (keywords.includes(whole)) score *= 1.5;
      if (phrase && text.includes(phrase)) score *= 2;
      // Overview pages list everything, so the pages they point to come first.
      if (doc.type === "Page") score *= 0.4;
      const together = !!phrase && `${title}${keywords}${text}`.includes(phrase);
      const count = (/** @type {string} */ part) => text.split(part).length - 1;
      const mentions = phrase && text.includes(phrase)
        ? count(phrase)
        : Math.min(...forms.map((found) => found.reduce((sum, form) => sum + count(` ${form} `), 0)));
      return { ...doc, about, together, mentions, terms: result.terms, score };
    });
    // Once a full name or phrase is found, pages with its words scattered about are noise.
    if (hits.some((hit) => hit.together)) hits = hits.filter((hit) => hit.together || hit.about);
    hits.sort((a, b) => Number(b.about) - Number(a.about) || b.score - a.score);
    return { hits, exact };
  };
}

/**
 * The part of a page that best shows the match, split into plain and matched
 * pieces, plus the matched words as printed (for a link to that spot).
 * @param {SearchHit} hit
 * @param {string} query
 */
export function snippet(hit, query, length = 210) {
  const terms = new Set(hit.terms);
  // A page about the query is best introduced by its own summary.
  const source = hit.about && hit.description ? hit.description : hit.text;
  /** @type {{ start: number, end: number, term: string }[]} */
  const marks = [];
  for (const match of source.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)) {
    const term = words(match[0])[0];
    if (terms.has(term)) marks.push({ start: match.index, end: match.index + match[0].length, term });
  }
  if (!marks.length) return { parts: [{ text: hit.description, match: false }], quote: "" };
  if (hit.about) length = source.length;
  // Prefer the spot where the most different query words stand together.
  const wanted = Math.min(new Set(marks.map((mark) => mark.term)).size, words(query).length);
  let best = { from: 0, to: 0, score: -Infinity };
  for (let from = 0; from < marks.length; from++) {
    const seen = new Set();
    for (let to = from; to < Math.min(marks.length, from + 6); to++) {
      if (marks[to].end - marks[from].start > length) break;
      seen.add(marks[to].term);
      const span = marks[to].end - marks[from].start;
      const score = Math.min(seen.size, wanted) * 1000 - span;
      if (score > best.score) best = { from, to, score };
    }
  }
  const first = marks[best.from], last = marks[best.to];
  let start = hit.about ? 0 : Math.max(0, first.start - 70);
  if (start) start = source.indexOf(" ", start) + 1 || first.start;
  let end = Math.min(source.length, Math.max(last.end, start + length));
  if (end < source.length) end = Math.max(last.end, source.lastIndexOf(" ", end));
  const parts = [];
  let at = start;
  if (start) parts.push({ text: "… ", match: false });
  for (const mark of marks) {
    if (mark.start < start || mark.end > end) continue;
    if (mark.start > at) parts.push({ text: source.slice(at, mark.start), match: false });
    parts.push({ text: source.slice(mark.start, mark.end), match: true });
    at = mark.end;
  }
  parts.push({ text: source.slice(at, end) + (end < source.length ? " …" : ""), match: false });
  const together = last.end - first.start <= 80;
  return { parts, quote: source.slice(first.start, together ? last.end : first.end) };
}
