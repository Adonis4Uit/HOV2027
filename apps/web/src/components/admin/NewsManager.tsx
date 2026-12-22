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
import { AREAS, NEWS, type NewsArea, type NewsItem } from "@/lib/whats-new";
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
  status: { pl: "Pokaż", en: "Show", it: "Mostra" },
  onOnly: { pl: "tylko włączone", en: "on only", it: "solo accesi" },
  offOnly: { pl: "tylko wyłączone", en: "off only", it: "solo spenti" },
  cl: { pl: "Nowości dla klientek", en: "News for clients", it: "Novità per le clienti" },
  clLead: { pl: "Publiczna strona z najnowszymi rzeczami (link w stopce, w Extra i w wyszukiwarce). Nowości panelu nigdy się tam nie pojawiają, a wyłączone funkcje znikają same.", en: "A public page with the latest things (linked in the footer, in Extra and in the search). News of the dashboard never appears there, and features switched off leave by themselves.", it: "Una pagina pubblica con le ultime cose (link nel piè di pagina, in Extra e nella ricerca). Le novità del pannello non compaiono mai, e le funzioni spente spariscono da sole." },
  clOpen: { pl: "Zobacz stronę", en: "See the page", it: "Vedi la pagina" }, clCount: { pl: "Ile pokazać", en: "How many to show", it: "Quante mostrarne" }, clHidden: { pl: "ukrytych przez Ciebie", en: "hidden by you", it: "nascoste da te" }, clReset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  clShow: { pl: "Widoczna dla klientek", en: "Clients see it", it: "Visibile alle clienti" }, clHide: { pl: "Ukryta przed klientkami", en: "Hidden from clients", it: "Nascosta alle clienti" },
  more: { pl: "Pokaż więcej", en: "Show more", it: "Mostra altre" },
  det: { pl: "Gdzie jest i ustawienia", en: "Where it is and settings", it: "Dove si trova e impostazioni" },
  count: { pl: "nowości", en: "items", it: "novità" },
} as const;
const PAGE = 24;
const SEEN = "hov-news-seen", VIEW = "hov-news-view";

/** The list of new features, grouped by day, with filters, links and live on/off switches. */
export function NewsManager({ plus, lab, podcast, capsule, pieceDay, features, client }: { client: ClientNews; plus: VenusPlus; lab: LabSettings; podcast: Podcast; capsule: Record<string, unknown>; pieceDay: Record<string, unknown>; features: Features }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [area, setArea] = useState<NewsArea | "all">("all");
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "on" | "off">("all");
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
    try { const s = JSON.parse(sessionStorage.getItem(VIEW) ?? "null") as { area: NewsArea | "all"; q: string; only: "all" | "on" | "off" } | null; if (s) { setArea(s.area); setQ(s.q); setOnly(s.only); } } catch { /* storage blocked */ }
    setBack(true);
  }, []);
  useEffect(() => { if (back) try { sessionStorage.setItem(VIEW, JSON.stringify({ area, q, only })); } catch { /* storage blocked */ } }, [back, area, q, only]);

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

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return NEWS.filter((n) => (area === "all" || n.area === area) && (only === "all" || (isOn(n) ?? true) === (only === "on")) && (!s || `${n.title[L]} ${n.what[L]} ${n.where[L]} ${n.page ?? ""}`.toLowerCase().includes(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, q, only, st, L]);
  const [max, setMax] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setMax(PAGE), [area, q, only]);
  const shown = useMemo(() => list.slice(0, max), [list, max]);
  const days = useMemo(() => [...new Set(shown.map((n) => n.date))], [shown]);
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
        <div className="hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          <button type="button" onClick={() => setArea("all")} className={pill(area === "all")}>{T.all[L]} <span className="ml-1 font-mono text-[10px] opacity-60">{NEWS.length}</span></button>
          {(Object.keys(AREAS) as NewsArea[]).map((a) => (
            <button key={a} type="button" onClick={() => setArea(a)} className={pill(area === a)}>{AREAS[a][L]} <span className="ml-1 font-mono text-[10px] opacity-60">{NEWS.filter((n) => n.area === a).length}</span></button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search[L]} className={cn(inputClass, "w-full sm:w-72")} />
          <select value={only} onChange={(e) => setOnly(e.target.value as typeof only)} className={cn(inputClass, "w-auto")}>
            <option value="all">{T.status[L]}: {T.all[L]}</option>
            <option value="on">{T.status[L]}: {T.onOnly[L]}</option>
            <option value="off">{T.status[L]}: {T.offOnly[L]}</option>
          </select>
          <span className="text-xs text-black/45 dark:text-white/45">{list.length} {T.count[L]}</span>
        </div>
      </div>

      {days.map((d) => (
        <section key={d}>
          <h2 className="mb-3 text-[11px] tracking-[0.24em] text-[#8A6A33] uppercase first-letter:uppercase dark:text-[#C6A15B]">{dayName(d)}</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {shown.filter((n) => n.date === d).map((n) => {
              const on = isOn(n);
              const page = n.page ? href(n.page) : null;
              const fresh = seen !== null && !seen.includes(n.id);
              return (
                <li key={n.id} className="flex flex-col rounded-xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.2em] text-black/45 uppercase dark:text-white/45">
                        {AREAS[n.area][L]}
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
