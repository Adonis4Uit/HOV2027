"use client";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { WHERE_UI } from "@/lib/text-kind";
import type { Area, Lg, TextHit } from "@/lib/text-search";

const LANGS: Lg[] = ["pl", "en", "it"], AREAS: Area[] = ["site", "panel", "content", "reports"], ICON: Record<Area, IconName> = { site: "globe", panel: "dashboard", content: "journal", reports: "reading" };
const T = {
  it: { ph: "Scrivi una parola o una frase, per esempio «Calcola la tua Venere»", lead: "Cerca in tutti i testi: pagine del sito, pannello, articoli, capi, impostazioni, report e letture. Ti dice in che lingua è, dove si vede e dove si cambia.", areas: { site: "Testi del sito", panel: "Testi del pannello e degli strumenti", content: "Articoli, capi, impostazioni", reports: "Report e letture" }, langs: "Lingue", exact: "Maiuscole e accenti come scritti", none: "Nessun testo trovato. Prova con meno parole.", busy: "Cerco…", all: "In tutte le pagine", where: "Dove si vede", edit: "Modifica", copy: "Copia", copied: "Copiato", also: "Nelle altre lingue", edited: "modificato da te", more: "Mostra tutti", found: "trovati", code: "Testo scritto nel programma: per cambiarlo chiedilo a chi sviluppa il sito. Riferimento:", err: "Non ha risposto. Riprova." },
  en: { ph: "Type a word or a sentence, for example “Find your Venus”", lead: "Search every text: pages of the site, dashboard, articles, pieces, settings, reports and readings. It tells you the language, where it shows and where to change it.", areas: { site: "Texts of the site", panel: "Texts of the dashboard and tools", content: "Articles, pieces, settings", reports: "Reports and readings" }, langs: "Languages", exact: "Capitals and accents as typed", none: "No text found. Try fewer words.", busy: "Searching…", all: "On every page", where: "Where it shows", edit: "Edit", copy: "Copy", copied: "Copied", also: "In the other languages", edited: "edited by you", more: "Show all", found: "found", code: "Text written in the program: to change it ask whoever develops the site. Reference:", err: "No answer. Try again." },
  pl: { ph: "Wpisz słowo albo zdanie, na przykład „Oblicz swoją Wenus”", lead: "Szukaj we wszystkich tekstach: strony, panel, artykuły, rzeczy, ustawienia, raporty i odczyty. Zobaczysz język, miejsce, gdzie tekst widać, i gdzie go zmienić.", areas: { site: "Teksty strony", panel: "Teksty panelu i narzędzi", content: "Artykuły, rzeczy, ustawienia", reports: "Raporty i odczyty" }, langs: "Języki", exact: "Wielkie litery i akcenty jak wpisano", none: "Nie znaleziono tekstu. Spróbuj mniej słów.", busy: "Szukam…", all: "Na każdej stronie", where: "Gdzie widać", edit: "Zmień", copy: "Kopiuj", copied: "Skopiowano", also: "W innych językach", edited: "zmieniony przez Ciebie", more: "Pokaż wszystkie", found: "znaleziono", code: "Tekst zapisany w programie: aby go zmienić, poproś osobę, która rozwija stronę. Miejsce:", err: "Brak odpowiedzi. Spróbuj ponownie." },
};
const fold = (s: string, x: boolean) => (x ? s : [...s].map((c) => { const f = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/[’‘]/g, "'").toLowerCase(); return f.length === c.length ? f : c; }).join(""));
function Mark({ s, q, x }: { s: string; q: string; x: boolean }) {
  const i = q ? fold(s, x).indexOf(fold(q, x)) : -1;
  return i < 0 ? <>{s}</> : <>{s.slice(0, i)}<mark className="rounded bg-[#F4DDA0] px-0.5 text-black">{s.slice(i, i + q.length)}</mark>{s.slice(i + q.length)}</>;
}

/** Admin › Content › Search everywhere (owner's request, 23/12: which text, in which language, where it is, one tap to get there). */
export function TextSearch({ lang, start = "" }: { lang: string; start?: string }) {
  const t = T[(lang in T ? lang : "en") as Lg];
  const [q, setQ] = useState(start), [areas, setAreas] = useState<Area[]>(AREAS), [langs, setLangs] = useState<Lg[]>(LANGS), [exact, setExact] = useState(false);
  const [res, setRes] = useState<{ hits: TextHit[]; total: Record<Area, number> } | null>(null), [state, setState] = useState<"" | "busy" | "err">(""), [big, setBig] = useState(false), [done, setDone] = useState("");
  const s = q.trim();
  useEffect(() => setBig(false), [s, areas, langs, exact]);
  useEffect(() => {
    if (s.length < 2) { setRes(null); setState(""); return; }
    const c = new AbortController();
    const id = window.setTimeout(async () => {
      setState("busy");
      try {
        const r = await fetch(`/api/admin/textsearch?${new URLSearchParams({ q: s, ui: lang, a: areas.join(","), l: langs.join(","), ...(exact ? { x: "1" } : {}), ...(big ? { n: "300" } : {}) })}`, { signal: c.signal, cache: "no-store" });
        if (!r.ok) throw new Error();
        setRes(await r.json()); setState("");
      } catch { if (!c.signal.aborted) setState("err"); }
    }, 350);
    return () => { clearTimeout(id); c.abort(); };
  }, [s, areas, langs, exact, big]);
  const flip = <K,>(a: K[], k: K, all: K[]) => { const n = a.includes(k) ? a.filter((x) => x !== k) : all.filter((x) => x === k || a.includes(x)); return n.length ? n : all; };
  const groups = useMemo(() => AREAS.map((k) => [k, (res?.hits ?? []).filter((h) => h.area === k)] as const).filter(([, l]) => l.length), [res]);
  const chip = (on: boolean) => cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm transition", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 text-black/60 dark:border-white/20 dark:text-white/60");
  // The browser jumps to the words on the page (text fragments), where it can.
  const jump = (h: TextHit, p: string) => `/${h.lang ?? lang}${p === "/" ? "" : p}${p.startsWith("/admin") || /[{<]/.test(h.text) ? "" : `#:~:text=${encodeURIComponent(h.text.replace(/^…|…$/g, "").split(/[.!?:;]/)[0]!.trim().split(" ").slice(0, 8).join(" "))}`}`;
  return (
    <div>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <label className="relative mt-4 block"><Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#B08D57]" /><input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.ph} aria-label={t.ph} className="h-14 w-full rounded-2xl border border-black/15 bg-white pr-4 pl-12 text-[16px] outline-none focus:border-[#B08D57] dark:border-white/15 dark:bg-white/5" /></label>
      <div className="mt-3 flex flex-wrap gap-2">{AREAS.map((k) => <button key={k} type="button" aria-pressed={areas.includes(k)} onClick={() => setAreas((a) => flip(a, k, AREAS))} className={chip(areas.includes(k))}><Icon name={ICON[k]} className="h-4 w-4" /> {t.areas[k]}{res && areas.includes(k) ? <b className="font-mono text-xs font-normal opacity-70">{res.total[k]}</b> : null}</button>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm text-black/50 dark:text-white/50">{t.langs}</span>{LANGS.map((k) => <button key={k} type="button" aria-pressed={langs.includes(k)} onClick={() => setLangs((a) => flip(a, k, LANGS))} className={cn(chip(langs.includes(k)), "font-mono uppercase")}>{k}</button>)}<label className="ml-2 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={exact} onChange={(e) => setExact(e.target.checked)} className="h-4 w-4 accent-[#B08D57]" /> {t.exact}</label></div>
      <p aria-live="polite" className="mt-5 min-h-5 text-sm text-black/55 dark:text-white/55">{state === "busy" ? t.busy : state === "err" ? t.err : res && s.length > 1 ? (res.hits.length ? "" : t.none) : ""}</p>
      {groups.map(([k, list]) => (
        <section key={k} className="mt-3 mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-lg"><Icon name={ICON[k]} className="h-5 w-5 text-[#B08D57]" /> {t.areas[k]} <span className="text-sm text-black/45 dark:text-white/45">{res!.total[k]} {t.found}</span></h2>
          <ul className="space-y-2.5">
            {list.map((h, i) => {
              const others = LANGS.filter((l) => l !== h.lang && h.also?.[l]);
              return (
                <li key={`${h.key}${i}`} className="min-w-0 rounded-xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-[15px] leading-relaxed [overflow-wrap:anywhere]"><Mark s={h.text} q={s} x={exact} /></p>
                  <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-black/50 dark:text-white/50">{h.lang && <span className="rounded bg-[#B08D57]/20 px-1.5 py-0.5 font-mono text-[11px] text-black/80 uppercase dark:text-white/80">{h.lang}</span>}<span className="min-w-0 font-mono text-[11px] [overflow-wrap:anywhere]">{h.title}</span>{h.edited && <span>{t.edited}</span>}</p>
                  {h.part && <p className="mt-1 text-[13px] leading-snug text-black/70 [overflow-wrap:anywhere] dark:text-white/70">({WHERE_UI[(lang in WHERE_UI ? lang : "en") as Lg].part} {h.part})</p>}
                  {others.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-sm text-black/60 dark:text-white/60">{t.also}</summary><dl className="mt-2 space-y-1.5 text-sm">{others.map((l) => <div key={l} className="flex gap-2.5"><dt className="font-mono text-[11px] leading-5 uppercase opacity-60">{l}</dt><dd className="min-w-0 [overflow-wrap:anywhere]">{h.also![l]}</dd></div>)}</dl></details>}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    {h.edit && <Link href={h.edit} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#17151A] px-4 text-white dark:bg-[#C6A15B] dark:text-black"><Icon name="edit" className="h-4 w-4" /> {t.edit}</Link>}
                    {h.where.map((p) => <a key={p} href={jump(h, p)} target="_blank" rel="noreferrer" title={t.where} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-black/10 px-3 hover:border-[#B08D57] dark:border-white/15"><Icon name="external" className="h-3.5 w-3.5 text-[#B08D57]" /> <span className="font-mono text-xs">{h.all ? t.all : p}</span></a>)}
                    <button type="button" onClick={() => { void navigator.clipboard.writeText(h.text).then(() => { setDone(`${h.key}${i}`); window.setTimeout(() => setDone(""), 1500); }).catch(() => {}); }} className="min-h-10 px-2 text-black/60 underline underline-offset-4 dark:text-white/60">{done === `${h.key}${i}` ? t.copied : t.copy}</button>
                  </div>
                  {h.area === "panel" && <p className="mt-2 text-xs text-black/45 dark:text-white/45">{t.code} <span className="font-mono">{h.key}</span></p>}
                </li>
              );
            })}
          </ul>
          {res!.total[k] > list.length && !big && <button type="button" onClick={() => setBig(true)} className="mt-3 min-h-10 rounded-lg border border-black/10 px-4 text-sm dark:border-white/15">{t.more} ({res!.total[k]})</button>}
        </section>
      ))}
    </div>
  );
}
