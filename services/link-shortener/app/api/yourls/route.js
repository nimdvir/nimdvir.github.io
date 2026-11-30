// YOURLS-compatible endpoint, so tools that speak the YOURLS API (such as the tmplat browser
// extension) can create short links here. Only `action=shorturl` is supported.
//
// Auth is YOURLS "advanced" mode: the client sends `timestamp` and `signature`, where
// signature = sha256(timestamp + token) (or md5 when `hash` is not given), so the token itself
// never travels. The token is YOURLS_SIGNATURE if set, otherwise the admin passcode.
// Signatures expire after 12 hours, like YOURLS.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { resolveAndCreate, SLUG_RULE } from "../../../lib/links";
import { listGroups } from "../../../lib/my-links";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AGE_SECONDS = 12 * 3600;

function reply(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const fail = (code, message, status) => reply({ status: "fail", code, message, statusCode: status }, status);

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function signatureValid(params) {
  const token = process.env.YOURLS_SIGNATURE || process.env.SHORTENER_ADMIN_SECRET || "";
  const timestamp = params.get("timestamp") || "";
  const signature = (params.get("signature") || "").toLowerCase();
  const hash = (params.get("hash") || "md5").toLowerCase();
  if (!token || !/^\d{1,12}$/.test(timestamp) || !signature) return false;
  if (!["md5", "sha1", "sha256", "sha512"].includes(hash)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false;
  const expected = createHash(hash).update(timestamp + token).digest("hex");
  return safeEqual(signature, expected);
}

// A readable name from the URL: the last path part, falling back to the site name.
function titleFromUrl(raw) {
  try {
    const url = new URL(raw);
    // Skip action words (".../edit") and opaque IDs (".../1aB2c3...") at the end of the path.
    const parts = url.pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p).replace(/\.[a-z0-9]{1,5}$/i, ""));
    const useful = parts.filter((p) => !/^(edit|view|preview|watch|index|home|default|d|u|\d+)$/i.test(p) && !/^[A-Za-z0-9_-]{20,}$/.test(p));
    const last = useful.pop() || "";
    const site = url.hostname.replace(/^www\./, "").split(".").slice(0, -1).join(" ");
    return { title: last.replace(/[-_+]+/g, " "), parent: site };
  } catch {
    return { title: "", parent: "" };
  }
}

async function handle(params, request) {
  if(params.get("action")==="list_topics"){
    const token=process.env.YOURLS_SIGNATURE||process.env.SHORTENER_ADMIN_SECRET||"";
    const timestamp=params.get("timestamp")||"";
    const signature=params.get("signature")||"";
    const expected=createHmac("sha256",token).update("list_topics:"+timestamp).digest("hex");
    if(!token||request.method!=="POST"||!/^\d{1,12}$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300||!safeEqual(signature,expected))return fail("error:auth","Fresh signed POST required",403);
    try{return reply({status:"success",topics:(await listGroups()).map(g=>g.name)});}catch{return fail("error:db","Could not load projects",500);}
  }
  if (!signatureValid(params)) return fail("error:auth", "Please log in", 403);
  if ((params.get("action") || "") !== "shorturl") return fail("error:action", "Unsupported action", 400);

  // tmplat can only send a URL, so its templates ask for a name by adding a marker to the end:
  //   ...#~name=<name>   use this name (e.g. kebab-cased selected text); empty means automatic
  //   ...#~random        a new link with a random name, even if the page already has one
  let destination = params.get("url") || "";
  let name = params.get("keyword") || "";
  let random = false;
  const marker = destination.match(/#~(?:name=([^#]*)|random)$/);
  if (marker) {
    destination = destination.slice(0, marker.index);
    if (marker[1] === undefined) random = true;
    else {
      let decoded = marker[1];
      try {
        decoded = decodeURIComponent(decoded);
      } catch {}
      name = decoded.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 48).replace(/[-_]+$/, "");
      if (name && !SLUG_RULE.test(name)) {
        return fail("error:keyword", "A short link name can only use a-z, 0-9, - and _", 400);
      }
    }
  }

  const { title, parent } = titleFromUrl(destination);
  let r;
  try {
    // shorturl is always https://dr.nimdvir.com/<name> (lib/public-origin.js), even via d.nimdvir.com.
    r = await resolveAndCreate({
      destination,
      // Paths are not accepted here; only web links.
      type: "url",
      name,
      // An empty title makes suggestSlug pick a random pair such as "sleepy-otter".
      // Otherwise it uses the title first, then the parent name if the title is generic.
      title: random ? "" : String(params.get("title")||title||parent).slice(0,160),
      topic: params.get("topic") || undefined,
      // A chosen or random name is a deliberate new link, even if the page already has one.
      alsoCreate: random || Boolean(name),
      createdVia: params.get("source")==="tab-dump" ? "tab-dump" : "tmplat",
    });
  } catch (error) {
    return fail("error:db", "Could not create the short link: " + error.message, 500);
  }

  // Like YOURLS with unique URLs: a destination that already has a short link gets that link back.
  if (r.status === "has-other") return reply({ status: "success", code: "", message: "Existing short link", shorturl: r.url, url: { url: destination } });
  if (r.status === "created" || r.status === "exists-same") {
    return reply({ status: "success", code: "", message: "Short link created", shorturl: r.url, url: { keyword: r.slug, url: destination } });
  }
  if (r.status === "taken") return fail("error:keyword", r.message, 400);
  return fail("error:url", r.message || "Invalid URL", 400);
}

export async function POST(request) {
  const type = request.headers.get("content-type") || "";
  const params = type.includes("application/json")
    ? new URLSearchParams(Object.entries(await request.json().catch(() => ({}))).map(([k, v]) => [k, String(v)]))
    : new URLSearchParams(await request.text());
  return handle(params, request);
}

export async function GET(request) {
  return handle(new URL(request.url).searchParams, request);
}
