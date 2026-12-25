/**
 * Where a client came from (C45, switch «saleSource»). Kept only in her browser («hov.from»), only after her yes to «Statistics»,
 * and attached to an order when she places one: the channel, the campaign, the first page and how many days she visited. No identifier.
 */
export type Touch = { /** channel, or the name of another site */ s: string; /** campaign */ c?: string; /** first page */ p?: string; /** day */ d: string };
export type OrderSource = { f: Touch; l: Touch; n: number; seen: string };
export const FROM_KEY = "hov.from";

const HOSTS: [RegExp, string][] = [
  [/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)duckduckgo\.com$/, "duckduckgo"], [/(^|\.)ecosia\.org$/, "ecosia"],
  [/(^|\.)(instagram\.com|ig\.me)$/, "instagram"], [/(^|\.)(facebook\.com|fb\.me|fb\.com|messenger\.com)$/, "facebook"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, "pinterest"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x"], [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp"], [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com)$/, "assistant"],
  [/(^|\.)(mail\.google\.com|outlook\.[a-z.]+|poczta\.[a-z.]+|mail\.yahoo\.com)$/, "letter"],
];
const UTM: Record<string, string> = { ig: "instagram", fb: "facebook", newsletter: "letter", email: "letter", mail: "letter", house_of_venus: "own" };

/** The channel of one address or host: known names, or the host itself. */
export function channelOf(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, "");
  const hit = HOSTS.filter(([re]) => re.test(h)).pop();
  return hit ? hit[1] : h.slice(0, 60);
}
/** What brought this visit; null = she typed the address, or came from the house itself. */
export function sourceOf(referrer: string, search: string, home: string): { s: string; c?: string } | null {
  const q = new URLSearchParams(search), u = (q.get("utm_source") ?? "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40), c = (q.get("utm_campaign") ?? q.get("utm_medium") ?? "").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 60) || undefined;
  if (u) return { s: UTM[u] ?? u, c };
  if (q.has("gclid")) return { s: "google", c: "ads" };
  if (q.has("fbclid") && !referrer) return { s: "facebook" };
  try { const h = new URL(referrer).host; return !h || h === home || /(^|\.)houseofvenus\.pl$/.test(h) ? null : { s: channelOf(h) }; } catch { return null; }
}

const DAYS = 90;
export function readSource(): OrderSource | null {
  try {
    const o = JSON.parse(localStorage.getItem(FROM_KEY) ?? "null") as OrderSource | null;
    return o?.f?.s && o.l?.s && Date.now() - Date.parse(o.seen) < DAYS * 864e5 ? o : null;
  } catch { return null; }
}
/** Once for every page load, after the yes to «Statistics». */
export function noteSource(path: string) {
  try {
    const d = new Date().toISOString().slice(0, 10), now = sourceOf(document.referrer, location.search, location.host), old = readSource();
    const t: Touch = { s: now?.s ?? "direct", ...(now?.c ? { c: now.c } : {}), p: path.slice(0, 120), d };
    const next: OrderSource = old ? { f: old.f, l: now ? t : old.l, n: old.n + (old.seen === d ? 0 : 1), seen: d } : { f: t, l: t, n: 1, seen: d };
    localStorage.setItem(FROM_KEY, JSON.stringify(next));
  } catch { /* private mode */ }
}

type L = Record<"pl" | "en" | "it", string>;
const l = (pl: string, en: string, it: string): L => ({ pl, en, it });
const NAMES: Record<string, L | string> = {
  google: "Google", bing: "Bing", duckduckgo: "DuckDuckGo", ecosia: "Ecosia", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", pinterest: "Pinterest", youtube: "YouTube", x: "X", whatsapp: "WhatsApp",
  assistant: l("Asystenci AI", "AI assistants", "Assistenti AI"), letter: l("List albo e-mail", "Letter or e-mail", "Lettera o e-mail"), direct: l("Wpisany adres", "Typed the address", "Indirizzo scritto a mano"), own: l("Link House of Venus", "House of Venus link", "Link di House of Venus"),
};
export const sourceName = (s: string, locale: string) => { const n = NAMES[s]; return typeof n === "string" ? n : n ? (n[locale as "it"] ?? n.en) : s; };
/** From the database: whatever was written there, made safe. */
export function cleanSource(v: unknown): OrderSource | null {
  const o = (v && typeof v === "object" ? v : {}) as Partial<OrderSource>, t = (x: unknown): Touch | null => { const y = (x ?? {}) as Partial<Touch>; return typeof y.s === "string" && y.s ? { s: y.s.slice(0, 60), c: typeof y.c === "string" ? y.c.slice(0, 60) : undefined, p: typeof y.p === "string" && y.p.startsWith("/") ? y.p.slice(0, 120) : undefined, d: typeof y.d === "string" ? y.d.slice(0, 10) : "" } : null; };
  const f = t(o.f), last = t(o.l);
  return f && last ? { f, l: last, n: Math.min(999, Math.max(1, Math.round(Number(o.n) || 1))), seen: "" } : null;
}
