"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useNotice, useToast } from "./Toaster";
import { StatusBadge } from "@/components/account/ui";
import { useRouter } from "@/i18n/navigation";
import { resendMail, updateReading } from "@/lib/actions/admin";
import { btnGhost, btnPrimary, textareaClass } from "./ui";

export function ReadingRow({ r, d }: { r: { test?: boolean; id: string; number: number; kind: string; status: string; price: string; email: string; name: string; subject: string; date: string; note: string }; d: { kinds: Record<string, string>; status: Record<string, string>; markPaid: string; markCancelled: string; note: string; save: string; saved: string } }) {
  const [note, setNote] = useState(r.note);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [mailed, setMailed] = useState<string | null>(null);
  const notice = useNotice();
  const toast = useToast();
  const loc = useLocale();
  const L = ({
    it: { mail: r.status === "paid" ? "Rimanda l'email “lettura pronta”" : "Rimanda l'email di conferma ordine", mailHint: "Invia di nuovo al cliente l'email di questa lettura", note: "Nota per il cliente", sent: "Email inviata a", at: "alle" },
    en: { mail: r.status === "paid" ? "Send the “reading ready” e-mail again" : "Send the order e-mail again", mailHint: "Send the client this reading's e-mail again", note: "Note for the client", sent: "E-mail sent to", at: "at" },
    pl: { mail: r.status === "paid" ? "Wyślij ponownie e-mail „odczyt gotowy”" : "Wyślij ponownie e-mail zamówienia", mailHint: "Wyślij klientowi ponownie e-mail tego odczytu", note: "Notatka dla klienta", sent: "E-mail wysłany do", at: "o" },
  } as const)[(["it", "en", "pl"].includes(loc) ? loc : "en") as "it"];
  const [pending, start] = useTransition();
  const router = useRouter();
  const act = (patch: { status?: string; astrologer_note?: string }) =>
    start(async () => {
      const res = await updateReading(r.id, patch);
      setMsg(res.ok ? "" : res.error);
      if (!res.ok) toast(res.error, "error");
      else if (patch.status === "paid") notice("reading_paid", { n: `#${r.number}` });
      else if (patch.status === "cancelled") notice("reading_cancelled", { n: `#${r.number}` });
      else notice("note_saved");
      router.refresh();
    });
  return (
    <li className="p-4">
      <div className="flex flex-wrap items-center gap-4">
        <p className="w-16 font-mono text-sm">#{r.number}{r.test && <span className="mt-0.5 block w-fit rounded bg-amber-400/25 px-1.5 py-0.5 font-sans text-[9px] font-semibold tracking-[0.12em] text-amber-700 uppercase dark:text-amber-300">Test</span>}</p>
        <div className="min-w-[200px] flex-1">
          <p className="font-medium">{d.kinds[r.kind]}</p>
          <p className="text-xs text-black/50 dark:text-white/50">{r.name || r.email} · {r.subject} · {r.date}</p>
        </div>
        <StatusBadge status={r.status} label={d.status[r.status] ?? r.status} />
        <p className="w-24 text-right font-mono text-sm">{r.price}</p>
        <div className="flex flex-wrap gap-2">
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "paid" })} className={btnPrimary}>{d.markPaid}</button>}
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "cancelled" })} className={btnGhost}>{d.markCancelled}</button>}
          <button type="button" disabled={pending} title={L.mailHint} onClick={() => start(async () => { const res = await resendMail(r.status === "paid" ? "reading_ready" : "reading_received", r.id); if (res.ok) { setMailed(new Date().toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })); notice("email_sent", { to: r.email }); } else { setMsg(res.error); toast(res.error, "error"); } })} className={`${btnGhost} inline-flex items-center gap-2`}><Icon name="mail" className="h-4 w-4" />{L.mail}</button>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${btnGhost} inline-flex items-center gap-2`}><Icon name="edit" className="h-4 w-4" />{L.note}</button>
        </div>
      </div>
      {open && (
        <div className="mt-4 space-y-2 pl-0 md:pl-20">
          <label className="block text-[11px] tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{d.note}</label>
          <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} className={textareaClass} />
          <button type="button" disabled={pending} onClick={() => act({ astrologer_note: note })} className={btnPrimary}>{d.save}</button>
        </div>
      )}
      {mailed && (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-4 py-2 text-sm font-medium text-emerald-800 md:ml-20 dark:text-emerald-300">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white"><Icon name="check" className="h-3.5 w-3.5" /></span>
          <Icon name="mail" className="h-4 w-4" /> {L.sent} {r.email} · {L.at} {mailed}
        </p>
      )}
      {msg && <p className="mt-2 text-sm text-red-700 md:pl-20 dark:text-red-300">{msg}</p>}
    </li>
  );
}
