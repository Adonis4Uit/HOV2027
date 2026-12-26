"use server";
// Admin, «Many at once» (F8): the same change in many texts or many cards, first shown and then saved. What is saved is worked out again here, never taken from the browser.
import { revalidatePath } from "next/cache";
import en from "../../../messages/en.json";
import it from "../../../messages/it.json";
import pl from "../../../messages/pl.json";
import { can } from "@/lib/admin-i18n";
import { classicBase } from "@/lib/brain/tarot-read";
import { cardName } from "@/lib/deck-face";
import { draftOn, getDrafts, putDraft } from "@/lib/drafts";
import { CARD_FIELDS, type CardAsk, type CardField, cardHas, type L3p, type ManyItem, type Swap, swapWords } from "@/lib/many";
import { getSession } from "@/lib/supabase/server";
import { roleOf } from "@/lib/team";
import { lostMarks } from "@/lib/text-kind";

type Tree = { [k: string]: string | Tree };
const flat = (t: Tree, p = "", out: Record<string, string> = {}) => { for (const [k, v] of Object.entries(t)) if (typeof v === "string") out[p + k] = v; else flat(v, `${p}${k}.`, out); return out; };
let kept: Record<L3p, Record<string, string>> | null = null;
const base = () => (kept ??= { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) });
const LANGS: L3p[] = ["pl", "en", "it"], MAX = 400;
const cleanLangs = (x: unknown) => LANGS.filter((l) => Array.isArray(x) && x.includes(l));
async function admin(section: "content" | "oracle") { const { supabase, user, profile } = await getSession(); return user && can(roleOf(profile), section) ? { sb: supabase, uid: user.id, role: roleOf(profile) } : null; }
const cleanSwap = (s: Swap | undefined): Swap | null => { const find = String(s?.find ?? "").trim().slice(0, 200), to = String(s?.to ?? "").trim().slice(0, 400); return find.length < 2 || find === to ? null : { find, to, whole: !!s?.whole, same: !!s?.same }; };

async function textItems(sb: NonNullable<Awaited<ReturnType<typeof admin>>>["sb"], swap: Swap, langs: L3p[]) {
  const now = new Map<string, string>(), b = base();
  for (let from = 0; ; from += 1000) { const { data } = await sb.from("site_messages").select("locale, key, value").order("key").range(from, from + 999); for (const r of data ?? []) now.set(`${r.locale} ${r.key}`, r.value as string); if ((data?.length ?? 0) < 1000) break; }
  for (const [l, o] of Object.entries((await getDrafts())?.text ?? {})) for (const [k, v] of Object.entries(o)) if (v) now.set(`${l} ${k}`, v as string); else now.delete(`${l} ${k}`);
  const out: ManyItem[] = [];
  for (const lang of langs) for (const [key, was] of Object.entries(b[lang])) { const before = now.get(`${lang} ${key}`) ?? was, after = swapWords(before, swap); if (after !== before && after.trim() && !lostMarks(was, after).length) out.push({ id: `${lang} ${key}`, name: key, lang, before, after }); }
  return out;
}
export async function manyTexts(ask: { swap: Swap; langs: L3p[] }): Promise<{ ok: true; items: ManyItem[]; total: number } | { ok: false; error: string }> {
  const g = await admin("content"), swap = cleanSwap(ask.swap), langs = cleanLangs(ask.langs);
  if (!g) return { ok: false, error: "forbidden" }; if (!swap || !langs.length) return { ok: false, error: "words" };
  const all = await textItems(g.sb, swap, langs); return { ok: true, items: all.slice(0, MAX), total: all.length };
}
export async function saveManyTexts(ask: { swap: Swap; langs: L3p[]; ids: string[] }): Promise<{ ok: boolean; n: number; error?: string }> {
  const g = await admin("content"), swap = cleanSwap(ask.swap), langs = cleanLangs(ask.langs), want = new Set(Array.isArray(ask.ids) ? ask.ids.map(String) : []);
  if (!g) return { ok: false, n: 0, error: "forbidden" }; if (!swap || !langs.length) return { ok: false, n: 0, error: "words" };
  const list = (await textItems(g.sb, swap, langs)).filter((x) => want.has(x.id)).slice(0, MAX), later = g.role === "admin" && (await draftOn()), at = new Date().toISOString();
  if (later) { let n = 0; for (const x of list) { const bad = await putDraft(g.sb, g.uid, "text", x.name, x.lang, x.after); if (bad) return { ok: false, n, error: bad }; n++; } revalidatePath("/", "layout"); return { ok: true, n }; }
  for (let i = 0; i < list.length; i += 100) { const { error } = await g.sb.from("site_messages").upsert(list.slice(i, i + 100).map((x) => ({ locale: x.lang, key: x.name, value: x.after, updated_at: at }))); if (error) { revalidatePath("/", "layout"); return { ok: false, n: i, error: error.message }; } }
  revalidatePath("/", "layout"); return { ok: true, n: list.length };
}

const cardText = (n: number, l: L3p): Record<CardField, string> => { const c = classicBase(n, l); return { up: c.up, rev: c.rev, loveUp: c.love[0], loveRev: c.love[1], workUp: c.work[0], workRev: c.work[1], moneyUp: c.money[0], moneyRev: c.money[1], self: c.self, tip: c.tip }; };
type Patch = Record<string, Partial<Record<L3p, string>>>;
async function cardWork(sb: NonNullable<Awaited<ReturnType<typeof admin>>>["sb"], a: CardAsk) {
  const cards = [...new Set((Array.isArray(a.cards) ? a.cards : []).map(Number))].filter((n) => Number.isInteger(n) && n >= 1 && n <= 78), f = CARD_FIELDS.find((x) => x === a.field), langs = cleanLangs(a.langs), swap = a.how === "swap" ? cleanSwap(a.swap) : null;
  if (!cards.length || !f || !langs.length || (a.how === "swap" && !swap)) return null;
  const { data } = await sb.from("site_content").select("key, value").in("key", cards.map((n) => `classic.${n}`)), own = new Map((data ?? []).map((r) => [r.key as string, (r.value ?? {}) as Patch]));
  const items: (ManyItem & { n: number })[] = [];
  for (const n of cards) { if (!cardHas(n, f)) continue; for (const lang of langs) {
    const was = cardText(n, lang)[f] ?? "", before = own.get(`classic.${n}`)?.[f]?.[lang] ?? was, add = String(a.end?.[lang] ?? "").trim().slice(0, 300);
    const after = a.how === "back" ? was : a.how === "end" ? (add && !before.includes(add) ? `${before.trim()} ${add}` : before) : swapWords(before, swap!);
    if (after !== before && after.length <= 900) items.push({ id: `${n} ${lang}`, n, name: cardName(n, lang), lang, before, after });
  } }
  return { items, own, f };
}
export async function manyCards(ask: CardAsk): Promise<{ ok: true; items: ManyItem[] } | { ok: false; error: string }> {
  const g = await admin("oracle"); if (!g) return { ok: false, error: "forbidden" };
  const w = await cardWork(g.sb, ask); return w ? { ok: true, items: w.items } : { ok: false, error: "words" };
}
export async function saveManyCards(ask: CardAsk, ids: string[]): Promise<{ ok: boolean; n: number; error?: string }> {
  const g = await admin("oracle"); if (!g) return { ok: false, n: 0, error: "forbidden" };
  const w = await cardWork(g.sb, ask), want = new Set(Array.isArray(ids) ? ids.map(String) : []); if (!w) return { ok: false, n: 0, error: "words" };
  const list = w.items.filter((x) => want.has(x.id)), at = new Date().toISOString(); let n = 0;
  for (const c of [...new Set(list.map((x) => x.n))]) {
    const p: Patch = structuredClone(w.own.get(`classic.${c}`) ?? {}), mine = list.filter((x) => x.n === c), line = { ...p[w.f] };
    for (const x of mine) if (x.after === cardText(c, x.lang)[w.f]) delete line[x.lang]; else line[x.lang] = x.after;
    if (Object.keys(line).length) p[w.f] = line; else delete p[w.f];
    const { error } = Object.keys(p).length ? await g.sb.from("site_content").upsert({ key: `classic.${c}`, value: p, updated_at: at }) : await g.sb.from("site_content").delete().eq("key", `classic.${c}`);
    if (error) { revalidatePath("/", "layout"); return { ok: false, n, error: error.message }; }
    n += mine.length;
  }
  revalidatePath("/", "layout"); return { ok: true, n };
}

/** Correct on the page (F12): one part of a page on or off, everywhere or only in one place. The present state is read here, so nothing else changes. */
export async function setPart(p: { set: "feature" | "plus" | "lab" | "section" | "home"; key: string; place: string; on: boolean }): Promise<{ ok: boolean; error?: string }> {
  const g = await admin("oracle"); if (!g || g.role !== "admin") return { ok: false, error: "forbidden" };
  if (!/^[A-Za-z0-9]{1,40}$/.test(p.key)) return { ok: false, error: "key" };
  const { getSettings } = await import("@/lib/settings"), { setSetting } = await import("./admin"), { offId } = await import("@/lib/places"), st = await getSettings();
  if (p.place) {
    if (p.set === "section" || p.set === "home" || !/^[a-z-]{1,30}$/.test(p.place)) return { ok: false, error: "place" };
    const id = offId(p.set, p.key, p.place), off = st.placeOff.filter((x) => x !== id); return setSetting("place_off", p.on ? off : [...off, id]);
  }
  if (p.set === "home") return setSetting("home_blocks", st.home.map((b) => (b.key === p.key ? { ...b, visible: p.on } : b)));
  const key = p.set === "feature" ? "features" : p.set === "plus" ? "venus_plus" : p.set === "lab" ? "lab" : "sections";
  const { data } = await g.sb.from("site_settings").select("value").eq("key", key).maybeSingle(), now = (data?.value ?? {}) as Record<string, unknown>;
  if (p.set === "plus") return setSetting(key, { ...st.plus, tools: { ...st.plus.tools, [p.key]: p.on } });
  if (p.set === "lab") return setSetting(key, { ...st.lab, [p.key]: p.on });
  return setSetting(key, { ...(p.set === "section" ? st.sections : now), [p.key]: p.on });
}
