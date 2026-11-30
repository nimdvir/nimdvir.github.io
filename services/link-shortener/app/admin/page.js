import { redirect } from "next/navigation";

// Keep bookmarklets, existing Chrome extensions, and older dashboard links working.
// All link management now lives on the single My Links page.
export default async function LegacyLinkAdmin({ searchParams }) {
  const incoming = await searchParams;
  const params = new URLSearchParams();
  for (const key of ["url", "title", "slug", "topic"]) {
    const value = incoming?.[key];
    if (typeof value === "string" && value) params.set(key, value);
  }
  const query = params.toString();
  redirect("/my-links" + (query ? "?" + query : "") + "#short-links");
}
