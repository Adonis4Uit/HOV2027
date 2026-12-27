// Idea C (approved 22/12): the public page of the novelties (/whats-new), fed by the same list as Admin › What's new.
// Setting `client_news`: page on or off, how many, which ones the owner hides. Things for the staff never appear.
import { TILE_HREF } from "@/lib/page-look";
import type { SiteSettings } from "@/lib/settings";
import { NEWS, type NewsItem } from "@/lib/whats-new";

export type ClientNews = { on: boolean; count: number; hide: string[] };
export const CLIENT_NEWS_DEFAULT: ClientNews = { on: true, count: 24, hide: [] };
export function normalizeClientNews(v: unknown): ClientNews {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { on: o.on !== false, count: Math.max(6, Math.min(80, Math.round(Number(o.count) || 24))), hide: Array.isArray(o.hide) ? o.hide.filter((x): x is string => typeof x === "string").slice(0, 400) : [] };
}
/** Can clients see it at all? It needs a page that is not of the dashboard. */
export const forClients = (n: NewsItem) => n.area !== "admin" && !!n.page && !n.page.includes("…") && !n.page.startsWith("/admin");
/** The list of the public page: hidden ones, things switched off and pages of closed parts of the site left out. */
export function publicNews(s: SiteSettings): NewsItem[] {
  const off = new Set(s.clientNews.hide);
  const live = (n: NewsItem) => {
    const g = n.toggle;
    if (!s.shopEnabled && /^\/(shop|drops|checkout)/.test(n.page ?? "")) return false;
    if (!g) return true;
    if (g.set === "feature") return (s.features as unknown as Record<string, boolean>)[g.key] !== false;
    if (g.set === "plus") return (s.plus.tools as Record<string, boolean>)[g.key] !== false;
    if (g.set === "lab") return (s.lab as unknown as Record<string, unknown>)[g.key] !== false;
    if (g.set === "podcast") return !!s.podcast.on;
    return false; // offers that come and go have their own pages
  };
  return NEWS.filter((n) => forClients(n) && !off.has(n.id) && live(n)).slice(0, s.clientNews.count);
}

/** The text for clients: sentences about the dashboard («change it in the dashboard…») are for the staff only. */
const STAFF = /\b(pannell|dashboard|panel(u|em)?\b|admin|predefinit|back to default|domyśln)/i;
/** «The client sees…» is written for the team: a text like that stays in the dashboard. */
const ABOUT_HER = /klient(k|ce|ek|om)|\bthe clients?\b|\b(la|le|alla|alle|della|delle|dalla|una) client[ei]\b/i;
export function clientText(text: string): string {
  if (ABOUT_HER.test(text)) return "";
  const kept = text.split(/(?<=[.!?])\s+/).filter((x) => !STAFF.test(x));
  return kept.join(" ");
}
/** The words written for clients (the tiles of the site, Hub.t) when the page has them; otherwise what is left of the text of the dashboard. */
export function clientWords(n: NewsItem, lang: "pl" | "en" | "it", tiles: Record<string, { n?: string; d?: string }>): { t: string; x: string } {
  const page = n.page?.split(/[?#]/)[0], k = page && (Object.keys(TILE_HREF) as (keyof typeof TILE_HREF)[]).find((x) => TILE_HREF[x] === page), tile = k ? tiles[k] : undefined, own = n.toggle?.set === "feature" && k === n.toggle.key;
  const x = clientText(n.what[lang]);
  return { t: own && tile?.n ? tile.n : n.title[lang], x: own && tile?.d ? tile.d : x };
}
