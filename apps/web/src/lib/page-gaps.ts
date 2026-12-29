import "server-only";
/** H54: what this page is missing, seen from the database. What the browser can see by itself (description, pictures without words) is added there. */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Lg } from "./page-edit";
export type Gap = { k: "photo" | "photos" | "lang" | "text" | "size" | "measure" | "fabric" | "eur" | "cover" | "short"; x?: string; href: string };
const LG: Lg[] = ["pl", "en", "it"], has = (v: unknown) => typeof v === "string" && v.trim().length > 0;
export async function pageGaps(sb: SupabaseClient, path: string): Promise<Gap[]> {
  const s = path.split("/").filter(Boolean), out: Gap[] = [];
  if (s[0] === "shop" && s[1] && s.length === 2) {
    const { data: p } = await sb.from("products").select("id, images, size, measurements, fabric, price_eur, note, i18n, status").eq("slug", s[1]).maybeSingle(); if (!p) return out;
    const href = `/admin/products/${p.id}`, n = (p.images ?? []).length, i = (p.i18n ?? {}) as Partial<Record<Lg, { title?: string; note?: string }>>;
    if (!n) out.push({ k: "photo", href }); else if (n < 3) out.push({ k: "photos", x: String(n), href });
    if (!has(p.note)) out.push({ k: "text", href }); if (!has(p.size)) out.push({ k: "size", href }); if (!has(p.measurements)) out.push({ k: "measure", href }); if (!has(p.fabric)) out.push({ k: "fabric", href });
    const less = LG.filter((l) => !has(i[l]?.title)); if (less.length) out.push({ k: "lang", x: less.join(", ").toUpperCase(), href });
  }
  if (s[0] === "journal" && s[1] && s.length === 2) {
    const { data: a } = await sb.from("articles").select("id, cover, title, excerpt, body").eq("slug", s[1]).maybeSingle(); if (!a) return out;
    const href = `/admin/journal/${a.id}`, T = (o: unknown, l: Lg) => has((o as Record<string, string> | null)?.[l]);
    if (!has(a.cover)) out.push({ k: "cover", href });
    const less = LG.filter((l) => !T(a.title, l) || !T(a.body, l)); if (less.length) out.push({ k: "lang", x: less.join(", ").toUpperCase(), href });
    if (!LG.some((l) => T(a.excerpt, l))) out.push({ k: "short", href });
  }
  return out;
}
