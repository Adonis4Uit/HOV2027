/** Admin › Texts › To review (idea B46, switch «staleTexts»): what each row of stale_texts() is called, how it reads now and where it is changed. */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PieceI18n } from "./piece-i18n";

export type Lg3 = "pl" | "en" | "it";
export type StaleRow = { tbl: string; row_key: string; field: string; lang: Lg3; since: string; newer: Lg3 };
export type StaleItem = StaleRow & { name: string; /** The text as it is now in the language that was changed, and in the one left behind. */ fresh: string; old: string; href: string };

const S = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
/** Text without marks, for a line of preview: pages and articles are HTML or Markdown. */
export const plain = (v: unknown): string => {
  const s = typeof v === "string" ? v : v && typeof v === "object" ? Object.values(v as object).filter((x) => typeof x === "string").join(" ") : S(v);
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/[#*_>`]+/g, "").replace(/\s+/g, " ").trim();
};
/** The first place where two texts part (the change is seldom in the first words). */
export function around(a: string, max = 180): string { return a.length > max ? `${a.slice(0, max).replace(/\s+\S*$/, "")}…` : a; }
const at = (o: unknown, k: string) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined);

const uuid = /^[0-9a-f-]{36}$/;
export async function staleItems(sb: SupabaseClient, rows: StaleRow[], base: Record<Lg3, Record<string, string>>): Promise<StaleItem[]> {
  const keys = (t: string) => [...new Set(rows.filter((r) => r.tbl === t).map((r) => r.row_key))];
  const get = async (t: string, col: string, cols: string) => { const k = keys(t).filter((x) => col !== "id" || uuid.test(x)); if (!k.length) return new Map<string, Record<string, unknown>[]>(); const { data } = await sb.from(t).select(cols).in(col, k.slice(0, 300)); const m = new Map<string, Record<string, unknown>[]>(); for (const r of (data ?? []) as unknown as Record<string, unknown>[]) m.set(S(r[col]), [...(m.get(S(r[col])) ?? []), r]); return m; };
  const [arts, cont, pages, cats, msgs, prods] = await Promise.all([get("articles", "id", "id, title, excerpt, body"), get("site_content", "key", "key, value"), get("site_pages", "slug", "slug, title, body"), get("product_categories", "slug", "slug, name"), get("site_messages", "key", "key, locale, value"), get("products", "id", "id, title, note, condition, i18n")]);
  const from: Record<string, Map<string, Record<string, unknown>[]>> = { articles: arts, site_content: cont, site_pages: pages, product_categories: cats, site_messages: msgs, products: prods };
  const read = (r: StaleRow, l: Lg3): string => {
    const x = from[r.tbl]?.get(r.row_key);
    if (r.tbl === "site_messages") return plain(x?.find((m) => m.locale === l)?.value ?? base[l][r.row_key]);
    if (!x?.[0]) return "";
    if (r.tbl === "products") { const p = x[0], i = p.i18n as PieceI18n | null, v = (i?.lang ?? "en") === l ? p : (i?.[l] as Record<string, unknown> | undefined); return plain([v?.title, v?.note, v?.condition].filter(Boolean).join(". ")); }
    return plain(at(x[0][r.field], l));
  };
  const name = (r: StaleRow): string => {
    const x = from[r.tbl]?.get(r.row_key)?.[0];
    if (r.tbl === "products") return S(x?.title);
    if (r.tbl === "articles" || r.tbl === "site_pages") return plain(at(x?.title, r.newer) ?? at(x?.title, r.lang)) || r.row_key;
    if (r.tbl === "product_categories") return plain(at(x?.name, r.newer)) || r.row_key;
    if (r.tbl === "site_content") return plain(at(at(x?.value, r.newer), "name") ?? at(at(x?.value, r.newer), "title")) || r.row_key;
    return r.row_key;
  };
  const href = (r: StaleRow): string => {
    const q = encodeURIComponent(r.row_key);
    if (r.tbl === "articles") return `/admin/journal/${q}`;
    if (r.tbl === "products") return `/admin/products/${q}`;
    if (r.tbl === "site_pages") return r.row_key.startsWith("legal-") ? "/admin/legal" : `/admin/pages`;
    if (r.tbl === "product_categories") return "/admin/categories";
    if (r.tbl === "site_content") return /^(tarot|number)\./.test(r.row_key) ? "/admin/oracle" : r.row_key.startsWith("energy.") ? "/admin/oracle" : "/admin/astro";
    return `/admin/content?q=${q}`;
  };
  // A row whose text is gone (a deleted article) has nothing to review.
  return rows.map((r) => ({ ...r, name: name(r), fresh: around(read(r, r.newer)), old: around(read(r, r.lang)), href: href(r) })).filter((r) => r.name && r.fresh);
}

/** Under the title of the page (read on the server). */
export const STALE_LEAD: Record<Lg3, string> = {
  pl: "Zmieniono tekst w jednym języku, a pozostałe zostały po staremu. Popraw tłumaczenie albo powiedz, że jest dobre: wtedy znika z listy.",
  en: "A text was changed in one language and the others stayed as they were. Correct the translation, or say it is fine: then it leaves the list.",
  it: "Un testo è cambiato in una lingua e le altre sono rimaste come prima. Correggi la traduzione, oppure di' che va bene: allora esce dall'elenco.",
};
