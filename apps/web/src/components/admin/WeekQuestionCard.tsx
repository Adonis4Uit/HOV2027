"use client";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { houseQuestion, type L3, type WeekQuestions } from "@/lib/week-question";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const LANGS = ["pl", "en", "it"] as const;
type Row = { id: string; body: string; hidden: boolean; created_at: string; author: { display_name: string } | null };
const T = {
  it: { title: "La domanda della settimana", lead: "Ogni settimana il Salotto e la HOV APP mostrano una domanda. Qui ci sono questa settimana e le prossime: scrivi la tua nelle tre lingue, oppure lascia vuoto per quella di House of Venus (in grigio).", now: "Questa settimana", own: "Tua", house: "Di House of Venus", save: "Salva la domanda", back: "Torna a quella di House of Venus", saved: "Domanda salvata", answers: "Risposte", none: "Ancora nessuna risposta.", hide: "Nascondi", show: "Mostra", see: "Apri la pagina", all3: "Scrivila in tutte e tre le lingue, così la leggono tutte.", err: "Le risposte non si sono caricate." },
  en: { title: "The question of the week", lead: "Every week the Salon and the HOV APP show one question. Here are this week and the next ones: write your own in the three languages, or leave it empty for the one of House of Venus (in grey).", now: "This week", own: "Yours", house: "Of House of Venus", save: "Save the question", back: "Back to the one of House of Venus", saved: "Question saved", answers: "Answers", none: "No answers yet.", hide: "Hide", show: "Show", see: "Open the page", all3: "Write it in all three languages, so that everybody can read it.", err: "The answers could not be loaded." },
  pl: { title: "Pytanie tygodnia", lead: "Co tydzień Salon i HOV APP pokazują jedno pytanie. Tu są ten tydzień i kolejne: wpisz własne w trzech językach albo zostaw puste, żeby użyć pytania House of Venus (szary tekst).", now: "Ten tydzień", own: "Twoje", house: "House of Venus", save: "Zapisz pytanie", back: "Wróć do pytania House of Venus", saved: "Pytanie zapisane", answers: "Odpowiedzi", none: "Jeszcze nikt nie odpowiedział.", hide: "Ukryj", show: "Pokaż", see: "Otwórz stronę", all3: "Wpisz je w trzech językach, żeby każda mogła je przeczytać.", err: "Nie udało się wczytać odpowiedzi." },
};

/** Admin › Salon › Question of the week: the questions of the next weeks in three languages and the answers of the chosen one. */
export function WeekQuestionCard({ set, weeks }: { set: WeekQuestions; /** This week first; the dates are written on the server. */ weeks: { week: string; dates: string }[] }) {
  const loc = useLocale() as keyof L3, t = T[loc] ?? T.en, toast = useToast(), [pending, start] = useTransition();
  const first = weeks[0]!.week, [own, setOwn] = useState(set.own), [week, setWeek] = useState(first), [v, setV] = useState<Partial<L3>>(set.own[first] ?? {}), [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false);
  const base = houseQuestion(week);
  const load = useCallback(async () => {
    const { data, error } = await (supabaseBrowser().from("week_answers" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>).select("id, body, hidden, created_at, author:community_profiles(display_name)").eq("week", week).order("created_at", { ascending: false }).limit(100);
    setBad(!!error); setRows((data ?? []) as unknown as Row[]);
  }, [week]);
  useEffect(() => { setRows(null); void load(); }, [load]);
  const pick = (w: string) => { setWeek(w); setV(own[w] ?? {}); };
  const store = (next: WeekQuestions["own"]) => start(async () => { const r = await setSetting("week_questions", { own: next }); if (r.ok) { setOwn(next); toast(t.saved); } else toast(r.error, "error"); });
  const save = () => { const c = Object.fromEntries(LANGS.map((l) => [l, (v[l] ?? "").trim()]).filter(([, x]) => x)) as Partial<L3>; const rest = Object.fromEntries(Object.entries(own).filter(([k]) => k !== week)); store(Object.keys(c).length ? { ...rest, [week]: c } : rest); };
  const some = LANGS.some((l) => v[l]?.trim()), full = LANGS.every((l) => v[l]?.trim());
  return (
    <Card title={t.title}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ul className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
          {weeks.map(({ week: w, dates }, i) => { const mine = own[w]; return <li key={w}><button type="button" aria-pressed={w === week} onClick={() => pick(w)} className={cn("block w-full rounded-xl border p-3.5 text-left transition-colors", w === week ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 hover:border-black/30 dark:border-white/12 dark:hover:border-white/35")}><span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-black/55 dark:text-white/55"><span>{i === 0 ? `${t.now}, ` : ""}{dates}</span><span className={cn(mine && "font-medium text-[#8a6d2f] dark:text-[#E7CB93]")}>{mine ? t.own : t.house}</span></span><span className="mt-1 block text-[15px] leading-snug">{(mine?.[loc] || mine?.en || mine?.pl || mine?.it) ?? houseQuestion(w)[loc]}</span></button></li>; })}
        </ul>
        <div>
          <p className="mb-4 text-sm font-medium">{weeks.find((w) => w.week === week)?.dates}</p>
          <div className="space-y-4">{LANGS.map((l) => <Field key={l} label={l.toUpperCase()}><input value={v[l] ?? ""} maxLength={160} placeholder={base[l]} onChange={(e) => setV({ ...v, [l]: e.target.value })} className={inputClass} /></Field>)}</div>
          {some && !full && <p className="mt-3 text-xs text-black/60 dark:text-white/60">{t.all3}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
            {own[week] && <button type="button" disabled={pending} onClick={() => { setV({}); store(Object.fromEntries(Object.entries(own).filter(([k]) => k !== week))); }} className={btnGhost}>{t.back}</button>}
            <Link href="/salon/question" className={btnGhost}>{t.see}</Link>
          </div>
          <h3 className="mt-8 border-t border-black/10 pt-5 text-sm font-medium dark:border-white/12">{t.answers}{rows?.length ? ` (${rows.length})` : ""}</h3>
          {bad ? <p className="mt-3 text-sm opacity-70">{t.err}</p> : rows && !rows.length ? <p className="mt-3 text-sm opacity-70">{t.none}</p> : <ul className="mt-2 divide-y divide-black/8 dark:divide-white/10">{(rows ?? []).map((r) => <li key={r.id} className={cn("flex items-start justify-between gap-4 py-3 text-sm", r.hidden && "opacity-50")}><span className="min-w-0"><span className="block text-xs opacity-60">{r.author?.display_name ?? "—"}</span><span className="block break-words whitespace-pre-line">{r.body}</span></span><button type="button" onClick={async () => { const { error } = await (supabaseBrowser().from("week_answers" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>).update({ hidden: !r.hidden } as never).eq("id", r.id); if (error) toast(error.message, "error"); else void load(); }} className={cn(btnGhost, "h-8 shrink-0 text-xs")}>{r.hidden ? t.show : t.hide}</button></li>)}</ul>}
        </div>
      </div>
    </Card>
  );
}
