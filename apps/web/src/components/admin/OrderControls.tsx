"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { saveOrderNotes, setOrderStatus } from "@/lib/actions/admin";
import { btnGhost, btnPrimary, Field, inputClass, textareaClass } from "./ui";

export function OrderControls({ id, status, tracking, notes, d }: { id: string; status: string; tracking: string; notes: string; d: { setStatus: string; tracking: string; adminNotes: string; help: string; save: string; saved: string; status: Record<string, string> } }) {
  const [s, setS] = useState(status);
  const [tr, setTr] = useState(tracking);
  const [n, setN] = useState(notes);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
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
      {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
    </div>
  );
}
