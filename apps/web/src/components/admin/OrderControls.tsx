"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { useToast } from "./Toaster";
import { resendMail, saveOrderNotes, setOrderStatus } from "@/lib/actions/admin";
import { btnGhost, btnPrimary, Field, inputClass, textareaClass } from "./ui";

/** The e-mail that belongs to each state of an order. */
const MAIL: Record<string, string> = { pending: "order_reserved", paid: "order_paid", shipped: "order_shipped", delivered: "order_delivered", cancelled: "order_cancelled" };
const RESEND = {
  it: { again: "Invia di nuovo l'e-mail", help: "Rimanda al cliente l'e-mail dello stato salvato dell'ordine. La trovi poi in Admin › E-mail › Registro.", done: "E-mail in partenza" },
  en: { again: "Send the e-mail again", help: "Sends the customer the e-mail of the order's saved status once more. You will find it in Admin › E-mails › Log.", done: "E-mail on its way" },
  pl: { again: "Wyślij e-mail ponownie", help: "Wysyła klientce jeszcze raz e-mail zapisanego statusu zamówienia. Znajdziesz go w Admin › E-maile › Rejestr.", done: "E-mail w drodze" },
} as const;

export function OrderControls({ id, status, tracking, notes, d }: { id: string; status: string; tracking: string; notes: string; d: { setStatus: string; tracking: string; adminNotes: string; help: string; save: string; saved: string; status: Record<string, string> } }) {
  const [s, setS] = useState(status);
  const [tr, setTr] = useState(tracking);
  const [n, setN] = useState(notes);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const loc = useLocale();
  const lang = (loc in RESEND ? loc : "en") as keyof typeof RESEND;
  return (
    <div className="space-y-5">
      <Field label={d.setStatus} help={d.help}>
        <select value={s} onChange={(e) => setS(e.target.value)} className={inputClass}>
          {["pending", "paid", "shipped", "delivered", "cancelled", "refunded"].map((x) => <option key={x} value={x}>{d.status[x]}</option>)}
        </select>
      </Field>
      <Field label={d.tracking}><input value={tr} onChange={(e) => setTr(e.target.value)} className={inputClass} /></Field>
      <button
        type="button"
        disabled={pending}
        className={btnPrimary}
        onClick={() => start(async () => {
          const r = await setOrderStatus(id, s, tr);
          setMsg(r.ok ? d.saved : r.error);
          router.refresh();
        })}
      >
        {d.save}
      </button>
      <Field label={d.adminNotes}><textarea rows={4} value={n} onChange={(e) => setN(e.target.value)} className={textareaClass} /></Field>
      <button type="button" disabled={pending} className={btnGhost} onClick={() => start(async () => setMsg((await saveOrderNotes(id, n)).ok ? d.saved : "error"))}>{d.save}</button>
      {MAIL[status] && (
        <div className="border-t border-black/10 pt-4 dark:border-white/10">
          <button type="button" disabled={pending} className={btnGhost} onClick={() => start(async () => { const r = await resendMail(MAIL[status]!, id); setMsg(r.ok ? RESEND[lang].done : r.error); toast(r.ok ? RESEND[lang].done : r.error, r.ok ? "ok" : "error"); })}>✉ {RESEND[lang].again}</button>
          <p className="mt-1.5 text-xs text-black/50 dark:text-white/50">{RESEND[lang].help}</p>
        </div>
      )}
      {msg && <p role="status" className="inline-flex items-center gap-2 rounded-full border border-[#C6A15B]/40 bg-[#C6A15B]/10 px-4 py-2 text-sm font-medium text-[#6E5420] dark:text-[#E3C98F]">✓ {msg}</p>}
    </div>
  );
}
