"use client";
// Dashboard › Journal › What clients ask (D52): choose the questions, get an outline or a first draft in three languages, save it in the Journal.
import { useFormatter, useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { saveArticle } from "@/lib/actions/admin";
import { aiErrText, askAi, jsonOf } from "@/lib/ai-client";
import { type Asked, type AskedKind, outlinePrompt, type Outline, plainOutline, readAsked } from "@/lib/asked";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { cleanL3, LANGS3, type Lang3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

const T = {
  pl: { lead: "Co klientki wpisują w wyszukiwarkę i nie znajdują, o co pytają przy rzeczach, na stronach i w wiadomościach. Zaznacz pytania, które idą razem: powstanie z nich szkielet artykułu.", kinds: { search: "Szukane, nieznalezione", piece: "O rzeczach", page: "O stronach", message: "Z wiadomości", letter: "Z listów" }, all: "Wszystko", find: "Szukaj w pytaniach", none: "Na razie nikt o nic nie zapytał. Pytania pojawią się tu same.", nohit: "Nic takiego nie ma.", own: "Dopisz własne pytanie", add: "Dodaj", times: "{n} razy", chosen: "Wybrane: {n}", max: "Najwyżej 12 pytań naraz.", outline: "Zrób plan", long: "Napisz pierwszą wersję", plain: "Plan bez AI", busy: "Piszę…", clear: "Wyczyść", title: "Tytuł", excerpt: "Zajawka", body: "Tekst", save: "Zapisz jako szkic w Dzienniku", saved: "Szkic czeka w Dzienniku", open: "Otwórz szkic", err: "Nie udało się. Spróbuj ponownie.", lang: "Język tekstu", safe: "Adresy, telefony i numery zamówień są usuwane, zanim cokolwiek trafi do AI. Szkic zawsze czeka na Twoje poprawki.", again: "Od nowa" },
  en: { lead: "What clients type in the search and do not find, what they ask about the pieces, on the pages and in messages. Select the questions that go together: they become the outline of an article.", kinds: { search: "Searched, not found", piece: "About the pieces", page: "About the pages", message: "From messages", letter: "From letters" }, all: "Everything", find: "Search the questions", none: "Nobody has asked anything yet. The questions will appear here by themselves.", nohit: "There is nothing like that.", own: "Add a question of your own", add: "Add", times: "{n} times", chosen: "Selected: {n}", max: "12 questions at a time at most.", outline: "Make the outline", long: "Write a first version", plain: "Outline without AI", busy: "Writing…", clear: "Clear", title: "Title", excerpt: "Excerpt", body: "Text", save: "Save as a draft in the Journal", saved: "The draft waits in the Journal", open: "Open the draft", err: "It did not work. Try again.", lang: "Language of the text", safe: "Addresses, phones and order numbers are taken away before anything reaches the AI. The draft always waits for your corrections.", again: "Start again" },
  it: { lead: "Quello che le clienti scrivono nella ricerca e non trovano, quello che chiedono sui capi, sulle pagine e nei messaggi. Seleziona le domande che stanno bene insieme: diventano la scaletta di un articolo.", kinds: { search: "Cercate, non trovate", piece: "Sui capi", page: "Sulle pagine", message: "Dai messaggi", letter: "Dalle lettere" }, all: "Tutto", find: "Cerca nelle domande", none: "Per ora nessuno ha chiesto niente. Le domande compariranno qui da sole.", nohit: "Non c'è niente di simile.", own: "Aggiungi una domanda tua", add: "Aggiungi", times: "{n} volte", chosen: "Selezionate: {n}", max: "Al massimo 12 domande alla volta.", outline: "Crea la scaletta", long: "Scrivi una prima versione", plain: "Scaletta senza AI", busy: "Scrivo…", clear: "Deseleziona", title: "Titolo", excerpt: "Riassunto", body: "Testo", save: "Salva come bozza nel Journal", saved: "La bozza aspetta nel Journal", open: "Apri la bozza", err: "Non è riuscito. Riprova.", lang: "Lingua del testo", safe: "Indirizzi, telefoni e numeri d'ordine vengono tolti prima che qualcosa arrivi all'AI. La bozza aspetta sempre le tue correzioni.", again: "Ricomincia" },
};
const KINDS: AskedKind[] = ["search", "piece", "page", "message", "letter"], MAX = 12;

export function AskedTopics({ ai }: { ai: boolean }) {
  const loc = useLocale() as Lang3, t = T[loc] ?? T.en, f = useFormatter(), toast = useToast();
  const [rows, setRows] = useState<Asked[] | null>(null), [kind, setKind] = useState<AskedKind | "">(""), [q, setQ] = useState(""), [sel, setSel] = useState<string[]>([]), [own, setOwn] = useState(""), [more, setMore] = useState(40);
  const [busy, setBusy] = useState(""), [out, setOut] = useState<Outline | null>(null), [lg, setLg] = useState<Lang3>(loc), [id, setId] = useState("");
  useEffect(() => { let on = true; void readAsked(supabaseBrowser() as never).then((x) => on && setRows(x), () => on && setRows([])); return () => { on = false; }; }, []);
  const hit = finder(q), all = rows ?? [], list = all.filter((r) => (!kind || r.kind === kind) && (!hit || hit(r.text)));
  const count = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, (rows ?? []).filter((r) => r.kind === k).length])) as Record<AskedKind, number>, [rows]);
  const flip = (text: string) => setSel((o) => { if (o.includes(text)) return o.filter((x) => x !== text); if (o.length >= MAX) { toast(t.max, "error"); return o; } return [...o, text]; });
  const make = async (how: "plain" | "outline" | "long") => {
    setId("");
    if (how === "plain") return setOut(plainOutline(sel));
    setBusy(how);
    const r = await askAi("write", [{ role: "user", content: outlinePrompt(sel, how === "long") }], loc, undefined, { place: "text", plain: true, maxTokens: how === "long" ? 9000 : 3500 });
    setBusy("");
    if (!r.ok) return toast(aiErrText(r.error), "error");
    const j = jsonOf<Record<"title" | "excerpt" | "body", unknown>>(r.reply), x: Outline = { title: cleanL3(j?.title, 120), excerpt: cleanL3(j?.excerpt, 500), body: cleanL3(j?.body, 20000) };
    if (LANGS3.some((l) => x.body[l]?.trim())) setOut(x); else toast(t.err, "error");
  };
  const save = async () => {
    if (!out) return;
    setBusy("save");
    const r = await saveArticle({ category: "Style", cover: "", author: "House of Venus", title: out.title as Record<string, string>, excerpt: out.excerpt as Record<string, string>, body: out.body as Record<string, string>, status: "draft", published_at: null, slug: `${out.title.en || out.title[loc] || "question"} ${new Date().toISOString().slice(0, 10)}` } as Parameters<typeof saveArticle>[0]);
    setBusy(""); toast(r.ok ? t.saved : r.error || t.err, r.ok ? undefined : "error"); if (r.ok) setId(r.id ?? "");
  };
  const pill = (on: boolean) => cn("min-h-11 rounded-full px-4 text-sm", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/[0.05] dark:bg-white/10");
  const edit = (k: keyof Outline, v: string) => setOut((o) => o && { ...o, [k]: { ...o[k], [lg]: v } });
  return (
    <div className="space-y-4">
      <Card>
        <p className="max-w-3xl text-[15px] leading-relaxed text-black/70 dark:text-white/70">{t.lead}</p>
        {all.length > 0 && <div className="mt-4 flex flex-wrap gap-2"><button type="button" aria-pressed={!kind} onClick={() => setKind("")} className={pill(!kind)}>{t.all} · {all.length}</button>{KINDS.filter((k) => count[k]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>{t.kinds[k]} · {count[k]}</button>)}</div>}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={cn(inputClass, "h-12")} />
          <form onSubmit={(e) => { e.preventDefault(); const s = own.trim().slice(0, 280); if (s) { if (!sel.includes(s)) flip(s); setOwn(""); } }} className="flex gap-2"><input value={own} onChange={(e) => setOwn(e.target.value)} placeholder={t.own} aria-label={t.own} className={cn(inputClass, "h-12 min-w-0 flex-1")} /><button type="submit" disabled={!own.trim()} className={cn(btnGhost, "!h-12 shrink-0")}>{t.add}</button></form>
        </div>
        {rows === null ? <p className="py-8 text-[15px]">…</p> : !list.length ? <p className="py-8 text-[15px] text-black/65 dark:text-white/65">{all.length ? t.nohit : t.none}</p> : (
          <ul className="mt-3 divide-y divide-black/[0.06] dark:divide-white/10">
            {list.slice(0, more).map((r) => (
              <li key={r.id}><label className="flex cursor-pointer items-start gap-3 py-3"><input type="checkbox" checked={sel.includes(r.text)} onChange={() => flip(r.text)} className="mt-1 h-5 w-5 shrink-0 accent-[#B08D57]" /><span className="min-w-0"><span lang={r.locale || undefined} className="block text-[16px] leading-snug break-words">{r.text}</span><span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{t.kinds[r.kind]}{r.n > 1 ? `, ${t.times.replace("{n}", String(r.n))}` : ""}, {f.dateTime(new Date(r.at), { day: "numeric", month: "long" })}</span></span></label></li>
            ))}
          </ul>
        )}
        {list.length > more && <button type="button" onClick={() => setMore(more + 60)} className={cn(btnGhost, "mt-3 h-11")}>+{Math.min(60, list.length - more)}</button>}
      </Card>
      {sel.length > 0 && (
        <Card title={t.chosen.replace("{n}", String(sel.length))}>
          <ul className="flex flex-wrap gap-2">{sel.map((s) => <li key={s} className="max-w-full"><button type="button" onClick={() => flip(s)} className="flex min-h-11 max-w-full items-center gap-2 rounded-lg bg-black/[0.05] px-3 py-2 text-left text-sm dark:bg-white/10"><span className="min-w-0 break-words">{s}</span><span aria-hidden>×</span></button></li>)}</ul>
          <div className="mt-5 flex flex-wrap gap-2">
            {ai && <><button type="button" disabled={!!busy} onClick={() => void make("outline")} className={cn(btnPrimary, "!h-12")}>{busy === "outline" ? t.busy : t.outline}</button><button type="button" disabled={!!busy} onClick={() => void make("long")} className={cn(btnGhost, "!h-12")}>{busy === "long" ? t.busy : t.long}</button></>}
            <button type="button" disabled={!!busy} onClick={() => void make("plain")} className={cn(ai ? btnGhost : btnPrimary, "!h-12")}>{t.plain}</button>
            <button type="button" disabled={!!busy} onClick={() => setSel([])} className={cn(btnGhost, "!h-12")}>{t.clear}</button>
          </div>
          {ai && <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-black/60 dark:text-white/60">{t.safe}</p>}
        </Card>
      )}
      {out && (
        <Card>
          <div role="group" aria-label={t.lang} className="flex gap-2">{LANGS3.map((g) => <button key={g} type="button" aria-pressed={lg === g} onClick={() => setLg(g)} className={cn(pill(lg === g), "uppercase")}>{g}</button>)}</div>
          <div className="mt-4 space-y-4" lang={lg}>
            <label className="block text-sm">{t.title}<input value={out.title[lg] ?? ""} onChange={(e) => edit("title", e.target.value)} className={cn(inputClass, "mt-1.5 h-12")} /></label>
            <label className="block text-sm">{t.excerpt}<textarea rows={2} value={out.excerpt[lg] ?? ""} onChange={(e) => edit("excerpt", e.target.value)} className={cn(textareaClass, "mt-1.5")} /></label>
            <label className="block text-sm">{t.body}<textarea rows={16} value={out.body[lg] ?? ""} onChange={(e) => edit("body", e.target.value)} className={cn(textareaClass, "mt-1.5 text-[15px] leading-relaxed")} /></label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">{id ? <Link href={`/admin/journal/${id}`} className={cn(btnPrimary, "!h-12")}>{t.open}</Link> : <button type="button" disabled={!!busy} onClick={() => void save()} className={cn(btnPrimary, "!h-12")}>{busy === "save" ? "…" : t.save}</button>}<button type="button" disabled={!!busy} onClick={() => { setOut(null); setId(""); }} className={cn(btnGhost, "!h-12")}>{t.again}</button></div>
        </Card>
      )}
    </div>
  );
}
