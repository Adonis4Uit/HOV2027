"use client";
// Dashboard › Products › Questions (C4, 25/12): what people ask under a piece; the answer is written in the first person of the garment.
import Image from "next/image";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { aiErrText, askAi, jsonOf } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { cleanL3, LANGS3, sayL3, type L3p, type Lang3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fillL3, L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "./ui";

type Piece = { title: string; slug: string; images: string[] | null; fabric: string | null; color: string | null; condition: string | null; measurements: string | null; size: string | null; year: number | null; origin: string | null; note: string | null; flaws: unknown };
type Row = { id: string; name: string; locale: Lang3; question: string; question_i18n: L3p; answer: L3p; status: "new" | "published" | "hidden"; created_at: string; piece: Piece | null };
const T = {
  pl: { lead: "Pytanie widać na stronie rzeczy dopiero, gdy je opublikujesz. Odpowiadaj w pierwszej osobie, jakby mówiła sama rzecz: „Jestem miękka i trochę luźna w talii”.", tabs: ["Do odpowiedzi", "Opublikowane", "Ukryte"], none: "Tu nic nie ma.", q: "Pytanie", a: "Odpowiedź rzeczy", ph: "Jestem z wełny i trzymam ciepło…", pub: "Opublikuj", save: "Zapisz", hide: "Ukryj", del: "Usuń", sure: "Usunąć to pytanie na zawsze?", saved: "Zapisane. Osoba, która pytała, dostała powiadomienie.", saved2: "Zapisane.", draft: "Przygotuj szkic", busy: "Piszę…", need: "Najpierw napisz odpowiedź.", three: "Brakuje jednego z języków: przetłumacz przed publikacją albo opublikuj tak, a strona pokaże ten, który jest.", err: "Nie udało się.", see: "Zobacz na stronie", anon: "Ktoś", off: "Funkcja „Rzecz odpowiada” jest wyłączona: na stronie nic nie widać (Admin › Dodatki)." },
  en: { lead: "A question appears on the page of the piece only when you publish it. Answer in the first person, as if the garment spoke: «I am soft and a little loose at the waist».", tabs: ["To answer", "Published", "Hidden"], none: "Nothing here.", q: "Question", a: "The answer of the garment", ph: "I am made of wool and I keep warm…", pub: "Publish", save: "Save", hide: "Hide", del: "Delete", sure: "Delete this question for good?", saved: "Saved. The person who asked has been told.", saved2: "Saved.", draft: "Prepare a draft", busy: "Writing…", need: "Write the answer first.", three: "One of the languages is missing: translate before publishing, or publish as it is and the page will show the one there is.", err: "It did not work.", see: "See it on the site", anon: "Someone", off: "«The piece answers» is off: nothing shows on the site (Admin › Extras)." },
  it: { lead: "Una domanda compare nella pagina del capo solo quando la pubblichi. Rispondi in prima persona, come se parlasse il capo: «Sono morbida e un po' larga in vita».", tabs: ["Da rispondere", "Pubblicate", "Nascoste"], none: "Qui non c'è niente.", q: "Domanda", a: "La risposta del capo", ph: "Sono di lana e tengo caldo…", pub: "Pubblica", save: "Salva", hide: "Nascondi", del: "Elimina", sure: "Eliminare per sempre questa domanda?", saved: "Salvato. Chi ha chiesto è stato avvisato.", saved2: "Salvato.", draft: "Prepara una bozza", busy: "Scrivo…", need: "Prima scrivi la risposta.", three: "Manca una delle lingue: traduci prima di pubblicare, oppure pubblica così e la pagina mostrerà quella che c'è.", err: "Non è andata.", see: "Guardala sul sito", anon: "Qualcuno", off: "«Il capo risponde» è spento: sul sito non si vede niente (Admin › Extra)." },
} as const;
const ST = ["new", "published", "hidden"] as const;

function One({ r, done, ai }: { r: Row; done: () => void; ai: boolean }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast();
  const [q, setQ] = useState<L3p>({ ...r.question_i18n, [r.locale]: r.question_i18n[r.locale] || r.question }), [a, setA] = useState<L3p>(r.answer), [busy, setBusy] = useState("");
  const db = () => supabaseBrowser().from("piece_questions" as never);
  const save = async (status: Row["status"]) => {
    const answer = cleanL3(a, 1200);
    if (status === "published" && !sayL3(answer, "pl")) return toast(t.need, "error");
    setBusy("save");
    let ask = cleanL3(q, 600);
    // The question is shown in the language of the reader too: what is missing is translated on the way, without stopping the answer.
    if (status === "published" && ai && LANGS3.some((l) => !ask[l])) ask = await fillL3(ask, "a question of a client about a garment").catch(() => ask);
    const { error } = await db().update({ answer, question_i18n: ask, status } as never).eq("id", r.id);
    setBusy("");
    if (error) return toast(t.err, "error");
    toast(!sayL3(r.answer, "pl") && sayL3(answer, "pl") ? t.saved : t.saved2); done();
  };
  const del = async () => { if (!confirm(t.sure)) return; const { error } = await db().delete().eq("id", r.id); if (error) toast(t.err, "error"); else done(); };
  const draft = async () => {
    setBusy("draft");
    const p = r.piece, facts = p && { title: p.title, year: p.year, origin: p.origin, size: p.size, measurements: p.measurements, fabric: p.fabric, colour: p.color, condition: p.condition, note: p.note, marks: p.flaws };
    const x = await askAi("write", [{ role: "user", content: `A client of a second-hand boutique asks a question about one garment. Write the answer in the first person, as if the garment itself spoke: warm, concrete, at most 45 words, no exclamation marks, no long dashes. Use ONLY the facts below; if they do not say it, the garment says that it will ask the atelier to check. Reply only with JSON {"pl":"…","en":"…","it":"…"}, the same content in the three languages, natural in each.\n\nFACTS: ${JSON.stringify(facts)}\n\nQUESTION: ${r.question}` }], "en", undefined, { plain: true });
    setBusy("");
    if (!x.ok) return toast(aiErrText(x.error), "error");
    const j = cleanL3(jsonOf(x.reply), 1200);
    if (sayL3(j, "pl")) setA(j); else toast(t.err, "error");
  };
  const full = LANGS3.every((l) => a[l]?.trim());
  return (
    <li className="rounded-xl border border-black/10 p-4 sm:p-5 dark:border-white/12">
      <div className="flex gap-4">
        {r.piece?.images?.[0] && <Image src={r.piece.images[0]} alt="" width={64} height={84} className="h-[84px] w-16 shrink-0 rounded-lg object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="font-medium">{r.piece?.title}</p>
          <p className="mt-0.5 text-[13px] text-black/60 dark:text-white/60">{r.name || t.anon} · {new Date(r.created_at).toLocaleDateString(loc, { day: "numeric", month: "long" })} · {r.locale.toUpperCase()}</p>
          <p className="mt-2 text-[15px] leading-relaxed">{r.question}</p>
        </div>
      </div>
      <div className="mt-5 space-y-5">
        <L3Field label={t.a} value={a} onChange={setA} about="the answer of a second-hand garment, which speaks in the first person" rows={3} max={1200} placeholder={{ pl: T.pl.ph, en: T.en.ph, it: T.it.ph }} ai={ai} />
        {r.status === "published" && <L3Field label={t.q} value={q} onChange={setQ} about="a question of a client about a garment" rows={2} max={600} ai={ai} />}
      </div>
      {sayL3(a, "pl") && !full && <p className="mt-3 text-[13px] leading-relaxed text-amber-700 dark:text-amber-300">{t.three}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!!busy} onClick={() => void save("published")} className={btnPrimary}>{busy === "save" ? "…" : r.status === "published" ? t.save : t.pub}</button>
        {ai && !sayL3(a, "pl") && <button type="button" disabled={!!busy} onClick={() => void draft()} className={btnGhost}>{busy === "draft" ? t.busy : t.draft}</button>}
        {r.status !== "hidden" && <button type="button" disabled={!!busy} onClick={() => void save("hidden")} className={btnGhost}>{t.hide}</button>}
        {r.status === "published" && r.piece && <Link href={`/shop/${r.piece.slug}#questions`} className={btnGhost}>{t.see}</Link>}
        <button type="button" onClick={() => void del()} className={btnDanger}>{t.del}</button>
      </div>
    </li>
  );
}

export function PieceQuestions({ on, ai }: { on: boolean; ai: boolean }) {
  const t = T[adminLang(useLocale())], [tab, setTab] = useState<Row["status"]>("new"), [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabaseBrowser().from("piece_questions" as never).select("id, name, locale, question, question_i18n, answer, status, created_at, piece:products(title, slug, images, fabric, color, condition, measurements, size, year, origin, note, flaws)").order("created_at", { ascending: false }).limit(300);
    setBad(!!error); setRows((data ?? []) as unknown as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const shown = (rows ?? []).filter((r) => r.status === tab);
  return (
    <Card>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      {!on && <p className="mt-4 rounded-lg bg-amber-500/12 px-4 py-3 text-sm">{t.off}</p>}
      <div className="mt-5 flex flex-wrap gap-2">{ST.map((s, i) => <button key={s} type="button" aria-pressed={tab === s} onClick={() => setTab(s)} className={cn("min-h-11 rounded-full border px-4 text-sm", tab === s ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15")}>{t.tabs[i]}{rows ? ` (${rows.filter((r) => r.status === s).length})` : ""}</button>)}</div>
      {bad ? <p className="mt-6 text-sm">{t.err}</p> : rows && !shown.length ? <p className="mt-6 text-sm text-black/60 dark:text-white/60">{t.none}</p> : <ul className="mt-5 space-y-4">{shown.map((r) => <One key={r.id + r.status} r={r} done={() => void load()} ai={ai} />)}</ul>}
    </Card>
  );
}
