"use client";
// Admin › Journal › Questions (H51): what the clients ask the editors. Answer in three lines, or make an article of it; she gets a notice.
import { useFormatter, useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { saveArticle } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { aiErrText, askAi, jsonOf } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { cleanL3, LANGS3, type L3p, type Lang3, sayL3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "./ui";

type Status = "new" | "chosen" | "answered" | "hidden";
type Row = { id: string; name: string | null; body: string; locale: Lang3; status: Status; answer: { q?: L3p; a?: L3p } | null; article_id: string | null; created_at: string; article: { slug: string; title: Record<string, string>; status: string } | null };
const l = (pl: string, en: string, it: string) => ({ pl, en, it }), ST: Status[] = ["new", "chosen", "answered", "hidden"];
const X = {
  title: l("Pytania do redakcji", "Questions to the editors", "Domande alla redazione"), lead: l("Jedno pytanie w tygodniu staje się artykułem, inne dostają krótką odpowiedź. Na stronie widać tylko te z odpowiedzią; osoba, która pytała, dostaje wiadomość.", "One question a week becomes an article, the others get a short answer. Only the answered ones are on the site; whoever asked gets a notice.", "Una domanda alla settimana diventa un articolo, le altre ricevono una risposta breve. Sul sito si vedono solo quelle con la risposta; chi ha chiesto riceve un avviso."),
  new: l("Nowe", "New", "Nuove"), chosen: l("Wybrane", "Chosen", "Scelte"), answered: l("Z odpowiedzią", "Answered", "Con risposta"), hidden: l("Ukryte", "Hidden", "Nascoste"), none: l("Tu nic nie ma.", "Nothing here.", "Qui non c'è niente."), wait: l("Pytania pojawią się po aktualizacji bazy danych N102.", "The questions will appear after the N102 database update.", "Le domande compaiono dopo l'aggiornamento N102 del database."),
  q: l("Pytanie, jak pokaże się na stronie", "The question, as the site shows it", "La domanda, come si vede sul sito"), a: l("Odpowiedź", "Answer", "Risposta"), write: l("Zaproponuj odpowiedź", "Suggest an answer", "Proponi una risposta"), busy: l("Piszę…", "Writing…", "Scrivo…"), pub: l("Odpowiedz i pokaż na stronie", "Answer and show on the site", "Rispondi e mostra sul sito"), save: l("Zapisz", "Save", "Salva"), choose: l("Wybierz na ten tydzień", "Choose for this week", "Scegli per questa settimana"), art: l("Zrób z tego artykuł", "Make an article of it", "Fanne un articolo"), open: l("Otwórz artykuł", "Open the article", "Apri l'articolo"), hide: l("Ukryj", "Hide", "Nascondi"), back: l("Przywróć", "Bring back", "Riporta tra le nuove"), del: l("Usuń", "Delete", "Elimina"), sure: l("Usunąć to pytanie na zawsze?", "Delete this question for good?", "Eliminare questa domanda per sempre?"),
  need: l("Napisz odpowiedź albo opublikuj artykuł.", "Write an answer or publish the article.", "Scrivi una risposta o pubblica l'articolo."), ok: l("Zapisane", "Saved", "Salvato"), bad: l("Nie udało się.", "It did not work.", "Non è riuscito."), anon: l("Bez imienia", "No name", "Senza nome"),
};
const table = () => supabaseBrowser().from("editor_questions" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
function One({ r, ai, done }: { r: Row; ai: boolean; done: () => void }) {
  const loc = useLocale(), L = adminLang(loc), t = (k: keyof typeof X) => X[k][L], fmt = useFormatter(), toast = useToast(), router = useRouter(), [q, setQ] = useState<L3p>(r.answer?.q ?? { [r.locale]: r.body }), [a, setA] = useState<L3p>(r.answer?.a ?? {}), [busy, setBusy] = useState("");
  const write = async (x: Record<string, unknown>) => { const { error } = await table().update(x as never).eq("id", r.id); toast(error ? t("bad") : t("ok"), error ? "error" : undefined); if (!error) done(); return !error; };
  const answer = () => ({ q: cleanL3(q, 600), a: cleanL3(a, 2500) });
  const publish = async () => { const x = answer(); if (!sayL3(x.a, loc) && r.article?.status !== "published") return toast(t("need"), "error"); setBusy("pub"); await write({ answer: x, status: "answered" }); setBusy(""); };
  const suggest = async () => {
    setBusy("ai"); const x = await askAi("write", [{ role: "user", content: `A client asks the editors of House of Venus (a Warsaw boutique of pre-owned clothes and astrology by the sign of Venus) this question of style:\n"""${r.body}"""\nAnswer in 90 to 140 words: practical, warm, precise, no lists, no promises, never call the shop "the house". Also correct the spelling of the question without changing its voice.\nReturn only JSON: {"q":{"pl":"","en":"","it":""},"a":{"pl":"","en":"","it":""}}` }], L, undefined, { place: "text", plain: true, maxTokens: 4000 } as never); setBusy("");
    if (!x.ok) return toast(aiErrText(x.error), "error"); const j = jsonOf<{ q?: unknown; a?: unknown }>(x.reply), aa = cleanL3(j?.a, 2500); if (!LANGS3.some((g) => aa[g])) return toast(t("bad"), "error"); setA(aa); const qq = cleanL3(j?.q, 600); if (LANGS3.some((g) => qq[g])) setQ({ ...qq });
  };
  const article = async () => {
    setBusy("art"); const x = answer(), title = LANGS3.reduce<Record<string, string>>((o, g) => (x.q[g] ? { ...o, [g]: x.q[g]!.slice(0, 160) } : o), {}), s = await saveArticle({ category: "Style", cover: "", author: "House of Venus", title, excerpt: {}, body: x.a as Record<string, string>, status: "draft", published_at: null }); setBusy("");
    if (!s.ok || !("id" in s) || !s.id) return toast(t("bad"), "error");
    if (await write({ article_id: s.id, status: "chosen", answer: x })) router.push(hereAdmin(`/admin/journal/${s.id}`));
  };
  return (
    <li className="rounded-xl border border-black/10 p-4 sm:p-6 dark:border-white/12">
      <p className="font-medium">{r.name || t("anon")}<span className="font-normal opacity-60">, {fmt.dateTime(new Date(r.created_at), { day: "numeric", month: "long" })}, {r.locale.toUpperCase()}</span></p>
      <p className="mt-2.5 max-w-3xl text-[16px] leading-relaxed whitespace-pre-line">{r.body}</p>
      <div className="mt-6 space-y-5"><L3Field label={t("q")} value={q} onChange={setQ} about="a question of style asked by a client; keep her voice" rows={2} max={600} ai={ai} /><L3Field label={t("a")} value={a} onChange={setA} about="the answer of the editors of House of Venus to a question of style" rows={5} max={2500} ai={ai} /></div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={!!busy} onClick={() => void publish()} className={btnPrimary}>{t(r.status === "answered" ? "save" : "pub")}</button>
        {ai && <button type="button" disabled={!!busy} onClick={() => void suggest()} className={btnGhost}>{t(busy === "ai" ? "busy" : "write")}</button>}
        {r.article_id ? <Link href={hereAdmin(`/admin/journal/${r.article_id}`)} className={btnGhost}>{t("open")}</Link> : <button type="button" disabled={!!busy} onClick={() => void article()} className={btnGhost}>{t("art")}</button>}
        {r.status === "new" && <button type="button" disabled={!!busy} onClick={() => void write({ status: "chosen", answer: answer() })} className={btnGhost}>{t("choose")}</button>}
        <button type="button" disabled={!!busy} onClick={() => void write({ status: r.status === "hidden" ? "new" : "hidden" })} className={btnGhost}>{t(r.status === "hidden" ? "back" : "hide")}</button>
        <button type="button" disabled={!!busy} onClick={async () => { if (!confirm(t("sure"))) return; const { error } = await table().delete().eq("id", r.id); if (error) toast(t("bad"), "error"); else done(); }} className={btnDanger}>{t("del")}</button>
      </div>
    </li>
  );
}
export function EditorQuestions({ ai }: { ai: boolean }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false), [st, setSt] = useState<Status>("new");
  const load = useCallback(async () => { const { data, error } = await table().select("id, name, body, locale, status, answer, article_id, created_at, article:articles(slug, title, status)").order("created_at", { ascending: false }).limit(300); setBad(!!error); setRows((data ?? []) as unknown as Row[]); }, []);
  useEffect(() => { void load(); }, [load]);
  const list = (rows ?? []).filter((r) => r.status === st);
  return (
    <Card title={t("title")}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t("lead")}</p>
      {bad ? <p className="mt-5 text-[15px]">{t("wait")}</p> : <>
        <div className="mt-5 flex flex-wrap gap-2">{ST.map((s) => <button key={s} type="button" aria-pressed={s === st} onClick={() => setSt(s)} className={cn("min-h-10 rounded-full px-4 text-sm", s === st ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15")}>{t(s)} {rows?.filter((r) => r.status === s).length || ""}</button>)}</div>
        {rows && !list.length ? <p className="mt-6 text-[15px] opacity-65">{t("none")}</p> : <ul className="mt-6 space-y-4">{list.map((r) => <One key={`${r.id}-${r.status}`} r={r} ai={ai} done={() => void load()} />)}</ul>}
      </>}
    </Card>
  );
}
