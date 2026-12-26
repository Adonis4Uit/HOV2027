import "server-only";
/** Correct on the page (F12): from the words, the picture or the address that an administrator touches on the site to what holds them in the dashboard. */
import type { SupabaseClient } from "@supabase/supabase-js";
import en from "../../messages/en.json";
import it from "../../messages/it.json";
import pl from "../../messages/pl.json";
import { getDrafts } from "./drafts";
import { FEATURE_DEFS } from "./features";
import { INTERACTIVE, splits } from "./interactive";
import { offId, PLACE_BY_ID, placesAt, type PlaceSet, switchOf } from "./places";
import { getSettings } from "./settings";
import { getMediaOverrides, MEDIA_SLOTS } from "./site-media";
import index from "./text-index.json";
import { KIND_NAME, kindOf, partLine } from "./text-kind";
import { textWhere } from "./text-where";

export type Lg = "pl" | "en" | "it";
type Tree = { [k: string]: string | Tree };
export type TextFound = { key: string; kind: string; where: string; base: Record<Lg, string>; now: Record<Lg, string>; sure: boolean };
export type PartRow = { id: string; set: "feature" | "plus" | "lab" | "section" | "home"; key: string; name: string; what: string; on: boolean; /** On in general but off only here. */ hereOff: boolean; /** The place where it can be off alone; empty when it is only general. */ place: string; more: number; page: boolean };
export type SlotRow = { key: string; group: string; url: string; original: string; own: boolean };

const flat = (t: Tree, p = "", out: Record<string, string> = {}) => { for (const [k, v] of Object.entries(t)) if (typeof v === "string") out[p + k] = v; else flat(v, `${p}${k}.`, out); return out; };
let kept: Record<Lg, Record<string, string>> | null = null;
const base = () => (kept ??= { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) });
const plain = (s: string) => s.replace(/<\/?[\w]+\s*\/?>/g, "").replace(/\u00a0/g, " ").replace(/''/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const HOLE = "\u0001";
/** The text with every {…} (also the long ones of the plurals) turned into a hole. */
function holes(s: string): string { let out = "", d = 0; for (const c of s) { if (c === "{") { if (!d) out += HOLE; d++; } else if (c === "}") d = Math.max(0, d - 1); else if (!d) out += c; } return plain(out); }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const NS = (index as unknown as { ns: Record<string, string[]> }).ns;
const routeRe = new Map<string, RegExp>();
const onPath = (ns: string, path: string) => (NS[ns] ?? []).some((r) => { if (r === "*") return true; let re = routeRe.get(r); if (!re) { re = new RegExp(`^${r.replace(/\[[^\]]+\]/g, "[^/]+")}$`); routeRe.set(r, re); } return re.test(path); });

export async function findText(sb: SupabaseClient, raw: string, lang: Lg, path: string): Promise<TextFound[]> {
  const t = plain(raw); if (t.length < 2) return [];
  const b = base(), edits: Record<Lg, Record<string, string>> = { pl: {}, en: {}, it: {} };
  for (let from = 0; ; from += 1000) { const { data } = await sb.from("site_messages").select("locale, key, value").order("key").range(from, from + 999); for (const r of data ?? []) if (r.locale in edits) edits[r.locale as Lg][r.key as string] = r.value as string; if ((data?.length ?? 0) < 1000) break; }
  for (const [l, o] of Object.entries((await getDrafts())?.text ?? {})) for (const [k, v] of Object.entries(o)) if (l in edits) { if (v) edits[l as Lg][k] = v as string; else delete edits[l as Lg][k]; }
  const hits: { key: string; s: number }[] = [];
  for (const [key, was] of Object.entries(b[lang])) {
    const v = edits[lang][key] ?? was; let s = 0;
    if (!v.includes("{")) { const p = plain(v); if (p === t) s = 30; else if (p.length >= 12 && t.includes(p)) s = 8 + Math.min(8, (p.length / t.length) * 8); else if (t.length >= 18 && p.includes(t)) s = 7 + Math.min(7, (t.length / p.length) * 7); }
    else { const h = holes(v), solid = h.replaceAll(HOLE, "").trim(); if (solid.length >= 3) { try { if (new RegExp(`^${esc(h).replaceAll(HOLE, ".{0,160}?")}$`, "u").test(t)) s = 16 + Math.min(10, (solid.length / t.length) * 10); } catch { /* an odd text */ } } }
    if (!s) continue;
    const n = key.split(".")[0]!; if (onPath(n, path)) s += NS[n]?.includes("*") ? 10 : 12;
    hits.push({ key, s });
  }
  const top = hits.sort((x, y) => y.s - x.s).slice(0, 6).filter((h) => h.s >= Math.max(9, hits[0]!.s - 14)), where = textWhere(lang);
  return top.map(({ key, s }) => {
    const bs = { pl: b.pl[key] ?? "", en: b.en[key] ?? "", it: b.it[key] ?? "" }, now = { pl: edits.pl[key] ?? bs.pl, en: edits.en[key] ?? bs.en, it: edits.it[key] ?? bs.it };
    return { key, kind: KIND_NAME[kindOf(key, bs[lang])][lang], where: partLine(key, bs[lang], lang, (k) => b[lang][k], where[key.split(".")[0]!]), base: bs, now, sure: s >= 28 };
  });
}

export async function pageSlots(sb: SupabaseClient): Promise<{ slots: SlotRow[]; custom: boolean }> {
  const [o, { data }, { data: def }] = await Promise.all([getMediaOverrides(), sb.from("site_media").select("key"), sb.from("site_settings").select("value").eq("key", "media_defaults").maybeSingle()]), own = new Set((data ?? []).map((r) => r.key as string));
  const src = (x: unknown) => (typeof x === "string" ? x : String((x as { src?: string } | null)?.src ?? ""));
  return { slots: MEDIA_SLOTS.map((s) => ({ key: s.key, group: s.group, url: o[s.key] || src(s.modern) || src(s.original), original: src(s.original), own: own.has(s.key) })), custom: (def?.value as { custom?: boolean } | null)?.custom !== false };
}

/** Everything that can be switched off on this page, with its state. */
export async function pageParts(path: string, lang: Lg): Promise<{ place: string; name: string; parts: PartRow[] }> {
  const st = await getSettings(), places = placesAt(path), place = places[0] ?? "", off = st.placeOff;
  const on = (set: PartRow["set"], key: string) => (set === "feature" ? (st.features as Record<string, boolean | undefined>)[key] !== false : set === "plus" ? (st.plus.tools as Record<string, boolean | undefined>)[key] !== false : set === "lab" ? (st.lab as unknown as Record<string, unknown>)[key] !== false : set === "section" ? (st.sections as Record<string, boolean | undefined>)[key] !== false : st.home.find((b) => b.key === key)?.visible !== false);
  const parts: PartRow[] = [], seen = new Set<string>();
  const own = switchOf(path), d = own ? FEATURE_DEFS.find((f) => f.key === own) : null;
  if (d) { seen.add(`feature:${d.key}`); parts.push({ id: `page-${d.key}`, set: "feature", key: d.key, name: d.label[lang], what: d.hint[lang], on: on("feature", d.key), hereOff: false, place: "", more: 0, page: true }); }
  for (const x of INTERACTIVE) {
    if (x.toggle.set === "none") continue;
    const at = x.spots.find((s) => places.includes(s.place as never)), id = `${x.toggle.set}:${x.toggle.key}`; if (!at || seen.has(id)) continue; seen.add(id);
    const alone = splits(x);
    parts.push({ id: x.id, set: x.toggle.set, key: x.toggle.key, name: x.title[lang], what: x.what[lang], on: on(x.toggle.set, x.toggle.key), hereOff: alone && off.includes(offId(x.toggle.set as PlaceSet, x.toggle.key, at.place)), place: alone ? at.place : "", more: x.spots.length - 1, page: false });
  }
  return { place, name: PLACE_BY_ID.get(place)?.name[lang] ?? "", parts };
}

/** The exact page of the dashboard for what one is looking at. */
export async function pageLinks(sb: SupabaseClient, path: string): Promise<{ k: string; href: string; x?: string }[]> {
  const out: { k: string; href: string; x?: string }[] = [], s = path.split("/").filter(Boolean), id = async (t: "products" | "articles", slug: string) => ((await sb.from(t).select("id").eq("slug", slug).maybeSingle()).data as { id?: string } | null)?.id;
  if (path === "/") out.push({ k: "home", href: "/admin/site" });
  if (s[0] === "shop" && s[1] && s.length === 2) { const p = await id("products", s[1]); if (p) out.push({ k: "piece", href: `/admin/products/${p}` }); }
  if (s[0] === "journal" && s[1] && s.length === 2) { const a = await id("articles", s[1]); if (a) out.push({ k: "article", href: `/admin/journal/${a}` }); }
  if (s[0] === "tarot" || s[0] === "matrix" || s[0] === "numerology" || s[0] === "astrology" || /^(venus|calculator)/.test(s[0] ?? "")) out.push({ k: "oracle", href: s[0] === "tarot" ? "/admin/astro/tarot" : s[0] === "matrix" || s[0] === "numerology" ? "/admin/astro/numerology" : "/admin/astro/astrology" });
  if (s[0] === "hovapp") out.push({ k: "app", href: "/admin/hovapp" });
  const ns = Object.entries(NS).filter(([, r]) => !r.includes("*") && r.length <= 3 && r.some((x) => new RegExp(`^${x.replace(/\[[^\]]+\]/g, "[^/]+")}$`).test(path))).map(([n]) => n).slice(0, 2);
  for (const n of ns) out.push({ k: "texts", href: `/admin/content?ns=${encodeURIComponent(n)}`, x: n });
  return [...out, { k: "media", href: "/admin/media" }, { k: "menus", href: "/admin/menus" }, { k: "seo", href: "/admin/sitemap" }, { k: "look", href: "/admin/theme" }];
}
