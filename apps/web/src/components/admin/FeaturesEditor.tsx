"use client";
/** Every switch of the house in one place: by subject, with a search over names, words and settings (Admin › Options, Extras › Switches, HOV APP › Features). */
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { ADMIN_TOOLS } from "@/lib/admin-index";
import { cn } from "@/lib/cn";
import { FEATURE_DEFS, FEATURES_DEFAULT, type Features } from "@/lib/features";
import { NEWS_ALL } from "@/lib/news-all";
import { TOPICS, topicOf } from "@/lib/option-topics";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnGhost, Card, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
const T = {
  title: { pl: "Przełączniki", en: "Switches", it: "Interruttori" },
  lead: { pl: "Zapis jest natychmiastowy, na stronie i w aplikacji.", en: "It saves at once, on the site and in the app.", it: "Si salva subito, sul sito e nell'app." },
  find: { pl: "Szukaj: matryca, menu, cena, telefon…", en: "Search: matrix, menu, price, phone…", it: "Cerca: matrice, menu, prezzo, telefono…" },
  all: { pl: "Wszystkie", en: "All", it: "Tutti" }, on: { pl: "Włączone", en: "On", it: "Accesi" }, off: { pl: "Wyłączone", en: "Off", it: "Spenti" }, changed: { pl: "Zmienione przez Ciebie", en: "Changed by you", it: "Cambiati da te" },
  topics: { pl: "Temat", en: "Subject", it: "Argomento" }, state: { pl: "Stan", en: "State", it: "Stato" },
  defOn: { pl: "domyślnie włączone", en: "on by default", it: "di serie acceso" }, defOff: { pl: "domyślnie wyłączone", en: "off by default", it: "di serie spento" }, since: { pl: "od", en: "since", it: "dal" }, see: { pl: "Zobacz stronę", en: "See the page", it: "Vedi la pagina" },
  settings: { pl: "Ustawienia, które pasują", en: "Settings that match", it: "Impostazioni che corrispondono" },
  none: { pl: "Nic nie pasuje. Spróbuj innego słowa.", en: "Nothing matches. Try another word.", it: "Nessun risultato. Prova con un'altra parola." }, clear: { pl: "Wyczyść filtry", en: "Clear the filters", it: "Togli i filtri" },
  reset: { pl: "Przywróć domyślne", en: "Back to defaults", it: "Torna ai predefiniti" }, sure: { pl: "Przywrócić wszystkie {n}?", en: "Reset all {n}?", it: "Ripristinare tutti e {n}?" }, saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
} as const;
const NEWS = new Map(NEWS_ALL.flatMap((n) => (n.toggle?.set === "feature" ? [[n.toggle.key, n] as const] : [])));
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");

export function FeaturesEditor({ initial, only }: { initial: Features; /** Only these subjects (Admin › Astro, Num, Matrix & Tarot). */ only?: string[] }) {
  const topicsHere = only ? TOPICS.filter((t) => only.includes(t.id)) : TOPICS;
  const loc = useLocale(), L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const [f, setF] = useState<Features>(initial);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [state, setState] = useState<"all" | "on" | "off" | "changed">("all");
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  // #f-<switch> (search, What's new): that switch comes into view. #t-<subject>: only that subject.
  useEffect(() => {
    const go = () => {
      const h = window.location.hash;
      if (h.startsWith("#t-") && TOPICS.some((t) => t.id === h.slice(3))) setTopic(h.slice(3));
      if (h.startsWith("#f-")) window.setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    };
    go(); window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const save = (next: Features) => {
    const before = f;
    setF(next);
    start(async () => {
      const r = await setSetting("features", next);
      if (r.ok) toast(T.saved[L]);
      else { setF(before); toast((r as { error?: string }).error ?? "Error", "error"); }
    });
  };
  const words = plain(q).split(/\s+/).filter(Boolean);
  const hit = (hay: string) => { const h = plain(hay); return words.every((w) => h.includes(w)); };
  const rows = useMemo(() => FEATURE_DEFS.filter((d) => !only || only.includes(topicOf(d.key).id)).map((d) => { const t = topicOf(d.key); return { d, t, hay: `${d.label.pl} ${d.label.en} ${d.label.it} ${d.hint.pl} ${d.hint.en} ${d.hint.it} ${d.key} ${t.name.pl} ${t.name.en} ${t.name.it} ${t.words}` }; }), [only]);
  const list = rows.filter((r) => hit(r.hay) && (state === "all" || (state === "on" ? f[r.d.key] : state === "off" ? !f[r.d.key] : f[r.d.key] !== r.d.on)));
  const shown = list.filter((r) => !topic || r.t.id === topic);
  const tools = words.length && !only ? ADMIN_TOOLS.filter((x) => hit(`${x.title.pl} ${x.title.en} ${x.title.it} ${x.info[L]} ${x.crumb.map((c) => c[L]).join(" ")} ${x.kw ?? ""}`)).slice(0, 12) : [];
  const chip = (on: boolean) => cn("inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm transition", on ? "border-transparent bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/10");
  const row = "hov-noscrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap";
  const n = rows.filter(({ d }) => f[d.key] !== d.on).length;
  return (
    <Card title={`${T.title[L]} (${rows.length})`}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{T.lead[L]}</p>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.find[L]} aria-label={T.find[L]} className={cn(inputClass, "h-12 w-full text-base")} />
      <div role="group" aria-label={T.state[L]} className={cn(row, "mt-3")}>
        {(["all", "on", "off", "changed"] as const).map((s) => <button key={s} type="button" aria-pressed={state === s} onClick={() => setState(s)} className={chip(state === s)}>{T[s][L]}{s === "changed" && n > 0 && <span className="font-mono text-xs opacity-60">{n}</span>}</button>)}
      </div>
      <div role="group" aria-label={T.topics[L]} className={cn(row, "mt-2")}>
        <button type="button" aria-pressed={!topic} onClick={() => setTopic("")} className={chip(!topic)}>{T.all[L]} <span className="font-mono text-xs opacity-60">{list.length}</span></button>
        {topicsHere.length > 1 && topicsHere.map((t) => { const c = list.filter((r) => r.t.id === t.id).length; return <button key={t.id} type="button" aria-pressed={topic === t.id} disabled={!c && topic !== t.id} onClick={() => setTopic(topic === t.id ? "" : t.id)} className={cn(chip(topic === t.id), "disabled:opacity-35")}><Icon name={t.icon} className="h-4 w-4" />{t.name[L]} <span className="font-mono text-xs opacity-60">{c}</span></button>; })}
      </div>

      {tools.length > 0 && (
        <section className="mt-6 rounded-xl border border-black/10 p-4 dark:border-white/10">
          <h3 className="text-sm font-medium text-[#8A6A33] dark:text-[#C6A15B]">{T.settings[L]}</h3>
          <ul className="mt-2 grid gap-1 md:grid-cols-2">
            {tools.map((x) => <li key={x.id}><Link href={x.href} className="flex min-h-11 items-start gap-3 rounded-lg p-2 hover:bg-black/[0.04] dark:hover:bg-white/10"><Icon name={x.icon} className="mt-0.5 h-4 w-4 shrink-0 text-[#B08D57]" /><span className="min-w-0 text-sm">{x.title[L]}<span className="block text-xs text-black/50 dark:text-white/50">{x.crumb.map((c) => c[L]).join(" › ")}</span></span></Link></li>)}
          </ul>
        </section>
      )}
      {!shown.length && (!tools.length || topic || state !== "all") && <div className="mt-6 text-sm"><p>{T.none[L]}</p><button type="button" onClick={() => { setQ(""); setTopic(""); setState("all"); }} className={cn(btnGhost, "mt-3")}>{T.clear[L]}</button></div>}

      <div className="mt-6">
        {topicsHere.filter((t) => shown.some((r) => r.t.id === t.id)).map((t) => (
          <section key={t.id} id={`t-${t.id}`} className="mb-6 rounded-xl border border-black/10 p-4 dark:border-white/10">
            <h3 className="flex items-center gap-2 text-base font-medium"><Icon name={t.icon} className="h-5 w-5 text-[#B08D57]" />{t.name[L]}</h3>
            <div className="mt-1 grid gap-x-12 lg:grid-cols-2">
            {shown.filter((r) => r.t.id === t.id).map(({ d }) => {
              const on = f[d.key], news = NEWS.get(d.key), page = news?.page ?? t.page;
              return (
                <div key={d.key} id={`f-${d.key}`} className="flex scroll-mt-24 items-start justify-between gap-4 border-b border-black/5 py-3 last:border-0 target:rounded-lg target:bg-[#C6A15B]/15 target:px-2 target:ring-2 target:ring-[#C6A15B] dark:border-white/10">
                  <div className="min-w-0">
                    <p className="text-sm font-medium" id={`fl-${d.key}`}>{d.label[L]}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{d.hint[L]}</p>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-black/50 dark:text-white/50"><span className={cn(on !== d.on && "text-[#8A6A33] dark:text-[#C6A15B]")}>{d.on ? T.defOn[L] : T.defOff[L]}</span>{news && <span>{T.since[L]} {new Date(`${news.date}T12:00:00`).toLocaleDateString(L, { day: "numeric", month: "short" })}</span>}{page && <a href={`/${L}${page === "/" ? "" : page}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">{T.see[L]}</a>}</p>
                  </div>
                  <button type="button" role="switch" aria-checked={on} aria-labelledby={`fl-${d.key}`} disabled={pending} onClick={() => save({ ...f, [d.key]: !on })} className="-m-2 shrink-0 p-2">
                    <span className={cn("relative block h-6 w-11 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/20 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span>
                  </button>
                </div>
              );
            })}
            </div>
          </section>
        ))}
      </div>
      <button type="button" disabled={pending || !n} className={cn(btnGhost, "disabled:opacity-40")} onClick={() => { if (!sure) { setSure(true); window.setTimeout(() => setSure(false), 4000); return; } setSure(false); save(only ? { ...f, ...Object.fromEntries(rows.map(({ d }) => [d.key, d.on])) } : FEATURES_DEFAULT); }}>{sure ? T.sure[L].replace("{n}", String(n)) : T.reset[L]}</button>
    </Card>
  );
}
