import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createSearch, snippet } from "../src/scripts/search-core.mjs";

// Runs against the built site: npm run build comes first.
const docs = JSON.parse(readFileSync(new URL("../dist/search-index.json", import.meta.url), "utf8"));
const search = createSearch(docs);
const urls = (query) => search(query).hits.map((hit) => hit.url);
const gaga = "/articles/lady-gaga/";

test("a name puts its own interview first, then the pages that mention it", () => {
  const { hits, exact } = search("lady gaga");
  assert.equal(exact, true);
  assert.equal(hits[0].url, gaga);
  assert.equal(hits[0].about, true);
  assert.equal(hits[0].title, "Lady Gaga: Gaga Show");
  const mentions = hits.filter((hit) => !hit.about);
  assert.ok(mentions.some((hit) => hit.url === "/articles/new-york-drag-queens/"));
  assert.ok(hits.findLastIndex((hit) => hit.about) < hits.findIndex((hit) => !hit.about));
});

test("misspelled, partial, unaccented and Hebrew names still work", () => {
  for (const query of ["lady gagga", "laddy gaga", "ladi gagaa", "LADY GAGA", "lady gag", "gaga"]) {
    assert.equal(urls(query)[0], gaga, query);
  }
  assert.equal(search("lady gagga").exact, false);
  assert.equal(search("lady gagga").hits.filter((hit) => hit.about).length, 1);
  assert.equal(urls("ryan goslin")[0], "/articles/ryan-gosling/");
  assert.equal(urls("julia luis dreyfus")[0], "/articles/julia-louis-dreyfus/");
  assert.equal(urls("גאגא")[0], gaga);
});

test("a search for an interview's subject starts with a piece about that person", () => {
  const wrong = [];
  const about = (doc, name) => doc.keywords.toLowerCase().includes(name);
  for (const doc of docs.filter((d) => d.type === "Journalism")) {
    const slug = doc.url.split("/")[2].replaceAll("-", " ");
    if (!about(doc, slug)) continue;
    const first = search(slug).hits[0];
    if (!about(first, slug)) wrong.push(`${slug}: ${first.url}`);
  }
  assert.deepEqual(wrong, []);
});

test("research and tools are found, and nonsense isn't", () => {
  assert.equal(urls("jeffreydb")[0], "/research/jeffreydb/");
  assert.equal(urls("information engagement")[0].split("/")[1], "research");
  assert.deepEqual(urls("qzxwvkjp"), []);
  assert.deepEqual(urls("  "), []);
});

test("the snippet shows and marks the mention", () => {
  const hit = search("lady gaga").hits.find((h) => h.url === "/articles/new-york-drag-queens/");
  const { parts, quote } = snippet(hit, "lady gaga");
  assert.ok(parts.some((part) => part.match && part.text === "Gaga"));
  assert.match(quote, /^Lady Gaga/i);
});
