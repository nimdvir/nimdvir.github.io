import { createHmac, timingSafeEqual } from "node:crypto";

// Staying signed in to My Links. Signing in with the passcode sets one long-lived cookie that page scripts cannot
// read, so the passcode itself is never kept in the browser. The cookie is signed with a key made from the passcode:
// changing SHORTENER_ADMIN_SECRET signs every device out. "__Host-" ties it to this exact address.
export const COOKIE = "__Host-my-links";
const DAYS = 180;
const DAY = 24 * 60 * 60;

function sign(expires) {
  const secret = process.env.SHORTENER_ADMIN_SECRET || "";
  if (!secret) return null;
  return createHmac("sha256", secret).update("my-links-session-v1." + expires).digest();
}

function cookieValue(request) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === COOKIE) return part.slice(at + 1).trim();
  }
  return "";
}

// Seconds left in the sign-in, or 0.
export function sessionLeft(request) {
  const match = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(cookieValue(request));
  const expected = match && sign(match[1]);
  if (!expected) return 0;
  const given = Buffer.from(match[2], "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 0;
  return Math.max(0, Number(match[1]) - Math.floor(Date.now() / 1000));
}

// A change must come from this site's own pages: another site can make the browser send the cookie, not this header.
export function sameOrigin(request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  try {
    return new URL(request.headers.get("origin") || "").host === host;
  } catch {
    return false;
  }
}

export function hasSession(request) {
  if (request.method !== "GET" && request.method !== "HEAD" && !sameOrigin(request)) return false;
  return sessionLeft(request) > 0;
}

const attributes = (age) => `Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;

export function sessionCookie() {
  const expires = String(Math.floor(Date.now() / 1000) + DAYS * DAY);
  return `${COOKIE}=${expires}.${sign(expires).toString("base64url")}; ${attributes(DAYS * DAY)}`;
}

export const clearedCookie = () => `${COOKIE}=; ${attributes(0)}`;

// Used at least once every six months, the sign-in never runs out.
export function renewal(request) {
  const left = sessionLeft(request);
  return left > 0 && left < (DAYS - 7) * DAY ? { "Set-Cookie": sessionCookie() } : {};
}
