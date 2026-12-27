"use client";
// Admin › Help centre › Questions (idea 51): what visitors did not find, page by page, with reply and «solved».
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { ThreeTones } from "./ThreeTones";
import { btnDanger, btnGhost, btnPrimary, Card, textareaClass } from "./ui";

export type Feedback = { id: string; page: string; useful: boolean; question: string | null; /** A passage somebody marked as unclear (G49). */ passage?: string | null; locale: string; user_id: string | null; status: "new" | "open" | "solved"; reply: string | null; created_at: string };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  open: l("Bez odpowiedzi", "Not solved", "Da risolvere"), solved: l("Rozwiązane", "Solved", "Risolte"), none: l("Nic tu nie ma.", "Nothing here.", "Qui non c'è niente."),
  reply: l("Odpowiedź (przyjdzie do dzwonka klientki)", "Reply (it arrives in the client's bell)", "Risposta (arriva nella campanella della cliente)"), guest: l("Gość: nie ma dokąd odpisać. Możesz zapisać notatkę i dodać odpowiedź do pomocy.", "A guest: there is nowhere to reply. You can write a note and add the answer to the help pages.", "Ospite: non c'è dove rispondere. Puoi scrivere una nota e aggiungere la risposta all'assistenza."),
  send: l("Odpowiedz i zamknij", "Reply and close", "Rispondi e chiudi"), close: l("Oznacz jako rozwiązane", "Mark as solved", "Segna come risolta"), again: l("Otwórz ponownie", "Open again", "Riapri"), del: l("Usuń", "Delete", "Elimina"), sure: l("Usunąć to pytanie?", "Delete this question?", "Eliminare questa domanda?"), see: l("Zobacz stronę", "See the page", "Vedi la pagina"), saved: l("Zapisane", "Saved", "Salvato"),
  pages: l("Strony według ocen", "Pages by rating", "Pagine per voto"), pagesLead: l("Najpierw te, które najrzadziej pomagają.", "Those that help least come first.", "Prima quelle che aiutano meno."), yes: l("tak", "yes", "sì"), no: l("nie", "no", "no"),
};

export function QuestionsManager({ rows }: { rows: Feedback[] }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), router = useRouter();
  const [tab, setTab] = useState<"open" | "solved">("open"), [text, setText] = useState<Record<string, string>>({}), [busy, setBusy] = useState("");
  const list = rows.filter((r) => r.question && !r.passage && r.status === tab);
  const pages = useMemo(() => { const m = new Map<string, { yes: number; no: number }>(); for (const r of rows) { if (r.passage) continue; const x = m.get(r.page) ?? { yes: 0, no: 0 }; if (r.useful) x.yes++; else x.no++; m.set(r.page, x); } return [...m].map(([page, x]) => ({ page, ...x, share: x.yes / (x.yes + x.no) })).sort((a, b) => a.share - b.share || b.no - a.no).slice(0, 30); }, [rows]);
  const go = async (id: string, reply: string, solved: boolean) => { setBusy(id); const { error } = await supabaseBrowser().rpc("answer_feedback" as never, { p_id: id, p_reply: reply, p_solved: solved } as never); setBusy(""); toast(error ? error.message : t("saved"), error ? "error" : "ok"); if (!error) router.refresh(); };
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card>
        <div className="mb-4 flex gap-2">{(["open", "solved"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("min-h-10 rounded-full px-4 text-sm", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{t(k)} ({rows.filter((r) => r.question && r.status === k).length})</button>)}</div>
        {!list.length && <p className="text-sm text-black/55 dark:text-white/55">{t("none")}</p>}
        <ul className="divide-y divide-black/10 dark:divide-white/10">{list.map((r) => (
          <li key={r.id} className="py-5">
            <p className="text-base leading-relaxed">{r.question}</p>
            <p className="mt-1 text-sm text-black/55 dark:text-white/55"><a href={`/${r.locale}${r.page}`} target="_blank" rel="noopener" className="underline underline-offset-2">{r.page}</a> · {r.locale} · {r.useful ? t("yes") : t("no")} · {new Date(r.created_at).toLocaleString(L)}</p>
            {r.reply && <p className="mt-2 border-l-2 border-[#B08D57] pl-3 text-sm whitespace-pre-line">{r.reply}</p>}
            {r.status === "open" ? <div className="mt-3"><textarea rows={3} maxLength={2000} value={text[r.id] ?? ""} onChange={(e) => setText({ ...text, [r.id]: e.target.value })} placeholder={r.user_id ? t("reply") : t("guest")} className={textareaClass} /><ThreeTones text={text[r.id] ?? ""} lang={r.locale ?? "pl"} question={r.question ?? ""} onPick={(v) => setText({ ...text, [r.id]: v })} /><div className="mt-2 flex flex-wrap gap-2">{!!text[r.id]?.trim() && <button type="button" disabled={busy === r.id} onClick={() => void go(r.id, text[r.id]!, true)} className={btnPrimary}>{r.user_id ? t("send") : t("close")}</button>}{!text[r.id]?.trim() && <button type="button" disabled={busy === r.id} onClick={() => void go(r.id, "", true)} className={btnGhost}>{t("close")}</button>}<button type="button" className={btnDanger} onClick={async () => { if (!confirm(t("sure"))) return; await supabaseBrowser().from("page_feedback" as never).delete().eq("id", r.id); router.refresh(); }}>{t("del")}</button></div></div>
            : <button type="button" disabled={busy === r.id} onClick={() => void go(r.id, "", false)} className={cn(btnGhost, "mt-3")}>{t("again")}</button>}
          </li>))}</ul>
      </Card>
      <Card title={t("pages")}><p className="mb-3 text-sm text-black/55 dark:text-white/55">{t("pagesLead")}</p>{!pages.length && <p className="text-sm">{t("none")}</p>}<ul className="space-y-3">{pages.map((p) => <li key={p.page} className="text-sm"><span className="flex justify-between gap-3"><a href={`/${L}${p.page}`} target="_blank" rel="noopener" className="min-w-0 truncate font-mono underline-offset-2 hover:underline">{p.page}</a><span className="shrink-0 tabular-nums">{p.yes} {t("yes")} · {p.no} {t("no")}</span></span><span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#6E2340]/70"><span className="block h-full bg-[#B08D57]" style={{ width: `${p.share * 100}%` }} /></span></li>)}</ul></Card>
    </div>
  );
}
