// G50 (switch «monthNew»): the candidates of the monthly tour: what is new for clients in the last three months, once per page, open pages only.
import { APP_ITEMS } from "./app-catalog";
import { clientWords, forClients, publicNews } from "./client-news";
import type { SiteSettings } from "./settings";

export type Fresh = { id: string; topic: string; page: string; /** The page of the site, for its picture. */ site: string; t: string; x: string };
const TOPIC: [string, RegExp][] = [["tarot", /^\/(tarot|account\/tarot)/], ["numbers", /^\/(numerology|numbers)/], ["matrix", /^\/matrix/], ["venus", /^\/(venus|wardrobe|portrait|account\/(venus|closet))/], ["sky", /^\/(astrology|horoscope|icons)/], ["shop", /^\/(shop|auctions|drops|looks|trade-in)/], ["read", /^\/(journal|zine|podcast|help)/]];
export const topicOf = (p: string) => TOPIC.find(([, r]) => r.test(p))?.[0] ?? "house";
export function freshThings(s: SiteSettings, lang: "pl" | "en" | "it", tiles: Record<string, { n?: string; d?: string }>, app?: boolean): Fresh[] {
  const from = new Date(Date.now() - 92 * 864e5).toISOString().slice(0, 10), seen = new Set<string>(), out: Fresh[] = [];
  for (const n of publicNews({ ...s, clientNews: { ...s.clientNews, count: 600 } })) {
    if (n.date < from || !forClients(n)) continue;
    let page = n.page!.split(/[?#]/)[0]!; const site = page, topic = topicOf(page), w = clientWords(n, lang, tiles); if (!w.x) continue;
    if (app && !page.startsWith("/hovapp")) { const k = n.toggle?.set === "feature" ? n.toggle.key : "", a = k ? APP_ITEMS.find((x) => x.feature === k) : undefined; if (!a) continue; page = a.href; }
    if (!app && page.startsWith("/hovapp")) continue;
    if (page.includes("[") || page === "/" || page === "/hovapp" || seen.has(page)) continue; seen.add(page);
    out.push({ id: n.id, topic, page, site, t: w.t, x: w.x });
  }
  return out.slice(0, 160);
}
