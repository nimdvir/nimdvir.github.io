import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// Exercise the shipped code without a browser or any Google requests.
const source = readFileSync(new URL("../public/js/analytics.js", import.meta.url), "utf8");
const canonical = "https://nimdvir.com/contact/";
function load(url, options = {}) {
  const window = {};
  const scripts = [];
  let handler;
  const document = {
    currentScript: { dataset: { measurementId: "stream", ...options } },
    referrer: "https://ref.example/path?secret=private",
    querySelector: () => ({ href: canonical }),
    createElement: () => ({}),
    head: { append: script => scripts.push(script) },
    addEventListener: (name, fn) => { if (name === "click") handler = fn; },
  };
  runInNewContext(source, { window, document, location: new URL(url), URL });
  function click(href, ...attrs) {
    const link = new URL(href, url);
    link.hasAttribute = name => attrs.includes(name);
    handler({ target: { closest: () => link } });
  }
  // gtag queues arguments objects. Convert them to arrays in this test's realm.
  const commands = () => JSON.parse(JSON.stringify(window.dataLayer || [])).map(Object.values);
  return { scripts, click, commands };
}

test("GA requires a stream and the production origin, except explicit debug", () => {
  for (const url of ["http://localhost:4321/", "https://preview.workers.dev/", "https://nimdvir.com.example/"]) {
    assert.equal(load(url).scripts.length, 0);
  }
  assert.equal(load(canonical, { measurementId: "" }).scripts.length, 0);
  const debug = load("http://localhost:4321/", { debug: "true", crossDomain: "true" });
  assert.equal(debug.scripts.length, 1);
  assert.equal(debug.scripts[0].async, true);
  assert.deepEqual(debug.commands()[1], ["set", "linker", {
    domains: ["nimdvir.com", "dimapub.com", "dbook.dimapub.com"],
  }]);
  assert.equal(debug.commands()[2][2].debug_mode, true);
});

test("one static page view and distinct clicks without passing visitor data", () => {
  const { click, commands } = load(canonical + "?topic=private");
  assert.deepEqual(commands().map(c => c[0]), ["js", "config"]);
  assert.equal(commands()[1][2].page_location, canonical);
  assert.equal(commands()[1][2].page_referrer, "https://ref.example");
  assert.equal(commands()[1][2].debug_mode, undefined);
  click("/cv/");
  click("https://github.com/nimdvir/cce-2026");
  click("https://dimapub.com.example/jeffreydb");
  click("https://scholar.google.com/citations?user=private");
  assert.equal(commands().length, 2);
  click("/cv/", "data-cv-download");
  click("https://dbook.dimapub.com/");
  click("https://dimapub.com/books/");
  click("https://dimapub.com/jeffreydb/?name=private");
  click("https://jdb.dimapub.com/");
  click("mailto:private@example.org?subject=private");
  click("/speaking/");
  click("/contact/?topic=private");
  click("https://www.linkedin.com/in/nimdvir/?query=private");
  click("https://scholar.google.com/citations?user=vzFELz4AAAAJ&hl=en");
  click("https://github.com/nimdvir");
  click("https://orcid.org/0000-0001-5462-3180");
  click("https://www.albany.edu/business/faculty/nim-dvir");
  const events = commands().slice(2);
  assert.deepEqual(events.map(c => c[1]), [
    "cv_download", "book_cta_click", "book_cta_click", "jeffreydb_click", "jeffreydb_click",
    ...Array(3).fill("contact_or_speaking_click"), ...Array(5).fill("outbound_profile_click"),
  ]);
  assert.deepEqual(events.slice(-5).map(c => c[2].profile), ["linkedin", "google_scholar", "github", "orcid", "ualbany"]);
  assert.doesNotMatch(JSON.stringify(commands()), /private/);
});
