/**
 * Pieces that stand still in the window (idea 48 of N48, switch «stillPieces»): who looks at them, who puts a heart on them, and what is
 * worth trying first. The numbers come from the database (piece_interest: views of who accepted the statistics, hearts, «tell me» alerts).
 */
import { fabricOf } from "./fabrics";

export type Interest = { product_id: string; views: number; views_all: number; hearts: number; alerts: number };
export type StillTip = "photo" | "photos" | "price" | "sale" | "front" | "measures" | "words" | "story" | "langs" | "warm" | "cold";
export type StillPiece = { id: string; slug: string; title: string; image: string | null; price: number; onSale: boolean; days: number; views: number; hearts: number; alerts: number; tips: StillTip[]; /** The price to try, when the price is the point. */ tryPrice: number | null; still: boolean };
export type StillRow = { id: string; slug: string; title: string; images: string[] | null; price: number | string; sale_price: number | string | null; sale_ends_at: string | null; sale_starts_at: string | null; status: string; fabric: string | null; note: string | null; measurements: string | null; story: unknown; created_at: string | null };

/** Too new to be judged. */
export const STILL_DAYS = 14;
const LIGHT = ["linen", "cotton"], WARM = ["wool", "cashmere", "fur", "velvet"];
const roundPrice = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);

export function stillPieces(rows: StillRow[], seen: Interest[], missing: (r: StillRow) => boolean, now = new Date()): StillPiece[] {
  const of = new Map(seen.map((x) => [x.product_id, x])), list = rows.filter((r) => r.status === "available").map((r) => {
    const s = of.get(r.id), views = Number(s?.views ?? 0), hearts = Number(s?.hearts ?? 0), alerts = Number(s?.alerts ?? 0), price = Number(r.price);
    const t = now.getTime(), onSale = r.sale_price != null && Number(r.sale_price) < price && (!r.sale_ends_at || Date.parse(r.sale_ends_at) > t) && (!r.sale_starts_at || Date.parse(r.sale_starts_at) <= t);
    return { r, views, hearts, alerts, price, onSale, days: r.created_at ? Math.max(0, Math.floor((t - Date.parse(r.created_at)) / 86400e3)) : 0 };
  });
  // «Few looks» is measured against the other pieces, so it holds for a quiet site and for a busy one.
  const mid = [...list].map((x) => x.views).sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0, m = now.getMonth(), cold = m >= 9 || m <= 1, hot = m >= 4 && m <= 7;
  return list.map(({ r, views, hearts, alerts, price, onSale, days }) => {
    const pics = r.images?.length ?? 0, fab = fabricOf(r.fabric), tips: StillTip[] = [], few = views < Math.max(3, mid * 0.6), liked = hearts + alerts > 0;
    if (!pics) tips.push("photo");
    if (!few && !liked && !onSale) tips.push("price");
    if (!few && liked && !onSale && days > 30) tips.push("sale");
    if (pics && pics < 3) tips.push("photos");
    if (few) tips.push("front");
    if (fab && LIGHT.includes(fab) && cold) tips.push("warm"); if (fab && WARM.includes(fab) && hot) tips.push("cold");
    if (!String(r.measurements ?? "").trim()) tips.push("measures");
    if (String(r.note ?? "").trim().length < 120) tips.push("words");
    const st = r.story as { intro?: string; timeline?: unknown[] } | null; if (!st?.intro?.trim() && !st?.timeline?.length) tips.push("story");
    if (missing(r)) tips.push("langs");
    const cut = tips.includes("price") ? (days > 60 ? 0.15 : 0.1) : tips.includes("sale") ? 0.1 : 0;
    return { id: r.id, slug: r.slug, title: r.title, image: r.images?.[0] ?? null, price, onSale, days, views, hearts, alerts, tips: tips.slice(0, 4), tryPrice: cut ? roundPrice(price * (1 - cut)) : null, still: days >= STILL_DAYS && !liked && (few || views >= 10) };
  }).sort((a, b) => Number(b.still) - Number(a.still) || a.views + a.hearts * 8 + a.alerts * 5 - (b.views + b.hearts * 8 + b.alerts * 5) || b.days - a.days);
}
