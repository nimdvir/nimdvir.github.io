(() => {
  const { measurementId, debug, crossDomain } = document.currentScript.dataset;
  // A production build can also be served on localhost or a preview hostname.
  if (!measurementId || (location.origin !== "https://nimdvir.com" && debug !== "true")) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  const gtag = window.gtag;
  gtag("js", new Date());
  if (crossDomain === "true") {
    gtag("set", "linker", { domains: ["nimdvir.com", "dimapub.com", "dbook.dimapub.com"] });
  }
  // One automatic page_view per static document. Omit visitor-supplied URLs,
  // including contact query strings and arbitrary paths served by the 404.
  gtag("config", measurementId, {
    page_location: document.querySelector('link[rel="canonical"]').href,
    page_referrer: document.referrer ? new URL(document.referrer).origin : "",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...(debug === "true" && { debug_mode: true }),
  });

  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "origin";
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
  document.head.append(script);

  // Match the profile itself, not its other pages (e.g. GitHub repositories).
  const profiles = new Map([
    ["linkedin.com/in/nimdvir", "linkedin"],
    ["scholar.google.com/citations", "google_scholar"],
    ["github.com/nimdvir", "github"],
    ["orcid.org/0000-0001-5462-3180", "orcid"],
    ["albany.edu/business/faculty/nim-dvir", "ualbany"],
  ]);

  // Only static categories leave this handler. Never forward link text,
  // email addresses, phone numbers, subjects, form values or raw URLs.
  function trackClick(event) {
    const link = event.target.closest?.("a[href], [data-cv-download], [data-copy-email]");
    if (!link) return;
    if (link.hasAttribute("data-cv-download") ||
        (location.pathname === "/cv/" && link.hasAttribute("download"))) {
      return gtag("event", "cv_download");
    }
    if (link.hasAttribute("data-copy-email") || link.hasAttribute("data-compose") ||
        link.protocol === "mailto:" || link.protocol === "tel:") {
      return gtag("event", "contact_or_speaking_click");
    }
    if (!["https:", "http:"].includes(link.protocol)) return;
    const host = link.hostname.replace(/^www\./, "");
    const path = link.pathname.replace(/\/$/, "");
    const local = link.origin === location.origin || host === "nimdvir.com";
    if (local && ["/contact", "/speaking"].includes(path)) {
      return gtag("event", "contact_or_speaking_click");
    }
    if (host === "jdb.dimapub.com" || (host === "dimapub.com" && path === "/jeffreydb") ||
        (local && path === "/research/jeffreydb")) {
      return gtag("event", "jeffreydb_click");
    }
    if (host === "dbook.dimapub.com" || host === "dimapub.com") {
      return gtag("event", "book_cta_click");
    }
    const profile = profiles.get(host + path);
    if (profile && (profile !== "google_scholar" ||
        new URL(link.href).searchParams.get("user") === "vzFELz4AAAAJ")) {
      gtag("event", "outbound_profile_click", { profile });
    }
  }
  document.addEventListener("click", trackClick, true);
})();
