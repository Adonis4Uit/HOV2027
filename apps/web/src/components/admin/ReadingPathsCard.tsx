"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { PATHS, type L3, type ReadingPath, type ReadingPaths } from "@/lib/reading-paths-set";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

export type PathPost = { slug: string; title: string; live: boolean };
const LANGS = ["pl", "en", "it"] as const;
const T = {
  it: { title: "Percorsi di lettura", lead: "Alcuni articoli da leggere in fila, nel Journal e nella HOV APP. Scegli gli articoli e il loro ordine; un articolo non pubblicato viene saltato.", name: "Titolo", text: "Una riga di presentazione", posts: "Articoli, in ordine", add: "Aggiungi un articolo…", up: "Più su", down: "Più giù", out: "Togli", neu: "Nuovo percorso", del: "Elimina il percorso", on: "Visibile", off: "Nascosto", save: "Salva i percorsi", back: "Torna ai percorsi di House of Venus", saved: "Percorsi salvati", few: "Servono almeno due articoli pubblicati: per ora questo percorso non si vede.", draft: "non pubblicato", none: "Senza titolo", noTitle: "Dai un titolo a ogni percorso, almeno in una lingua." },
  en: { title: "Reading paths", lead: "A few posts to be read in a row, in the Journal and in the HOV APP. Choose the posts and their order; a post that is not published is skipped.", name: "Title", text: "One line of introduction", posts: "Posts, in order", add: "Add a post…", up: "Up", down: "Down", out: "Remove", neu: "New path", del: "Delete the path", on: "Visible", off: "Hidden", save: "Save the paths", back: "Back to the paths of House of Venus", saved: "Paths saved", few: "At least two published posts are needed: for now this path is not shown.", draft: "not published", none: "Untitled", noTitle: "Give every path a title, in one language at least." },
  pl: { title: "Ścieżki czytania", lead: "Kilka artykułów do przeczytania po kolei, w Journalu i w HOV APP. Wybierz artykuły i ich kolejność; nieopublikowany artykuł jest pomijany.", name: "Tytuł", text: "Jedno zdanie wstępu", posts: "Artykuły, po kolei", add: "Dodaj artykuł…", up: "Wyżej", down: "Niżej", out: "Usuń", neu: "Nowa ścieżka", del: "Usuń ścieżkę", on: "Widoczna", off: "Ukryta", save: "Zapisz ścieżki", back: "Wróć do ścieżek House of Venus", saved: "Ścieżki zapisane", few: "Potrzebne są co najmniej dwa opublikowane artykuły: na razie tej ścieżki nie widać.", draft: "nieopublikowany", none: "Bez tytułu", noTitle: "Nadaj każdej ścieżce tytuł, choć w jednym języku." },
};

/** Admin › Journal › Reading paths. */
export function ReadingPathsCard({ set, posts }: { set: ReadingPaths; posts: PathPost[] }) {
  const loc = useLocale() as keyof L3, t = T[loc] ?? T.en, toast = useToast(), [pending, start] = useTransition();
  const [list, setList] = useState<ReadingPath[]>(set.list ?? PATHS), [own, setOwn] = useState(!!set.list), [at, setAt] = useState(0), [sure, setSure] = useState(false), p = list[at];
  const change = (x: Partial<ReadingPath>) => setList(list.map((q, i) => (i === at ? { ...q, ...x } : q)));
  const say = (x: Partial<L3>) => x[loc] || x.en || x.pl || x.it || "", post = (s: string) => posts.find((x) => x.slug === s);
  const store = (next: ReadingPath[] | null) => start(async () => { const r = await setSetting("reading_paths", next ? { list: next } : {}); if (r.ok) { setOwn(!!next); if (!next) { setList(PATHS); setAt(0); } toast(t.saved); } else toast(r.error, "error"); });
  const move = (i: number, d: number) => { const s = [...p!.slugs], [x] = s.splice(i, 1); s.splice(i + d, 0, x!); change({ slugs: s }); };
  return (
    <Card title={t.title}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div className="space-y-1.5">
          {list.map((q, i) => <button key={q.id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setSure(false); }} className={cn("block w-full rounded-xl border p-3.5 text-left", i === at ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 hover:border-black/30 dark:border-white/12 dark:hover:border-white/35")}><span className="block text-[15px] leading-snug">{say(q.title) || t.none}</span><span className="mt-1 block text-xs text-black/55 dark:text-white/55">{q.off ? t.off : t.on}, {q.slugs.length}</span></button>)}
          <button type="button" onClick={() => { setList([...list, { id: `p${Date.now().toString(36)}`, title: {}, lead: {}, slugs: [] }]); setAt(list.length); }} className={cn(btnGhost, "mt-3")}>+ {t.neu}</button>
        </div>
        {p && <div key={p.id} className="space-y-4">
          {LANGS.map((l) => <div key={l} className="grid gap-3 sm:grid-cols-2"><Field label={`${t.name} ${l.toUpperCase()}`}><input value={p.title[l] ?? ""} maxLength={90} onChange={(e) => change({ title: { ...p.title, [l]: e.target.value } })} className={inputClass} /></Field><Field label={`${t.text} ${l.toUpperCase()}`}><textarea rows={2} value={p.lead[l] ?? ""} maxLength={240} onChange={(e) => change({ lead: { ...p.lead, [l]: e.target.value } })} className={textareaClass} /></Field></div>)}
          <div>
            <p className="mb-2 text-sm font-medium">{t.posts}</p>
            <ol className="divide-y divide-black/8 border-y border-black/8 dark:divide-white/10 dark:border-white/10">
              {p.slugs.map((s, i) => <li key={s} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 text-sm"><span className="w-5 tabular-nums opacity-60">{i + 1}</span><span className="min-w-40 flex-1">{post(s)?.title ?? s}{!post(s)?.live && <span className="opacity-60"> ({t.draft})</span>}</span><span className="flex gap-1.5"><button type="button" disabled={!i} aria-label={t.up} title={t.up} onClick={() => move(i, -1)} className={cn(btnGhost, "h-9 w-9 px-0 disabled:opacity-30")}>↑</button><button type="button" disabled={i === p.slugs.length - 1} aria-label={t.down} title={t.down} onClick={() => move(i, 1)} className={cn(btnGhost, "h-9 w-9 px-0 disabled:opacity-30")}>↓</button><button type="button" onClick={() => change({ slugs: p.slugs.filter((x) => x !== s) })} className={cn(btnGhost, "h-9 text-xs")}>{t.out}</button></span></li>)}
            </ol>
            {p.slugs.length < 12 && <select value="" aria-label={t.add} onChange={(e) => { if (e.target.value) change({ slugs: [...p.slugs, e.target.value] }); }} className={cn(inputClass, "mt-3")}><option value="">{t.add}</option>{posts.filter((x) => !p.slugs.includes(x.slug)).map((x) => <option key={x.slug} value={x.slug}>{x.title}{x.live ? "" : ` (${t.draft})`}</option>)}</select>}
            {p.slugs.filter((s) => post(s)?.live).length < 2 && <p className="mt-3 text-xs text-black/60 dark:text-white/60">{t.few}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="mr-2 flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={!p.off} onChange={(e) => change({ off: !e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{t.on}</label>
            <button type="button" onClick={() => { if (!sure) return setSure(true); setSure(false); setList(list.filter((_, i) => i !== at)); setAt(0); }} className={btnDanger}>{t.del}{sure ? "?" : ""}</button>
          </div>
        </div>}
      </div>
      <div className="mt-7 flex flex-wrap gap-2 border-t border-black/10 pt-5 dark:border-white/12">
        <button type="button" disabled={pending} onClick={() => { if (list.some((q) => !say(q.title).trim())) return toast(t.noTitle, "error"); store(list); }} className={btnPrimary}>{t.save}</button>
        {own && <button type="button" disabled={pending} onClick={() => store(null)} className={btnGhost}>{t.back}</button>}
      </div>
    </Card>
  );
}
