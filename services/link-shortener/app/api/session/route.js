import { passcodeMatches } from "../../../lib/oauth";
import { clearedCookie, sameOrigin, sessionCookie } from "../../../lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reply = (data, status, cookie) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store", ...(cookie ? { "Set-Cookie": cookie } : {}) } });

// Sign in: the passcode once, then a cookie.
export async function POST(request) {
  if (!sameOrigin(request)) return reply({ error: "Open My Links to sign in." }, 403);
  const body = await request.json().catch(() => ({}));
  if (!passcodeMatches(body?.passcode)) return reply({ error: "That passcode is not right." }, 401);
  return reply({ ok: true }, 200, sessionCookie());
}

// Lock: sign this device out.
export async function DELETE(request) {
  if (!sameOrigin(request)) return reply({ error: "Open My Links to sign out." }, 403);
  return reply({ ok: true }, 200, clearedCookie());
}
