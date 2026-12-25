"use client";
// Dashboard › Notices › messages left outside the hours of the chat (C41, 25/12).
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { LearnReply } from "./LearnReply";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "./ui";

type Row = { id: string; name: string; contact: string; body: string; locale: string; page: string | null; status: "open" | "done"; created_at: string };
const T = {
  pl: { title: "Zostawione wiadomości", lead: "Od osób, które napisały poza godzinami czatu.", tabs: ["Do odpowiedzi", "Załatwione"], none: "Żadnej wiadomości.", three: "Odpowiedz w trzech słowach", mail: "Odpowiedz e-mailem", wa: "WhatsApp", call: "Zadzwoń", done: "Załatwione", again: "Otwórz znowu", del: "Usuń", sure: "Usunąć tę wiadomość na zawsze?", err: "Nie udało się.", subj: "House of Venus" },
  en: { title: "Messages left", lead: "From people who wrote outside the hours of the chat.", tabs: ["To answer", "Done"], none: "No messages.", three: "Answer with three words", mail: "Answer by e-mail", wa: "WhatsApp", call: "Call", done: "Done", again: "Open again", del: "Delete", sure: "Delete this message for good?", err: "It did not work.", subj: "House of Venus" },
  it: { title: "Messaggi lasciati", lead: "Da chi ha scritto fuori dagli orari della chat.", tabs: ["Da rispondere", "Fatti"], none: "Nessun messaggio.", three: "Rispondi con tre parole", mail: "Rispondi per e-mail", wa: "WhatsApp", call: "Chiama", done: "Fatto", again: "Riapri", del: "Elimina", sure: "Eliminare per sempre questo messaggio?", err: "Non è andata.", subj: "House of Venus" },
} as const;

export function LeftMessages({ learn }: { /** Answers that learn (switch «replyMemory»). */ learn?: boolean }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), [rows, setRows] = useState<Row[] | null>(null), [tab, setTab] = useState<Row["status"]>("open"), [ans, setAns] = useState<string | null>(null);
  const db = () => supabaseBrowser().from("contact_messages" as never);
  const load = useCallback(async () => { const { data } = await supabaseBrowser().from("contact_messages" as never).select("id, name, contact, body, locale, page, status, created_at").order("created_at", { ascending: false }).limit(200); setRows((data ?? []) as unknown as Row[]); }, []);
  useEffect(() => { void load(); }, [load]);
  // Nothing was ever left: the card would only be in the way.
  if (!rows?.length) return null;
  const run = async (p: PromiseLike<{ error: unknown }>) => { const { error } = await p; if (error) toast(t.err, "error"); else void load(); };
  const shown = rows.filter((r) => r.status === tab);
  return (
    <Card title={t.title} className="mb-6">
      <p className="text-sm text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-4 flex flex-wrap gap-2">{(["open", "done"] as const).map((s, i) => <button key={s} type="button" aria-pressed={tab === s} onClick={() => setTab(s)} className={cn("min-h-11 rounded-full border px-4 text-sm", tab === s ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15")}>{t.tabs[i]} ({rows.filter((r) => r.status === s).length})</button>)}</div>
      {!shown.length ? <p className="mt-5 text-sm text-black/60 dark:text-white/60">{t.none}</p> : (
        <ul className="mt-3 divide-y divide-black/8 dark:divide-white/10">
          {shown.map((r) => {
            const mail = /^\S+@\S+\.\S+$/.test(r.contact), tel = r.contact.replace(/[^\d+]/g, ""), phone = !mail && tel.replace(/\D/g, "").length >= 7, wa = tel.replace(/\D/g, "").replace(/^00/, "");
            return (
              <li key={r.id} className="py-4">
                <p className="text-sm"><span className="font-medium">{r.name || r.contact}</span>{r.name && <span className="text-black/60 dark:text-white/60"> · {r.contact}</span>}</p>
                <p className="mt-0.5 text-[13px] text-black/55 dark:text-white/55">{new Date(r.created_at).toLocaleString(loc, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {r.locale.toUpperCase()}{r.page ? ` · ${r.page}` : ""}</p>
                <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line">{r.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {learn && <button type="button" aria-expanded={ans === r.id} onClick={() => setAns(ans === r.id ? null : r.id)} className={btnPrimary}>{t.three}</button>}
                  {mail && <a href={`mailto:${r.contact}?subject=${encodeURIComponent(t.subj)}&body=${encodeURIComponent(`\n\n> ${r.body}`)}`} className={btnGhost}>{t.mail}</a>}
                  {phone && <a href={`https://wa.me/${wa.length === 9 ? `48${wa}` : wa}`} target="_blank" rel="noopener noreferrer" className={btnGhost}>{t.wa}</a>}
                  {phone && <a href={`tel:${tel}`} className={btnGhost}>{t.call}</a>}
                  <button type="button" onClick={() => void run(db().update({ status: r.status === "open" ? "done" : "open" } as never).eq("id", r.id))} className={btnGhost}>{r.status === "open" ? t.done : t.again}</button>
                  <button type="button" onClick={() => { if (confirm(t.sure)) void run(db().delete().eq("id", r.id)); }} className={btnDanger}>{t.del}</button>
                </div>
                {ans === r.id && <div className="mt-4 rounded-xl border border-black/10 p-4 dark:border-white/15"><LearnReply source={`left-${r.id.slice(0, 8)}`} question={r.body} email={mail ? r.contact : ""} name={r.name.trim().split(" ")[0] ?? ""} lang={r.locale} subject={t.subj} /></div>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
