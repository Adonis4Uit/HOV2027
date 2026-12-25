// The part of hov-links without the network: finding the links of a page, sorting what came back, guessing the right address.
export type Finding = { k: "dead" | "slow" | "heavy" | "out"; url: string; status?: number; ms?: number; kb?: number; from: { page: string; text: string }[]; guess?: string };
export const SITE = "https://houseofvenus.pl";
const LANG = /^\/(pl|en|it)(?=\/|$)/;
/** The address without site, language, question mark and hash: «/journal/x». Null when it is not one of our pages. */
export function pathOf(href: string): string | null {
  let h = href.trim().replace(/&amp;/g, "&");
  if (/^https?:\/\/(www\.)?houseofvenus\.pl/i.test(h)) h = h.replace(/^https?:\/\/(www\.)?houseofvenus\.pl/i, "") || "/";
  if (!h.startsWith("/") || h.startsWith("//")) return null;
  h = h.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/";
  return h.replace(LANG, "") || "/";
}
/** Addresses the walk never opens: the dashboard, what needs an account, downloads, addresses that do something. */
export const SKIP = /^\/(admin|account|login|register|logout|checkout|bag|api|_next|auth|forgot|reset|aistudio|continue|alert|gift|w)(\/|$)|\.(ics|pdf|xml|json|csv|zip)$/;
export function links(html: string): { href: string; text: string }[] {
  const o: { href: string; text: string }[] = [], main = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
  for (const m of main.matchAll(/<a\b[^>]*?\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) o.push({ href: m[1]!, text: m[2]!.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) });
  return o;
}
const far = (a: string, b: string) => {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1]! + 1, p[j]! + 1, p[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length]!;
};
/** The nearest page that exists: the same last word elsewhere, then a small slip of the pen, then the room it was in. */
export function guess(path: string, known: string[]): string {
  const last = path.split("/").pop()!;
  const same = known.filter((k) => k.split("/").pop() === last);
  if (last && same.length === 1) return same[0]!;
  const longer = last ? known.filter((k) => k.startsWith(`${path}-`)) : [];
  if (longer.length === 1) return longer[0]!;
  let best = "", n = Math.max(2, Math.floor(path.length / 6)) + 1;
  for (const k of known) if (Math.abs(k.length - path.length) < n) { const d = far(k, path); if (d < n) { n = d; best = k; } }
  if (best) return best;
  let up = path;
  while ((up = up.slice(0, up.lastIndexOf("/")))) if (known.includes(up)) return up;
  return "/";
}
