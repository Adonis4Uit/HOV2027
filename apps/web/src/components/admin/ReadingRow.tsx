"use client";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/account/ui";
import { useRouter } from "@/i18n/navigation";
import { resendMail, updateReading } from "@/lib/actions/admin";
import { btnGhost, btnPrimary, textareaClass } from "./ui";

export function ReadingRow({ r, d }: { r: { test?: boolean; id: string; number: number; kind: string; status: string; price: string; email: string; name: string; subject: string; date: string; note: string }; d: { kinds: Record<string, string>; status: Record<string, string>; markPaid: string; markCancelled: string; note: string; save: string; saved: string } }) {
  const [note, setNote] = useState(r.note);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const act = (patch: { status?: string; astrologer_note?: string }) =>
    start(async () => {
      const res = await updateReading(r.id, patch);
      setMsg(res.ok ? d.saved : res.error);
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
        <div className="flex gap-2">
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "paid" })} className={btnPrimary}>{d.markPaid}</button>}
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "cancelled" })} className={btnGhost}>{d.markCancelled}</button>}
          <button type="button" disabled={pending} title="e-mail" aria-label="e-mail" onClick={() => start(async () => { const res = await resendMail(r.status === "paid" ? "reading_ready" : "reading_received", r.id); setMsg(res.ok ? "✉ ✓" : res.error); })} className={btnGhost}>✉</button>
          <button type="button" onClick={() => setOpen(!open)} className={btnGhost}>✎</button>
        </div>
      </div>
      {open && (
        <div className="mt-4 space-y-2 pl-0 md:pl-20">
          <label className="block text-[11px] tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{d.note}</label>
          <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} className={textareaClass} />
          <button type="button" disabled={pending} onClick={() => act({ astrologer_note: note })} className={btnPrimary}>{d.save}</button>
        </div>
      )}
      {msg && <p className="mt-2 text-xs text-[#8A6A33] md:pl-20">{msg}</p>}
    </li>
  );
}
