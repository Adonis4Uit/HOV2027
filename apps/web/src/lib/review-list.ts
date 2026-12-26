import "server-only";
/** The translator's list (F13): the texts of the site nobody has read again in a language, the most seen first. */
import type { SupabaseClient } from "@supabase/supabase-js";
import en from "../../messages/en.json";
import it from "../../messages/it.json";
import pl from "../../messages/pl.json";
import index from "./text-index.json";
import { partLine } from "./text-kind";
import { textMark } from "./text-mark";
import { textWhere } from "./text-where";

export type Lg = "pl" | "en" | "it";
export type ReviewItem = { key: string; where: string; from: string; text: string; seen: number; link: string; mark: string };
export type ReviewData = { items: ReviewItem[]; left: number; done: number; pages: { id: string; name: string; n: number }[] };
type Tree = { [k: string]: string | Tree };
const flat = (t: Tree, p = "", out: Record<string, string> = {}) => { for (const [k, v] of Object.entries(t)) if (typeof v === "string") out[p + k] = v; else flat(v, `${p}${k}.`, out); return out; };
let kept: Record<Lg, Record<string, string>> | null = null;
const base = () => (kept ??= { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) });
const NS = (index as unknown as { ns: Record<string, string[]> }).ns;
async function all<X>(q: (a: number, b: number) => PromiseLike<{ data: unknown }>): Promise<X[]> { const out: X[] = []; for (let i = 0; i < 40; i++) { const { data } = await q(i * 1000, i * 1000 + 999), d = (data ?? []) as X[]; out.push(...d); if (d.length < 1000) break; } return out; }

export async function reviewList(sb: SupabaseClient, lang: Lg, ui: Lg, ns: string, take: number): Promise<ReviewData> {
  const from: Lg = lang === "pl" ? (ui === "pl" ? "en" : ui) : ui === lang ? "pl" : ui, b = base(), since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const [edits, ticks, stats] = await Promise.all([
    all<{ locale: string; key: string; value: string }>((x, y) => sb.from("site_messages").select("locale, key, value").order("key").order("locale").range(x, y)),
    all<{ key: string; mark: string }>((x, y) => sb.from("text_reviews").select("key, mark").eq("lang", lang).order("key").range(x, y)),
    all<{ key: string; n: number }>((x, y) => sb.from("site_stats").select("key, n").eq("kind", "path").gte("day", since).order("day").order("key").range(x, y)),
  ]);
  const own: Record<string, string> = {}, src: Record<string, string> = {}; for (const e of edits) { if (e.locale === lang) own[e.key] = e.value; if (e.locale === from) src[e.key] = e.value; }
  // Visits by page, without the language; a page of the app repeats the texts of the site and counts too.
  const seen: Record<string, number> = {}; let total = 0; for (const s of stats) { const p = s.key.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/"; seen[p] = (seen[p] ?? 0) + Number(s.n); total += Number(s.n); }
  const views: Record<string, number> = {}, paths = Object.entries(seen);
  for (const [n, routes] of Object.entries(NS)) { if (routes.includes("*")) { views[n] = total; continue; } const re = routes.map((r) => new RegExp(`^${r.replace(/\[[^\]]+\]/g, "[^/]+")}$`)); views[n] = paths.reduce((a, [p, k]) => a + (re.some((x) => x.test(p)) ? k : 0), 0); }
  const tick = new Map(ticks.map((t) => [t.key, t.mark])), where = textWhere(ui), open: { key: string; n: string; v: string; seen: number }[] = []; let done = 0;
  for (const [key, was] of Object.entries(b[lang])) {
    const v = own[key] ?? was; if (!/\p{L}{2}/u.test(v.replace(/\{[^}]*\}|<[^>]+>/g, ""))) continue;
    // A text written or corrected by a person in this language has been read already.
    if (own[key] !== undefined || tick.get(key) === textMark(v)) { done++; continue; }
    const n = key.split(".")[0]!; open.push({ key, n, v, seen: views[n] ?? 0 });
  }
  const count = new Map<string, number>(); for (const o of open) count.set(o.n, (count.get(o.n) ?? 0) + 1);
  const pages = [...count].map(([id, n]) => ({ id, name: where[id]?.pages[0]?.name ?? (where[id]?.all ? "*" : id), n })).sort((x, y) => (views[y.id] ?? 0) - (views[x.id] ?? 0) || y.n - x.n).slice(0, 60);
  const list = open.filter((o) => !ns || o.n === ns).sort((x, y) => y.seen - x.seen || y.v.length - x.v.length);
  return { left: list.length, done, pages, items: list.slice(0, take).map((o) => ({ key: o.key, where: partLine(o.key, b[lang][o.key]!, ui, (k) => b[ui][k], where[o.n]), from: src[o.key] ?? b[from][o.key] ?? "", text: o.v, seen: o.seen, link: where[o.n]?.pages.find((p) => p.link)?.link ?? "", mark: textMark(o.v) })) };
}
