"use client";
/**
 * Idea 54 · Admin › HOV reports › Quality: an automatic mark for every finished report (lib/report-quality.ts), the weak ones first, with what is
 * wrong said in words; averages by model and by product, so one sees which model writes badly. Threshold and switch are saved in ai_gen.quality.
 */
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { gl, type GenOrder, type GenSettings } from "@/lib/gen";
import { genStart } from "@/lib/gen-client";
import { normalizePolicy } from "@/lib/gen-policy";
import { Q_MIN, type QKey, type QPart, type Quality, reportQuality } from "@/lib/report-quality";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ReportPreview } from "./ReportPreview";
import { btnGhost, Card } from "./ui";

type L = "pl" | "en" | "it";
const T = {
  it: { lead: "Ogni report finito riceve un voto da 0 a 100, senza IA e senza costi: lunghezza chiesta, lingua, titoli, finale, ripetizioni, quanto parla alla persona, frasi da macchina. Il voto non giudica il contenuto: dice da dove cominciare a guardare.", on: "Controllo di qualità acceso", min: "Segnala i report sotto", avg: "Media", bad: "Da rivedere", seen: "Report controllati", all: "Tutti", weak: "Solo da rivedere", tests: "Anche le prove", byModel: "Per modello", byProduct: "Per prodotto", open: "Apri e correggi", again: "Riscrivi", sure: "Riscrivere questo report? Il testo attuale verrà sostituito.", none: "Nessun report da rivedere.", empty: "Non c'è ancora nessun report finito.", words: "parole", test: "prova", edited: "corretto a mano", back: "Predefinito", why: "I sette controlli", loading: "Leggo i report…" },
  en: { lead: "Every finished report gets a mark from 0 to 100, with no AI and at no cost: length asked, language, titles, ending, repetitions, how much it speaks to the person, machine phrases. The mark does not judge the content: it says where to look first.", on: "Quality check on", min: "Flag the reports below", avg: "Average", bad: "To review", seen: "Reports checked", all: "All", weak: "Only to review", tests: "Tests too", byModel: "By model", byProduct: "By product", open: "Open and correct", again: "Write again", sure: "Write this report again? The present text will be replaced.", none: "No report to review.", empty: "There is no finished report yet.", words: "words", test: "test", edited: "corrected by hand", back: "Default", why: "The seven checks", loading: "Reading the reports…" },
  pl: { lead: "Każdy gotowy raport dostaje ocenę od 0 do 100, bez AI i bez kosztów: zamówiona długość, język, tytuły, zakończenie, powtórzenia, na ile mówi do osoby, zwroty maszyny. Ocena nie sądzi treści: mówi, gdzie zajrzeć najpierw.", on: "Kontrola jakości włączona", min: "Zaznacz raporty poniżej", avg: "Średnia", bad: "Do sprawdzenia", seen: "Sprawdzone raporty", all: "Wszystkie", weak: "Tylko do sprawdzenia", tests: "Także testy", byModel: "Według modelu", byProduct: "Według produktu", open: "Otwórz i popraw", again: "Napisz ponownie", sure: "Napisać ten raport ponownie? Obecny tekst zostanie zastąpiony.", none: "Brak raportów do sprawdzenia.", empty: "Nie ma jeszcze żadnego gotowego raportu.", words: "słów", test: "test", edited: "poprawiony ręcznie", back: "Domyślnie", why: "Siedem kontroli", loading: "Czytam raporty…" },
} as const;
const NAME: Record<L, Record<QKey, string>> = {
  it: { length: "Lunghezza", language: "Lingua", titles: "Titoli", ending: "Finale", repeats: "Ripetizioni", personal: "Personale", clean: "Pulizia" },
  en: { length: "Length", language: "Language", titles: "Titles", ending: "Ending", repeats: "Repetitions", personal: "Personal", clean: "Clean" },
  pl: { length: "Długość", language: "Język", titles: "Tytuły", ending: "Zakończenie", repeats: "Powtórzenia", personal: "Osobisty", clean: "Czystość" },
};
const LN: Record<L, Record<string, string>> = { it: { pl: "polacco", en: "inglese", it: "italiano" }, en: { pl: "Polish", en: "English", it: "Italian" }, pl: { pl: "polski", en: "angielski", it: "włoski" } };
/** What is wrong, in one short sentence. */
function say(p: QPart, l: L): string {
  const v = p.v, n = Number(v.n), long = n > Number(v.hi);
  const S: Record<L, Record<QKey, string>> = {
    it: { length: long ? `Troppo lungo: ${v.n} parole, ne erano chieste al massimo ${v.hi}.` : `Troppo corto: ${v.n} parole su almeno ${v.lo}.`, language: v.body !== v.want ? `Il testo è in ${LN.it[String(v.body)]}, doveva essere in ${LN.it[String(v.want)]}.` : `I titoli sono in ${LN.it[String(v.titles)]}, il testo in ${LN.it[String(v.want)]}.`, titles: Number(v.thin) && n >= Number(v.want) ? `Capitoli con pochissimo testo: ${v.thin}.` : `Titoli: ${v.n} su ${v.want} chiesti.`, ending: "Si ferma a metà frase.", repeats: Number(v.twice) ? `Frasi scritte due volte: ${v.twice}.` : `${v.share}% del testo si ripete.`, personal: Number(v.named) ? "Parla poco alla persona." : "Non usa mai il nome della persona.", clean: Number(v.slips) ? "Contiene frasi da macchina o campi non riempiti." : "Troppe frasi fatte («in conclusione», «non solo… ma»)." },
    en: { length: long ? `Too long: ${v.n} words, at most ${v.hi} were asked.` : `Too short: ${v.n} words out of at least ${v.lo}.`, language: v.body !== v.want ? `The text is in ${LN.en[String(v.body)]}, it should be in ${LN.en[String(v.want)]}.` : `The titles are in ${LN.en[String(v.titles)]}, the text in ${LN.en[String(v.want)]}.`, titles: Number(v.thin) && n >= Number(v.want) ? `Chapters with hardly any text: ${v.thin}.` : `Titles: ${v.n} of the ${v.want} asked.`, ending: "It stops in the middle of a sentence.", repeats: Number(v.twice) ? `Sentences written twice: ${v.twice}.` : `${v.share}% of the text repeats itself.`, personal: Number(v.named) ? "It hardly speaks to the person." : "It never uses the person's name.", clean: Number(v.slips) ? "It holds machine phrases or empty fields." : "Too many stock phrases («in conclusion», «not only… but»)." },
    pl: { length: long ? `Za długi: ${v.n} słów, miało być najwyżej ${v.hi}.` : `Za krótki: ${v.n} słów z co najmniej ${v.lo}.`, language: v.body !== v.want ? `Język tekstu: ${LN.pl[String(v.body)]}, a miał być ${LN.pl[String(v.want)]}.` : `Język tytułów: ${LN.pl[String(v.titles)]}, a tekstu: ${LN.pl[String(v.want)]}.`, titles: Number(v.thin) && n >= Number(v.want) ? `Rozdziały prawie bez tekstu: ${v.thin}.` : `Tytuły: ${v.n} z ${v.want} zamówionych.`, ending: "Urywa się w połowie zdania.", repeats: Number(v.twice) ? `Zdania napisane dwa razy: ${v.twice}.` : `${v.share}% tekstu się powtarza.`, personal: Number(v.named) ? "Mało mówi do osoby." : "Ani razu nie używa imienia osoby.", clean: Number(v.slips) ? "Zawiera zwroty maszyny albo puste pola." : "Za dużo gotowych zwrotów („podsumowując”, „nie tylko… ale”)." },
  };
  return S[l][p.k];
}

/** The mark of one order, with the length and the titles its product asks for today. */
export function qualityOf(o: Pick<GenOrder, "body" | "lang" | "product" | "input">, g: GenSettings): Quality | null {
  if (!o.body) return null;
  const p = g.products[o.product], k = normalizePolicy(g.policy).length / 100, w = p?.words ?? [1500, 2500];
  return reportQuality(o.body, { lang: o.lang, words: [Math.round(w[0] * k), Math.round(w[1] * k)], sections: String(p?.sections ?? "").split("\n").filter((x) => x.trim()).length, name: typeof o.input?.name === "string" ? o.input.name : null });
}
const tone = (s: number, min: number) => (s < min ? "border-red-500/60 text-red-700 dark:text-red-300" : s < 85 ? "border-amber-500/60 text-amber-700 dark:text-amber-300" : "border-emerald-600/50 text-emerald-700 dark:text-emerald-300");
export function QualityMark({ q, min = Q_MIN, big }: { q: Quality; min?: number; big?: boolean }) {
  return <span className={cn("inline-grid shrink-0 place-items-center rounded-full border-2 font-medium tabular-nums", big ? "h-14 w-14 text-lg" : "h-8 min-w-8 px-1.5 text-xs", tone(q.score, min))}>{q.score}</span>;
}

export function GenQuality({ g, banner, onSave }: { g: GenSettings; banner?: string; onSave: (q: NonNullable<GenSettings["quality"]>) => void }) {
  const lc = useLocale(), l = (["pl", "en", "it"].includes(lc) ? lc : "en") as L, t = T[l];
  const cfg = { on: g.quality?.on !== false, min: g.quality?.min ?? Q_MIN }, [min, setMin] = useState(cfg.min);
  const [rows, setRows] = useState<GenOrder[] | null>(null), [only, setOnly] = useState(true), [tests, setTests] = useState(true), [open, setOpen] = useState<string | null>(null), [pv, setPv] = useState<GenOrder | null>(null);
  const load = async () => { const { data } = await supabaseBrowser().from("gen_orders").select("*").eq("status", "ready").not("body", "is", null).order("ready_at", { ascending: false }).limit(300); setRows((data as GenOrder[] | null) ?? []); };
  useEffect(() => { if (cfg.on) void load(); }, [cfg.on]);
  const list = useMemo(() => (rows ?? []).filter((r) => tests || !r.is_test).map((r) => ({ r, q: qualityOf(r, g)! })).sort((a, b) => a.q.score - b.q.score), [rows, tests, g]);
  const bad = list.filter((x) => x.q.score < min), shown = only ? bad : list, avg = list.length ? Math.round(list.reduce((a, x) => a + x.q.score, 0) / list.length) : 0;
  const group = (f: (r: GenOrder) => string) => { const m = new Map<string, number[]>(); for (const x of list) { const k = f(x.r); m.set(k, [...(m.get(k) ?? []), x.q.score]); } return [...m].map(([k, v]) => ({ k, n: v.length, a: Math.round(v.reduce((a, b) => a + b, 0) / v.length) })).sort((a, b) => a.a - b.a); };
  const name = (r: GenOrder) => gl(g.products[r.product]?.title, l) || r.product, short = (m: string) => m.split("/").at(-1)!;
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/15 dark:border-white/20");
  return (
    <div className="space-y-5">
      <Card>
        <p className="max-w-3xl text-[15px] leading-relaxed text-black/70 dark:text-white/70">{t.lead}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-4">
          <button type="button" role="switch" aria-checked={cfg.on} onClick={() => onSave({ on: !cfg.on, min })} className="flex min-h-11 items-center gap-3 text-left text-[15px]"><span className={cn("relative inline-flex h-6 w-11 shrink-0 rounded-full transition", cfg.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition", cfg.on && "translate-x-5")} /></span>{t.on}</button>
          <label className="flex min-w-0 flex-1 basis-72 items-center gap-4 text-[15px]"><span className="shrink-0">{t.min}</span><input type="range" min={40} max={95} step={5} value={min} onChange={(e) => setMin(Number(e.target.value))} onPointerUp={() => onSave({ on: cfg.on, min })} onKeyUp={() => onSave({ on: cfg.on, min })} className="h-11 min-w-0 flex-1 accent-[#B08D57]" /><b className="w-8 text-right tabular-nums">{min}</b></label>
          {min !== Q_MIN && <button type="button" className={btnGhost} onClick={() => { setMin(Q_MIN); onSave({ on: cfg.on, min: Q_MIN }); }}>{t.back}: {Q_MIN}</button>}
        </div>
      </Card>
      {cfg.on && (!rows ? <Card><p className="text-sm text-black/60 dark:text-white/60">{t.loading}</p></Card> : !list.length ? <Card><p className="text-sm text-black/60 dark:text-white/60">{t.empty}</p></Card> : <>
        <dl className="grid grid-cols-3 gap-3 text-center">{([[t.avg, avg], [t.bad, bad.length], [t.seen, list.length]] as const).map(([k, v], i) => <div key={k} className="flex flex-col-reverse justify-end rounded-2xl border border-black/10 px-2 py-4 dark:border-white/10"><dt className="mt-1 text-[13px] leading-tight text-black/60 dark:text-white/60">{k}</dt><dd className={cn("text-3xl tabular-nums", i === 1 && v > 0 && "text-red-700 dark:text-red-300")}>{v}</dd></div>)}</dl>
        <div className="grid gap-5 lg:grid-cols-2">{([[t.byModel, group((r) => short(r.model ?? "?"))], [t.byProduct, group(name)]] as const).map(([title, rs]) => <Card key={title} title={title}><ul className="space-y-2.5">{rs.map((x) => <li key={x.k} className="grid grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-3 text-sm"><span className="min-w-0"><span className="flex justify-between gap-3"><span className="min-w-0 break-words">{x.k}</span><span className="shrink-0 text-black/50 dark:text-white/50">{x.n}</span></span><span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><span className={cn("block h-full rounded-full", x.a < min ? "bg-red-500" : x.a < 85 ? "bg-amber-500" : "bg-emerald-600")} style={{ width: `${x.a}%` }} /></span></span><b className="text-right tabular-nums">{x.a}</b></li>)}</ul></Card>)}</div>
        <Card>
          <div className="mb-4 flex flex-wrap gap-2"><button type="button" aria-pressed={only} onClick={() => setOnly(true)} className={chip(only)}>{t.weak} ({bad.length})</button><button type="button" aria-pressed={!only} onClick={() => setOnly(false)} className={chip(!only)}>{t.all} ({list.length})</button><label className="flex min-h-11 items-center gap-2 px-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#B08D57]" checked={tests} onChange={(e) => setTests(e.target.checked)} />{t.tests}</label></div>
          {!shown.length && <p className="py-3 text-[15px] text-black/60 dark:text-white/60">{t.none}</p>}
          <ul>{shown.map(({ r, q }) => (
            <li key={r.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 border-t border-black/10 py-4 first:border-0 dark:border-white/10">
              <QualityMark q={q} min={min} big />
              <div className="min-w-0">
                <p className="text-[15px] leading-snug"><b>#{r.number}</b> {r.title || name(r)}</p>
                <p className="mt-0.5 text-[13px] break-words text-black/55 dark:text-white/55">{[r.title && name(r), r.lang.toUpperCase(), `${q.words} ${t.words}`, short(r.model ?? "?"), r.ready_at && new Date(r.ready_at).toLocaleDateString(l), r.is_test && t.test, r.edited_at && t.edited].filter(Boolean).join(" · ")}</p>
                {q.weak.length > 0 && <ul className="mt-2 space-y-1 text-[15px] leading-snug">{q.weak.map((p) => <li key={p.k}>{say(p, l)}</li>)}</ul>}
                <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={btnGhost} onClick={() => setPv(r)}>{t.open}</button>{r.is_test && <button type="button" className={btnGhost} onClick={() => { if (confirm(t.sure)) void genStart(r.id, true).then(load); }}>{t.again}</button>}<button type="button" aria-expanded={open === r.id} className={btnGhost} onClick={() => setOpen(open === r.id ? null : r.id)}>{t.why}</button></div>
                {open === r.id && <dl className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">{q.parts.map((p) => <div key={p.k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-[13px]"><dt>{NAME[l][p.k]}</dt><dd aria-hidden className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${(p.pts / p.of) * 100}%` }} /></dd><dd className="text-right tabular-nums">{p.pts}/{p.of}</dd></div>)}</dl>}
              </div>
            </li>
          ))}</ul>
        </Card>
      </>)}
      {pv && <ReportPreview o={pv} g={g} banner={banner} onClose={() => setPv(null)} onSaved={() => void load()} />}
    </div>
  );
}
