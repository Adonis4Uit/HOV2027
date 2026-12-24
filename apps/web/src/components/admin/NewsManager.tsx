"use client";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { Features } from "@/lib/features";
import type { LabSettings } from "@/lib/lab";
import type { Podcast } from "@/lib/podcast";
import { setSetting } from "@/lib/save-setting";
import type { VenusPlus } from "@/lib/venus-plus";
import { NEWS_ALL as NEWS, placesOf, type Place } from "@/lib/news-all";
import { AREAS, type NewsArea, type NewsItem } from "@/lib/whats-new";
import { CLIENT_NEWS_DEFAULT, forClients, type ClientNews } from "@/lib/client-news";
import { leaveAdmin } from "@/lib/admin-back";
import { useToast } from "./Toaster";
import { btnGhost, inputClass } from "./ui";

type L = "pl" | "en" | "it";
const T = {
  all: { pl: "Wszystko", en: "All", it: "Tutto" },
  search: { pl: "Szukaj nowości…", en: "Search what's new…", it: "Cerca tra le novità…" },
  where: { pl: "Gdzie jest", en: "Where it is", it: "Dove si trova" },
  open: { pl: "Otwórz stronę", en: "Open the page", it: "Apri la pagina" },
  settings: { pl: "Ustawienia", en: "Settings", it: "Impostazione" },
  tryIt: { pl: "Wypróbuj w Lab Test", en: "Try it in Lab Test", it: "Provala nel Lab Test" },
  sw: { pl: "Zobacz wśród przełączników", en: "See it among the switches", it: "Vedi tra gli interruttori" },
  on: { pl: "Włączone", en: "On", it: "Acceso" },
  off: { pl: "Wyłączone", en: "Off", it: "Spento" },
  always: { pl: "Zawsze aktywne", en: "Always on", it: "Sempre attivo" },
  isNew: { pl: "Nowe od ostatniej wizyty", en: "New since your last visit", it: "Nuovo dall'ultima visita" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  cl: { pl: "Nowości dla klientek", en: "News for clients", it: "Novità per le clienti" },
  clLead: { pl: "Publiczna strona z najnowszymi rzeczami (link w stopce, w Extra i w wyszukiwarce). Nowości panelu nigdy się tam nie pojawiają, a wyłączone funkcje znikają same.", en: "A public page with the latest things (linked in the footer, in Extra and in the search). News of the dashboard never appears there, and features switched off leave by themselves.", it: "Una pagina pubblica con le ultime cose (link nel piè di pagina, in Extra e nella ricerca). Le novità del pannello non compaiono mai, e le funzioni spente spariscono da sole." },
  clOpen: { pl: "Zobacz stronę", en: "See the page", it: "Vedi la pagina" }, clCount: { pl: "Ile pokazać", en: "How many to show", it: "Quante mostrarne" }, clHidden: { pl: "ukrytych przez Ciebie", en: "hidden by you", it: "nascoste da te" }, clReset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  clShow: { pl: "Widoczna dla klientek", en: "Clients see it", it: "Visibile alle clienti" }, clHide: { pl: "Ukryta przed klientkami", en: "Hidden from clients", it: "Nascosta alle clienti" },
  more: { pl: "Pokaż więcej", en: "Show more", it: "Mostra altre" },
  det: { pl: "Gdzie jest i ustawienia", en: "Where it is and settings", it: "Dove si trova e impostazioni" },
  when: { pl: "Kiedy dodano", en: "When it was added", it: "Quando è stato aggiunto" },
  today: { pl: "Dziś", en: "Today", it: "Oggi" }, d3: { pl: "3 dni", en: "3 days", it: "3 giorni" }, d7: { pl: "7 dni", en: "7 days", it: "7 giorni" }, range: { pl: "Wybierz daty", en: "Choose the dates", it: "Scegli le date" }, from: { pl: "Od", en: "From", it: "Dal" }, to: { pl: "Do", en: "To", it: "Al" },
  place: { pl: "Miejsce", en: "Place", it: "Dove" }, pSite: { pl: "Na stronie", en: "On the site", it: "Sul sito" }, pApp: { pl: "W HOV APP", en: "In the HOV APP", it: "Nella HOV APP" }, pAdmin: { pl: "W panelu", en: "In the dashboard", it: "Nel pannello" },
  sws: { pl: "Przełącznik", en: "Switch", it: "Interruttore" }, swOn: { pl: "Włączone", en: "On", it: "Accesi" }, swOff: { pl: "Wyłączone", en: "Off", it: "Spenti" }, swAny: { pl: "Da się wyłączyć", en: "Can be switched off", it: "Si possono spegnere" }, swNo: { pl: "Zawsze aktywne", en: "Always on", it: "Sempre attivi" },
  sort: { pl: "Kolejność", en: "Order", it: "Ordine" }, sNew: { pl: "Od najnowszych", en: "Newest first", it: "Dal più nuovo" }, sOld: { pl: "Od najstarszych", en: "Oldest first", it: "Dal più vecchio" }, sAz: { pl: "Od A do Z", en: "From A to Z", it: "Dalla A alla Z" },
  fresh: { pl: "Tylko nowe od ostatniej wizyty", en: "Only new since my last visit", it: "Solo nuovi dalla mia ultima visita" }, setg: { pl: "Tylko z ustawieniami", en: "Only with settings", it: "Solo con impostazioni" }, hid: { pl: "Tylko ukryte przed klientkami", en: "Only hidden from clients", it: "Solo nascosti alle clienti" },
  filters: { pl: "Filtry", en: "Filters", it: "Filtri" }, clear: { pl: "Wyczyść filtry", en: "Clear the filters", it: "Togli i filtri" }, none: { pl: "Nic nie pasuje do tych filtrów.", en: "Nothing matches these filters.", it: "Nessuna novità con questi filtri." }, added: { pl: "Dodano", en: "Added", it: "Aggiunto il" },
  count: { pl: "nowości", en: "items", it: "novità" },
} as const;
const PAGE = 24;
type Sw = "all" | "on" | "off" | "any" | "no";
type F = { area: NewsArea | "all"; q: string; when: "all" | "0" | "2" | "6" | "range"; from: string; to: string; place: Place | "all"; sw: Sw; sort: "new" | "old" | "az"; fresh: boolean; set: boolean; hid: boolean };
const F0: F = { area: "all", q: "", when: "all", from: "", to: "", place: "all", sw: "all", sort: "new", fresh: false, set: false, hid: false };
const PLACES = new Map(NEWS.map((n) => [n.id, placesOf(n)]));
/** Without accents and case, so «citta» finds «città» and «zolta» finds «żółta». */
const plain = (x: string) => x.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const dayAgo = (n: number) => new Date(Date.now() - n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
const SEEN = "hov-news-seen", VIEW = "hov-news-view";

/** The list of new features, grouped by day, with filters, links and live on/off switches. */
export function NewsManager({ plus, lab, podcast, capsule, pieceDay, features, client }: { client: ClientNews; plus: VenusPlus; lab: LabSettings; podcast: Podcast; capsule: Record<string, unknown>; pieceDay: Record<string, unknown>; features: Features }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [f, setF] = useState<F>(F0), [more, setMore] = useState(false);
  const put = (x: Partial<F>) => setF((o) => ({ ...o, ...x }));
  const [st, setSt] = useState({ plus, lab, podcast, capsule, pieceDay, features });
  const [busy, setBusy] = useState<string | null>(null);
  const [cn2, setCn2] = useState(client);
  const saveClient = async (next: ClientNews) => { const old = cn2; setCn2(next); const r = await setSetting("client_news", next); if (!r.ok) setCn2(old); toast(r.ok ? T.saved[L] : (r.error ?? "error"), r.ok ? "ok" : "error"); };
  const [seen, setSeen] = useState<string[] | null>(null);
  const [back, setBack] = useState(false);
  // What was already seen in this browser: the rest is marked «new», then remembered.
  useEffect(() => {
    let prev: string[] = [];
    try { prev = JSON.parse(localStorage.getItem(SEEN) ?? "[]") as string[]; localStorage.setItem(SEEN, JSON.stringify(NEWS.map((n) => n.id))); } catch { /* storage blocked */ }
    setSeen(prev);
    // Coming back from a page opened here: the same filters as before.
    try { const s = JSON.parse(sessionStorage.getItem(VIEW) ?? "null") as Partial<F> | null; if (s) setF({ ...F0, ...s }); if (innerWidth >= 768) setMore(true); } catch { /* storage blocked */ }
    setBack(true);
  }, []);
  useEffect(() => { if (back) try { sessionStorage.setItem(VIEW, JSON.stringify(f)); } catch { /* storage blocked */ } }, [back, f]);

  const isOn = (n: NewsItem): boolean | null => {
    const g = n.toggle;
    if (!g) return null;
    if (g.set === "plus") return !!st.plus.tools[g.key as keyof VenusPlus["tools"]];
    if (g.set === "lab") return !!st.lab[g.key as keyof LabSettings];
    if (g.set === "feature") return (st.features as Record<string, boolean | undefined>)[g.key] !== false;
    if (g.set === "podcast") return !!st.podcast.on;
    if (g.set === "capsule") return st.capsule.on === true;
    return st.pieceDay.on === true;
  };
  const flip = async (n: NewsItem) => {
    const g = n.toggle;
    if (!g) return;
    const v = !isOn(n);
    setBusy(n.id);
    let r: { ok: boolean; error?: string };
    if (g.set === "plus") { const next = { ...st.plus, tools: { ...st.plus.tools, [g.key]: v } }; r = await setSetting("venus_plus", next); if (r.ok) setSt((s) => ({ ...s, plus: next })); }
    else if (g.set === "lab") { const next = { ...st.lab, [g.key]: v }; r = await setSetting("lab", next); if (r.ok) setSt((s) => ({ ...s, lab: next })); }
    else if (g.set === "feature") { const next = { ...st.features, [g.key]: v } as Features; r = await setSetting("features", next); if (r.ok) setSt((s) => ({ ...s, features: next })); }
    else if (g.set === "podcast") { const next = { ...st.podcast, on: v }; r = await setSetting("podcast", next); if (r.ok) setSt((s) => ({ ...s, podcast: next })); }
    else if (g.set === "capsule") { const next = { percent: 10, min: 3, ...st.capsule, on: v }; r = await setSetting("capsule", next); if (r.ok) setSt((s) => ({ ...s, capsule: next })); }
    else { const next = { percent: 15, label: "★", ...st.pieceDay, on: v }; r = await setSetting("piece_day", next); if (r.ok) setSt((s) => ({ ...s, pieceDay: next })); }
    setBusy(null);
    toast(r.ok ? T.saved[L] : (r.error ?? "error"), r.ok ? "ok" : "error");
  };

  const pass = (n: NewsItem, skipArea = false) => {
    const on = isOn(n), since = f.when === "all" || f.when === "range" ? f.from : dayAgo(Number(f.when)), until = f.when === "range" ? f.to : "";
    if (!skipArea && f.area !== "all" && n.area !== f.area) return false;
    if (f.when !== "all" && ((since && n.date < since) || (until && n.date > until))) return false;
    if (f.place !== "all" && !PLACES.get(n.id)!.includes(f.place)) return false;
    if (f.sw !== "all" && !(f.sw === "no" ? on === null : f.sw === "any" ? on !== null : on === (f.sw === "on"))) return false;
    if ((f.fresh && (seen === null || seen.includes(n.id))) || (f.set && !n.admin && !n.toggle) || (f.hid && !cn2.hide.includes(n.id))) return false;
    const words = plain(f.q).split(/\s+/).filter(Boolean), hay = words.length ? plain(`${n.title[L]} ${n.what[L]} ${n.where[L]} ${n.title.en} ${n.page ?? ""} ${n.admin ?? ""} ${n.date} ${n.toggle && "key" in n.toggle ? n.toggle.key : ""}`) : "";
    return words.every((w) => hay.includes(w));
  };
  const near = useMemo(() => NEWS.filter((n) => pass(n, true)), [f, st, L, seen, cn2]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => {
    const x = f.area === "all" ? near : near.filter((n) => n.area === f.area);
    return f.sort === "new" ? x : f.sort === "old" ? [...x].sort((a, b) => a.date.localeCompare(b.date)) : [...x].sort((a, b) => a.title[L].localeCompare(b.title[L], L));
  }, [near, f.area, f.sort, L]);
  const set = JSON.stringify({ ...f, q: "", area: "all", sort: "new" }) !== JSON.stringify(F0), nSet = [f.when !== "all", f.place !== "all", f.sw !== "all", f.fresh, f.set, f.hid].filter(Boolean).length;
  const [max, setMax] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setMax(PAGE), [f]);
  const shown = useMemo(() => list.slice(0, max), [list, max]);
  const days = useMemo(() => (f.sort === "az" ? [""] : [...new Set(shown.map((n) => n.date))]), [shown, f.sort]);
  const dayName = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(L, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const href = (p: string) => (p.includes("…") ? null : `/${L}${p}`);
  const pill = (on: boolean) => cn("rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5");

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#B08D57]/50 bg-white p-4 md:p-5 dark:bg-white/[0.03]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><h2 className="font-display text-2xl leading-tight">{T.cl[L]}</h2><p className="mt-1 max-w-2xl text-sm text-black/60 dark:text-white/60">{T.clLead[L]}</p></div>
          <button type="button" role="switch" aria-checked={cn2.on} aria-label={T.cl[L]} onClick={() => void saveClient({ ...cn2, on: !cn2.on })} className={cn("relative mt-1 h-6 w-11 shrink-0 rounded-full transition", cn2.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", cn2.on ? "left-[22px]" : "left-0.5")} /></button>
        </div>
        {cn2.on && (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2">{T.clCount[L]}<select value={cn2.count} onChange={(e) => void saveClient({ ...cn2, count: Number(e.target.value) })} className={cn(inputClass, "w-auto")}>{[...new Set([12, 24, 40, 80, cn2.count])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            {cn2.hide.length > 0 && <span className="text-black/50 dark:text-white/50">{cn2.hide.length} {T.clHidden[L]}</span>}
            <a href={`/${L}/whats-new`} className={btnGhost}>{T.clOpen[L]}</a>
            {JSON.stringify(cn2) !== JSON.stringify(CLIENT_NEWS_DEFAULT) && <button type="button" onClick={() => void saveClient(CLIENT_NEWS_DEFAULT)} className={btnGhost}>{T.clReset[L]}</button>}
          </div>
        )}
      </section>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" value={f.q} onChange={(e) => put({ q: e.target.value })} placeholder={T.search[L]} aria-label={T.search[L]} className={cn(inputClass, "h-11 min-w-0 flex-1 text-base")} />
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className={cn(btnGhost, "h-11 md:hidden", nSet > 0 && "border-[#B08D57]")}>{T.filters[L]}{nSet > 0 ? ` (${nSet})` : ""}</button>
        </div>
        <div className="hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          <button type="button" onClick={() => put({ area: "all" })} className={pill(f.area === "all")}>{T.all[L]} <span className="ml-1 font-mono text-[11px] opacity-60">{near.length}</span></button>
          {(Object.keys(AREAS) as NewsArea[]).map((a) => (
            <button key={a} type="button" onClick={() => put({ area: a })} className={pill(f.area === a)}>{AREAS[a][L]} <span className="ml-1 font-mono text-[11px] opacity-60">{near.filter((n) => n.area === a).length}</span></button>
          ))}
        </div>
        {more && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/10 p-4 text-sm sm:gap-4 xl:grid-cols-4 dark:border-white/10">
            <label className="block"><span className="mb-1.5 block text-black/60 dark:text-white/60">{T.when[L]}</span><select value={f.when} onChange={(e) => put({ when: e.target.value as F["when"], ...(e.target.value !== "range" && { from: "", to: "" }) })} className={cn(inputClass, "w-full")}><option value="all">{T.all[L]}</option><option value="0">{T.today[L]}</option><option value="2">{T.d3[L]}</option><option value="6">{T.d7[L]}</option><option value="range">{T.range[L]}</option></select></label>
            <label className="block"><span className="mb-1.5 block text-black/60 dark:text-white/60">{T.place[L]}</span><select value={f.place} onChange={(e) => put({ place: e.target.value as F["place"] })} className={cn(inputClass, "w-full")}><option value="all">{T.all[L]}</option><option value="site">{T.pSite[L]}</option><option value="app">{T.pApp[L]}</option><option value="admin">{T.pAdmin[L]}</option></select></label>
            <label className="block"><span className="mb-1.5 block text-black/60 dark:text-white/60">{T.sws[L]}</span><select value={f.sw} onChange={(e) => put({ sw: e.target.value as Sw })} className={cn(inputClass, "w-full")}><option value="all">{T.all[L]}</option><option value="on">{T.swOn[L]}</option><option value="off">{T.swOff[L]}</option><option value="any">{T.swAny[L]}</option><option value="no">{T.swNo[L]}</option></select></label>
            <label className="block"><span className="mb-1.5 block text-black/60 dark:text-white/60">{T.sort[L]}</span><select value={f.sort} onChange={(e) => put({ sort: e.target.value as F["sort"] })} className={cn(inputClass, "w-full")}><option value="new">{T.sNew[L]}</option><option value="old">{T.sOld[L]}</option><option value="az">{T.sAz[L]}</option></select></label>
            {f.when === "range" && <div className="grid grid-cols-2 gap-3 col-span-2 xl:col-span-4 xl:max-w-md">{(["from", "to"] as const).map((k) => <label key={k} className="block min-w-0"><span className="mb-1.5 block text-black/60 dark:text-white/60">{T[k][L]}</span><input type="date" value={f[k]} min={NEWS[NEWS.length - 1]!.date} onChange={(e) => put({ [k]: e.target.value })} className={cn(inputClass, "w-full min-w-0")} /></label>)}</div>}
            <div className="flex flex-wrap gap-x-6 gap-y-1 col-span-2 xl:col-span-4">{([["fresh", T.fresh], ["set", T.setg], ["hid", T.hid]] as const).map(([k, w]) => <label key={k} className="flex min-h-10 cursor-pointer items-center gap-2"><input type="checkbox" checked={f[k]} onChange={(e) => put({ [k]: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />{w[L]}</label>)}</div>
          </div>
        )}
        <p role="status" className="flex min-h-10 flex-wrap items-center gap-3 text-sm text-black/60 dark:text-white/60">{list.length ? `${list.length} ${T.count[L]}` : T.none[L]}{(set || f.q || f.area !== "all") && <button type="button" onClick={() => setF({ ...F0, sort: f.sort })} className="min-h-10 underline underline-offset-4">{T.clear[L]}</button>}</p>
      </div>

      {days.map((d) => (
        <section key={d}>
          {d && <h2 className="mb-3 font-display text-xl text-[#8A6A33] first-letter:uppercase dark:text-[#C6A15B]">{dayName(d)}</h2>}
          <ul className="grid gap-3 lg:grid-cols-2">
            {shown.filter((n) => !d || n.date === d).map((n) => {
              const on = isOn(n);
              const page = n.page ? href(n.page) : null;
              const fresh = seen !== null && !seen.includes(n.id);
              return (
                <li key={n.id} className="flex flex-col rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.14em] text-black/55 uppercase dark:text-white/55">
                        {AREAS[n.area][L]}{!d && <span className="tracking-normal normal-case">{T.added[L]} {new Date(`${n.date}T12:00:00`).toLocaleDateString(L)}</span>}
                        {fresh && <span className="rounded-full bg-[#6E2340] px-2 py-0.5 tracking-[0.12em] text-white">{T.isNew[L]}</span>}
                      </p>
                      <h3 className="mt-1 text-[15px] font-medium leading-snug">{n.title[L]}</h3>
                    </div>
                    {on === null ? (
                      <span className="shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-[11px] text-black/55 dark:bg-white/10 dark:text-white/60">{T.always[L]}</span>
                    ) : (
                      <button type="button" role="switch" aria-checked={on} disabled={busy === n.id} onClick={() => void flip(n)} className="flex shrink-0 items-center gap-2 text-[11px]">
                        <span className={cn("relative h-6 w-11 rounded-full transition", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span>
                        <span className={on ? "text-[#8A6A33] dark:text-[#C6A15B]" : "text-black/50 dark:text-white/50"}>{on ? T.on[L] : T.off[L]}</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-black/70 dark:text-white/70">{n.what[L]}</p>
                  <button type="button" aria-expanded={open === n.id} onClick={() => setOpen(open === n.id ? null : n.id)} className="mt-1 -mb-2 flex min-h-11 items-center gap-2 text-left text-[13px] text-[#8A6A33] md:hidden dark:text-[#C6A15B]">{T.det[L]} <span aria-hidden className={cn("transition-transform", open === n.id && "rotate-180")}>⌄</span></button>
                  <p className={cn(open !== n.id && "max-md:hidden", "mt-3 rounded-lg bg-black/[0.03] px-3 py-2 text-[13px] leading-relaxed dark:bg-white/[0.05]")}><span className="mr-1 text-[10px] tracking-[0.18em] text-black/45 uppercase dark:text-white/45">{T.where[L]}:</span>{n.where[L]}</p>
                  <div className={cn(open !== n.id && "max-md:hidden", "mt-3 flex flex-wrap gap-2")}>
                    {page && <a href={page} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); leaveAdmin(page); }} className={btnGhost}><Icon name="external" className="h-4 w-4" /> {T.open[L]}</a>}
                    {n.page && !page && <span className="inline-flex items-center px-1 font-mono text-[12px] text-black/45 dark:text-white/45">{n.page}</span>}
                    {n.admin && <a href={`/${L}${n.admin}`} className={btnGhost}><Icon name="settings" className="h-4 w-4" /> {n.admin === "/admin/labtest" ? T.tryIt[L] : T.settings[L]}</a>}
                    {cn2.on && forClients(n) && <button type="button" aria-pressed={!cn2.hide.includes(n.id)} onClick={() => void saveClient({ ...cn2, hide: cn2.hide.includes(n.id) ? cn2.hide.filter((x) => x !== n.id) : [...cn2.hide, n.id] })} className={cn(btnGhost, cn2.hide.includes(n.id) && "opacity-60")}><Icon name="users" className="h-4 w-4" /> {cn2.hide.includes(n.id) ? T.clHide[L] : T.clShow[L]}</button>}
                    {n.toggle?.set === "feature" && <a href={`/${L}/admin/extras?tab=switches#f-${n.toggle.key}`} className={btnGhost}><Icon name="eye" className="h-4 w-4" /> {T.sw[L]}</a>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {list.length > max && <p className="text-center"><button type="button" onClick={() => setMax((m) => m + PAGE)} className={btnGhost}>{T.more[L]} ({list.length - max})</button></p>}
    </div>
  );
}
