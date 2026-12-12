// Preview only. Always authenticate before looking up a file or a redirect.
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if (!local && (url.protocol !== "https:" || url.hostname !== "nimdvir-com-preview.ndvir.workers.dev")) {
      return new Response(null, { status: 403, headers: privateHeaders });
    }
    const supplied = request.headers.get("Authorization") ?? "";
    const encode = new TextEncoder();
    const expected = env.PREVIEW_PASSWORD && /^[\x21-\x7e]{24,128}$/.test(env.PREVIEW_PASSWORD)
      ? "Basic " + btoa("nimdvir:" + env.PREVIEW_PASSWORD)
      : null;
    if (!expected || supplied.length !== expected.length || !/^[\x20-\x7e]+$/.test(supplied) ||
        !crypto.subtle.timingSafeEqual(encode.encode(supplied), encode.encode(expected))) {
      return new Response(null, {
        status: 401,
        headers: { ...privateHeaders, "WWW-Authenticate": 'Basic realm="Nim Dvir preview"' },
      });
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...privateHeaders, Allow: "GET, HEAD" } });
    }
    if (!env.ASSETS) return new Response(null, { status: 204, headers: privateHeaders });
    const clean = new Request(request);
    clean.headers.delete("Authorization");
    clean.headers.delete("Cookie");
    const asset = await env.ASSETS.fetch(clean);
    const result = new Response(asset.body, asset);
    const immutable = asset.headers.get("Cache-Control")?.includes("immutable");
    for (const [key, value] of Object.entries(privateHeaders)) result.headers.set(key, value);
    if (immutable && asset.status === 200) {
      result.headers.set("Cache-Control", "private, max-age=31536000, immutable");
    }
    return result;
  },
};
