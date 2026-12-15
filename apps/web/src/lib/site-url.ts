import type { NextRequest } from "next/server";

/** The public address of the house. Used when a request does not say where it came from. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://houseofvenus.pl").replace(/\/$/, "");

const PRIVATE = /^(0\.0\.0\.0|127\.|localhost|\[::1?\]|10\.|192\.168\.)/;

/**
 * The origin the visitor actually typed. Behind Hostinger's proxy `request.url` is the internal
 * address (http://0.0.0.0:3000), so redirects built from it lead nowhere: read the forwarded
 * host first, and fall back to the house domain for any internal address.
 */
export function publicOrigin(request: NextRequest | Request): string {
  const h = request.headers;
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0]!.trim();
  if (!host || PRIVATE.test(host)) {
    if (process.env.NODE_ENV !== "production" && host) return `http://${host}`;
    return SITE_URL;
  }
  const proto = (h.get("x-forwarded-proto") || "https").split(",")[0]!.trim();
  return `${proto === "http" && !host.startsWith("localhost") ? "https" : proto}://${host}`;
}

/** Only same-site paths with a locale, so a crafted link cannot send people elsewhere. */
export function safePath(raw: string | null | undefined, fallback = "/pl/account"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}
