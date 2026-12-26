"use client";
// Admin, Extras, «What nobody opens» (F17): the pages and the functions least used, with two ways out: give them a better place, or switch them off.
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { setPart } from "@/lib/actions/many";
import { cn } from "@/lib/cn";
import { FEATURE_DEFS, type Features } from "@/lib/features";
import { PLACES, placesAt, switchOf } from "@/lib/places";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COUNTED_SWITCHES, USAGE_KEYS, usageName } from "@/lib/usage-names";
import { l, pill, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

const T = {
  lead: l("Liczymy od {d}, czyli {n} dni. Przy tak małej liczbie odwiedzin zero nie znaczy, że coś jest złe: często po prostu trudno do tego trafić.", "Counting since {d}, that is {n} days. With so few visits a zero does not mean a thing is bad: often it is simply hard to find.", "Contiamo dal {d}, cioè {n} giorni. Con così poche visite uno zero non vuol dire che una cosa è brutta: spesso è solo difficile da trovare."),
  few: l("Za mało odwiedzin, by coś wyłączać: na razie patrz tylko na widoczność.", "Too few visits to switch anything off: for now look only at how visible things are.", "Ci sono troppe poche visite per spegnere qualcosa: per ora guarda solo quanto si vedono."), pages: l("Strony", "Pages", "Pagine"), fns: l("Funkcje", "Functions", "Funzioni"), zero: l("Nigdy nieotwarte", "Never opened", "Mai aperte"), least: l("Najrzadziej otwierane", "Least opened", "Meno aperte"), site: l("Strona", "Site", "Sito"), app: "HOV APP", n: l("{n} razy", "{n} times", "{n} volte"), n1: l("raz", "once", "una volta"), n0: l("ani razu", "never", "mai"), see: l("Otwórz", "Open", "Apri"), better: l("Daj lepsze miejsce", "Give it a better place", "Mettila più in vista"), off: l("Wyłącz", "Switch off", "Spegnila"), on: l("Włącz z powrotem", "Switch on again", "Riaccendila"), sure: l("Na pewno wyłączyć?", "Switch it off for sure?", "Spegnerla davvero?"), offd: l("Wyłączone. Możesz włączyć z powrotem tutaj.", "Switched off. You can switch it on again here.", "Spenta. Puoi riaccenderla qui."), ond: l("Włączone", "Switched on", "Riaccesa"), more: l("Pokaż wszystkie ({n})", "Show all ({n})", "Mostra tutte ({n})"), wait: l("Liczę…", "Counting…", "Conto…"), none: l("Nic.", "Nothing.", "Niente."),
  how: l("Lepsze miejsce to krótsza droga: dodaj ją do menu, na stronę główną albo pokaż w nowościach.", "A better place is a shorter way: add it to a menu, to the home, or show it among the novelties.", "Un posto migliore è una strada più corta: aggiungila a un menu, alla home, o mostrala tra le novità."), menu: l("Dodaj do menu", "Add to a menu", "Aggiungila a un menu"), home: l("Dodaj na stronę główną", "Add to the home", "Aggiungila alla home"),
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));
type Item = { id: string; name: string; what: string; n: number; key?: string; href?: string };
/** Pages that belong to a moment (after an order, a sign-in, an error): few visits are normal. */
const SKIP = /^\/(login|register|password|checkout|account|unsubscribe|legal|privacy|terms|cookies|hovapp\/(login|settings))|\[/;
export function UnusedList({ features, test }: { features: Features; test?: { stats: { day: string; key: string; n: number }[]; use: { feature: string; n: number }[] } }) {
  const L = useL(), toast = useToast(), [tab, setTab] = useState<"pages" | "fns">("pages"), [area, setArea] = useState<"site" | "app">("site"), [data, setData] = useState<{ stats: { day: string; key: string; n: number }[]; use: { feature: string; n: number }[] } | null>(test ?? null), [all, setAll] = useState(false), [ask, setAsk] = useState(""), [place, setPlace] = useState(""), [st, setSt] = useState<Record<string, boolean | undefined>>(features as unknown as Record<string, boolean>), [busy, setBusy] = useState("");
  useEffect(() => { if (test) return; void (async () => {
    const db = supabaseBrowser(), since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10), stats: { day: string; key: string; n: number }[] = [];
    for (let i = 0; i < 40000; i += 1000) { const { data: d } = await db.from("site_stats").select("day, key, n").eq("kind", "path").gte("day", since).order("day").order("key").range(i, i + 999); stats.push(...((d ?? []) as typeof stats)); if ((d?.length ?? 0) < 1000) break; }
    const { data: u } = await db.rpc("feature_stats", { p_days: 90 }); setData({ stats, use: ((u ?? []) as { feature: string; n: number }[]) });
  })(); }, [test]);
  const first = data?.stats.reduce((a, s) => (s.day < a ? s.day : a), "9999") ?? "", days = first && first !== "9999" ? Math.max(1, Math.round((Date.now() - Date.parse(first)) / 864e5)) : 0, visits = data?.stats.reduce((a, s) => a + Number(s.n), 0) ?? 0;
  const pages = useMemo((): Item[] => {
    const seen = new Map<string, number>(); for (const s of data?.stats ?? []) { const p = s.key.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/", id = placesAt(p)[0]; if (id) seen.set(id, (seen.get(id) ?? 0) + Number(s.n)); }
    return PLACES.filter((p) => !SKIP.test(p.route) && !p.route.includes("...")).map((p) => { const key = switchOf(p.route); return { id: p.id, name: p.name[L].replace(/^HOV APP › /, ""), what: p.route, n: seen.get(p.id) ?? 0, key, href: (p as { link?: string }).link ?? p.route }; }).filter((p) => p.what.startsWith("/hovapp") === (area === "app"));
  }, [data, L, area]);
  const fns = useMemo((): Item[] => { const c = new Map<string, number>(); for (const u of data?.use ?? []) c.set(u.feature, (c.get(u.feature) ?? 0) + Number(u.n)); return [...COUNTED_SWITCHES.flatMap((k) => { const d = FEATURE_DEFS.find((f) => f.key === k); return d ? [{ id: k, key: k, name: d.label[L], what: d.hint[L], n: c.get(k) ?? 0 }] : []; }), ...USAGE_KEYS.filter((k) => !/^(offer|monday\.|pause\.)/.test(k) && !COUNTED_SWITCHES.includes(k)).map((k) => ({ id: k, name: usageName(k, L), what: "", n: c.get(k) ?? 0 }))]; }, [data, L]);
  const list = (tab === "pages" ? pages : fns).sort((a, b) => a.n - b.n || a.name.localeCompare(b.name, L)), zero = list.filter((x) => !x.n), some = list.filter((x) => x.n).slice(0, 15), show = all ? zero : zero.slice(0, 15);
  const flip = async (x: Item, on: boolean) => { if (!x.key) return; if (!on && ask !== x.id) { setAsk(x.id); return; } setAsk(""); setBusy(x.id); const r = test ? { ok: true, error: "" } : await setPart({ set: "feature", key: x.key, place: "", on }); setBusy(""); if (r.ok) { setSt((s) => ({ ...s, [x.key!]: on })); toast(on ? T.ond[L] : T.offd[L]); } else toast(r.error ?? "error", "error"); };
  const row = (x: Item) => { const isOff = !!x.key && st[x.key] === false; return (
    <li key={x.id} className="py-4 first:pt-0"><div className="grid items-center gap-x-5 gap-y-1 md:grid-cols-[minmax(0,1fr)_5rem_21rem]"><div className="min-w-0"><p className={cn("text-[16px] leading-snug", isOff && "opacity-50")}>{x.name}</p><p className={cn("mt-0.5 line-clamp-1 text-[14px] text-black/50 dark:text-white/50", tab === "pages" && "font-mono text-[13px]")}>{x.what}</p></div><p className="text-[15px] tabular-nums">{x.n > 1 ? fill(T.n[L], { n: x.n }) : x.n ? T.n1[L] : T.n0[L]}</p>
      <div className="flex flex-wrap items-center gap-x-4 md:justify-end">{x.href && !isOff && <a href={`/${L}${x.href}`} target="_blank" className="min-h-11 content-center text-[15px] underline underline-offset-4">{T.see[L]}</a>}{tab === "pages" && !isOff && <button type="button" aria-expanded={place === x.id} onClick={() => setPlace(place === x.id ? "" : x.id)} className="min-h-11 text-[15px] underline underline-offset-4">{T.better[L]}</button>}{x.key && <button type="button" disabled={busy === x.id} onClick={() => flip(x, isOff)} onBlur={() => setAsk("")} className={cn(btnGhost, "h-11")}>{isOff ? T.on[L] : ask === x.id ? T.sure[L] : T.off[L]}</button>}</div></div>
      {place === x.id && <div className="mt-3 rounded-xl bg-[#B08D57]/10 p-4"><p className="text-[15px] leading-relaxed">{T.how[L]}</p><p className="mt-1 flex flex-wrap gap-x-5"><Link href="/admin/menus" className="min-h-11 content-center text-[15px] underline underline-offset-4">{T.menu[L]}</Link><Link href="/admin/site" className="min-h-11 content-center text-[15px] underline underline-offset-4">{T.home[L]}</Link></p></div>}</li>); };
  if (!data) return <p className="text-[16px] opacity-60">{T.wait[L]}</p>;
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-[16px] leading-relaxed">{fill(T.lead[L], { d: first === "9999" ? "—" : new Date(first).toLocaleDateString(L, { day: "numeric", month: "long" }), n: days })}{visits < 1000 ? ` ${T.few[L]}` : ""}</p>
      <div className="flex flex-wrap gap-2">{(["pages", "fns"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setAll(false); }} className={pill(tab === k)}>{T[k][L]}</button>)}{tab === "pages" && <><span aria-hidden className="mx-1 w-px self-stretch bg-black/10 dark:bg-white/15" />{(["site", "app"] as const).map((k) => <button key={k} type="button" aria-pressed={area === k} onClick={() => { setArea(k); setAll(false); }} className={pill(area === k)}>{k === "site" ? T.site[L] : T.app}</button>)}</>}</div>
      <Card title={`${T.zero[L]}: ${zero.length}`}>{show.length ? <ul className="divide-y divide-black/[0.06] dark:divide-white/10">{show.map(row)}</ul> : <p className={soft}>{T.none[L]}</p>}{!all && zero.length > 15 && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-11 text-[15px] underline underline-offset-4">{fill(T.more[L], { n: zero.length })}</button>}</Card>
      {some.length > 0 && <Card title={T.least[L]}><ul className="divide-y divide-black/[0.06] dark:divide-white/10">{some.map(row)}</ul></Card>}
    </div>
  );
}
