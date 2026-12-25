import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import en from "../../messages/en.json";
import it from "../../messages/it.json";
import pl from "../../messages/pl.json";
import { can } from "./admin-i18n";
import { mainLang, PIECE_FIELDS, STORY_FIELDS, type PieceI18n } from "./piece-i18n";
import index from "./text-index.json";
import { partLine } from "./text-kind";
import { openable } from "./text-open";
import { textWhere } from "./text-where";

/** Admin › Content › Search everywhere: every text of the site, the dashboard, the contents and the reports, with its language and where it is. */
export type Lg = "pl" | "en" | "it";
export type Area = "site" | "panel" | "content" | "reports";
export type TextHit = { area: Area; key: string; lang?: Lg; title: string; /** What it belongs to, for people. */ part?: string; text: string; /** The same text in the other languages. */ also?: Partial<Record<Lg, string>>; edited?: boolean; /** Pages that show it. */ where: string[]; /** Shown on every page. */ all?: boolean; edit?: string };
type Tree = { [k: string]: string | Tree | unknown };
const LANGS: Lg[] = ["pl", "en", "it"];
const IDX = index as unknown as { ns: Record<string, string[]>; files: [string, string[], string][]; hard: [string, number, number][] };

function flat(t: Tree, p = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(t)) if (typeof v === "string") out[p + k] = v; else if (v && typeof v === "object") flat(v as Tree, `${p}${k}.`, out);
  return out;
}
let BASE: Record<Lg, Record<string, string>> | null = null;
const base = () => (BASE ??= { pl: flat(pl as Tree), en: flat(en as Tree), it: flat(it as Tree) });

/** The texts of a garment by language, as `row` below wants them. */
function pieceTexts(r: Record<string, unknown>): [string, unknown][] {
  const x = (r.i18n ?? {}) as PieceI18n, own = mainLang(x), all = x as Partial<Record<Lg, Record<string, unknown>>>;
  return [...PIECE_FIELDS, ...STORY_FIELDS].map((f) => [f, Object.fromEntries(LANGS.map((l) => [l, l === own ? r[f] : all[l]?.[f]]).filter(([, v]) => typeof v === "string" && v))]);
}

const pagesOf = (list: string[]) => [...new Set(list.map(openable).filter((x): x is string => !!x))].slice(0, 6);

/** Where each setting is edited. */
const SETTING: [RegExp, string][] = [
  [/^(nav|nav_extra)$/, "/admin/menus?m=top"], [/^mobile_menu|^menu_groups/, "/admin/menus?m=phone"], [/^user_menu/, "/admin/menus?m=user"], [/^header_style/, "/admin/menus?m=header"], [/^footer/, "/admin/menus?m=footer"], [/^bottom_nav/, "/admin/menus?m=bottom"], [/^float_dock/, "/admin/menus?m=fan"],
  [/^notices/, "/admin/notices"], [/^help/, "/admin/help"], [/^zine/, "/admin/zine"], [/^seo/, "/admin/sitemap"], [/^emails|^reply_templates/, "/admin/emails"], [/^legal/, "/admin/legal"], [/^podcast/, "/admin/podcast"], [/^ai_gen/, "/admin/reports?tab=products"], [/^ai|^vision/, "/admin/ai"], [/^hov_app|^app_|^tryon/, "/admin/hovapp"], [/^extras/, "/admin/extras"], [/^lab|^hold|^piece_day|^capsule/, "/admin/lab"], [/^venus_traits/, "/admin/venustraits"], [/^client_news/, "/admin/news"], [/^notifications|^admin_events|^reminder_texts/, "/admin/notifications"], [/^social/, "/admin/social"], [/^site_theme/, "/admin/theme"], [/^venus_plus/, "/admin/plus"], [/^admin_nav/, "/admin/paneleditor"], [/^media/, "/admin/media"], [/^sections|^home_blocks|^page_look|^account_page/, "/admin/sections"], [/^hero|^page_videos|^auth_pages/, "/admin/site"],
];
const FILE: Record<string, string[]> = { "lib/features.ts": ["/admin/extras?tab=switches"], "lib/whats-new.ts": ["/admin/news", "/whats-new"], "lib/admin-index.ts": ["/admin"], "lib/admin-i18n.ts": ["/admin"], "lib/help.ts": ["/help", "/admin/help"], "lib/tarot.ts": ["/tarot"], "lib/energies.ts": ["/matrix/energy"] };

export type Ask = { q: string; areas: Area[]; langs: Lg[]; exact?: boolean; role: string; limit?: number; /** The language of the dashboard. */ ui?: Lg };
export async function textSearch(sb: SupabaseClient, a: Ask): Promise<{ hits: TextHit[]; total: Record<Area, number> }> {
  const fold = (s: string) => (a.exact ? s : s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/[’‘]/g, "'").toLowerCase());
  const q = fold(a.q.trim()), has = (s: string) => fold(s).includes(q), max = a.limit ?? 60;
  const out: Record<Area, TextHit[]> = { site: [], panel: [], content: [], reports: [] }, total: Record<Area, number> = { site: 0, panel: 0, content: 0, reports: 0 };
  const put = (h: TextHit) => { total[h.area]++; if (out[h.area].length < max) out[h.area].push(h); };
  if (a.areas.includes("site")) {
    const B = base(), ed: Record<Lg, Record<string, string>> = { pl: {}, en: {}, it: {} };
    const { data } = await sb.from("site_messages").select("locale, key, value").limit(20000);
    for (const r of data ?? []) if (r.locale in ed && r.value) ed[r.locale as Lg][r.key] = r.value;
    const ui = a.ui ?? "en", where = textWhere(ui), get = (k: string) => ed[ui][k] || B[ui][k];
    for (const key of Object.keys(B.en)) {
      const now = Object.fromEntries(LANGS.map((l) => [l, ed[l][key] || B[l][key] || ""])) as Record<Lg, string>;
      const by = /[.]/.test(a.q) && key.toLowerCase() === a.q.trim().toLowerCase();
      const hit = a.langs.find((l) => has(now[l])) ?? (by ? a.langs[0] : undefined);
      if (!hit) continue;
      const pages = IDX.ns[key.split(".")[0]!] ?? [];
      put({ area: "site", key, lang: hit, title: key, part: partLine(key, now[ui], ui, get, where[key.split(".")[0]!]), text: now[hit], also: now, edited: !!ed[hit][key], where: pages[0] === "*" ? ["/"] : pagesOf(pages), all: pages[0] === "*", edit: `/admin/content?q=${encodeURIComponent(key)}` });
    }
  }
  if (a.areas.includes("panel")) for (const [text, l, f] of IDX.hard) {
    const lang = LANGS[l]!;
    if (!a.langs.includes(lang) || !has(text)) continue;
    const [file, pages, frame] = IDX.files[f]!;
    put({ area: "panel", key: file, lang, title: file, text, where: FILE[file] ?? (frame ? [frame === "admin" ? "/admin" : "/"] : pagesOf(pages)), all: !!frame && !FILE[file] });
  }
  if (a.areas.includes("content")) {
    const row = (t: string, id: string, title: string, parts: [string, unknown][], where: string[], edit?: string) => {
      for (const [name, v] of parts) {
        if (typeof v === "string") { if (has(v)) put({ area: "content", key: `${t}:${id}:${name}`, title: `${title} · ${name}`, text: v, where, edit }); continue; }
        if (!v || typeof v !== "object") continue;
        const leaves = flat(v as Tree), found = Object.entries(leaves).find(([k, x]) => { const l = LANGS.find((z) => k === z || k.endsWith(`.${z}`)); return (!l || a.langs.includes(l)) && has(x); });
        if (!found) continue;
        const lang = LANGS.find((z) => found[0] === z || found[0].endsWith(`.${z}`)), stem = lang ? found[0].slice(0, -2) : "";
        put({ area: "content", key: `${t}:${id}:${name}.${found[0]}`, lang, title: `${title} · ${name}`, text: found[1], also: lang ? Object.fromEntries(LANGS.map((z) => [z, leaves[stem + z] ?? ""])) : undefined, where, edit });
      }
    };
    const T = async (t: string, cols: string, use: (r: Record<string, unknown>) => void) => { const { data } = await sb.from(t).select(cols).limit(1500); for (const r of (data ?? []) as unknown as Record<string, unknown>[]) use(r); };
    const S = (x: unknown) => String(x ?? "");
    const jobs: Promise<unknown>[] = [
      T("articles", "id, slug, title, excerpt, body", (r) => row("articles", S(r.id), `Journal: ${S(r.slug)}`, [["title", r.title], ["excerpt", r.excerpt], ["body", r.body]], [`/journal/${S(r.slug)}`], `/admin/journal/${S(r.id)}`)),
      T("products", "*", (r) => row("products", S(r.id), S(r.title), [...pieceTexts(r), ["maker", r.maker], ["story", r.story]], [`/shop/${S(r.slug)}`], `/admin/products/${S(r.id)}`)),
      T("site_pages", "slug, title, body", (r) => row("site_pages", S(r.slug), S(r.slug), [["title", r.title], ["body", r.body]], [`/p/${S(r.slug)}`], "/admin/pages")),
      T("reviews", "id, title, body, reply", (r) => row("reviews", S(r.id), "Reviews", [["title", r.title], ["body", r.body], ["reply", r.reply]], [], "/admin/community")),
      T("social_posts", "*", (r) => row("social_posts", S(r.id), "Social", [["post", r]], ["/social"], "/admin/social")),
    ];
    if (can(a.role, "settings")) jobs.push(T("site_settings", "key, value", (r) => {
      const k = S(r.key), leaves = typeof r.value === "string" ? { value: r.value } : flat((r.value ?? {}) as Tree);
      for (const [p, v] of Object.entries(leaves)) {
        if (!has(v) || /^(https?:|\/|#[0-9a-f]{3})/i.test(v)) continue;
        const lang = LANGS.find((z) => p === z || p.endsWith(`.${z}`));
        if (lang && !a.langs.includes(lang)) continue;
        put({ area: "content", key: `site_settings:${k}.${p}`, lang, title: `${k} · ${p}`, text: v, also: lang ? Object.fromEntries(LANGS.map((z) => [z, leaves[(p.slice(0, -2) + z) as keyof typeof leaves] ?? ""])) : undefined, where: [], edit: SETTING.find(([re]) => re.test(k))?.[1] ?? "/admin/settings" });
      }
    }));
    await Promise.allSettled(jobs);
  }
  if (a.areas.includes("reports")) {
    const like = `%${a.q.trim().replace(/[%_,()\\]/g, " ")}%`, lg = (x: unknown) => (LANGS.includes(x as Lg) ? (x as Lg) : undefined);
    if (can(a.role, "reports")) {
      const { data } = await sb.from("gen_orders").select("id, number, product, lang, title, body").or(`title.ilike.${like},body.ilike.${like}`).order("created_at", { ascending: false }).limit(200);
      for (const r of data ?? []) if (!lg(r.lang) || a.langs.includes(lg(r.lang)!)) put({ area: "reports", key: `gen_orders:${r.id}`, lang: lg(r.lang), title: `Report #${r.number} · ${r.product}`, text: has(r.body ?? "") ? r.body : (r.title ?? ""), where: [], edit: "/admin/reports?tab=orders" });
    }
    if (can(a.role, "readings")) {
      const { data } = await sb.from("readings").select("id, number, kind, body, astrologer_note").or(`body.ilike.${like},astrologer_note.ilike.${like}`).limit(200);
      for (const r of data ?? []) put({ area: "reports", key: `readings:${r.id}`, title: `#${r.number} · ${r.kind}`, text: has(r.body ?? "") ? r.body : (r.astrologer_note ?? ""), where: [], edit: "/admin/readings" });
    }
  }
  // Long texts: only the part around the words, never the whole report.
  const cut = (s: string) => { const t = s.replace(/\s+/g, " ").trim(), i = fold(t).indexOf(q); return t.length <= 320 ? t : i < 0 ? `${t.slice(0, 300)}…` : `${i > 120 ? "…" : ""}${t.slice(Math.max(0, i - 120), i + q.length + 180)}…`; };
  const hits = a.areas.flatMap((k) => out[k]).map((h) => ({ ...h, text: cut(h.text), also: h.also ? (Object.fromEntries(Object.entries(h.also).map(([k, v]) => [k, v && v.length > 300 ? `${v.slice(0, 300)}…` : v])) as TextHit["also"]) : undefined }));
  return { hits, total };
}
