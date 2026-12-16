"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { backToAdmin } from "@/lib/impersonate";
import { TT, testL, useTestSession } from "./useTestSession";

/**
 * Shown while the administrator browses as a test account in this browser: who, the one-click way back,
 * and "Hide the bar" to see the site exactly like a real customer (the way back then stays in the account menu,
 * the Account page and, in the app, Me / More).
 */
export function ImpersonateBar({ app = false }: { app?: boolean }) {
  const L = testL(useLocale());
  const { active, name, hidden, setHidden } = useTestSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(false);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(false), 6500); return () => clearTimeout(t); }, [note]);
  if (!active) return null;
  if (hidden)
    return note ? (
      <div role="status" className="fixed inset-x-3 bottom-4 z-[90] mx-auto max-w-md rounded-2xl bg-[#3a2a06] px-4 py-3 text-center text-[12px] leading-snug text-amber-50 shadow-xl">{app ? TT.hiddenNoteApp[L] : TT.hiddenNote[L]}</div>
    ) : null;
  return (
    <div role="status" className={app ? "border-b border-amber-300/30 bg-amber-500/20 text-amber-50" : "sticky top-0 z-[60] bg-[#3a2a06] text-amber-50"}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 text-[12px] leading-tight">
        <span className="min-w-0"><b className="tracking-[0.12em] uppercase">{TT.as[L]}</b> · {name}</span>
        <span className="flex flex-wrap items-center gap-2">
          <button type="button" title={TT.hideWhy[L]} onClick={() => { setHidden(true); setNote(true); }} className="inline-flex min-h-8 items-center rounded-full border border-amber-200/50 px-3 text-center text-[11px]">{TT.hide[L]}</button>
          <button type="button" disabled={busy} onClick={async () => { setBusy(true); await backToAdmin(app ? "/hovapp/admin?tab=tests" : "/admin/settings"); setBusy(false); }} className="inline-flex min-h-8 items-center rounded-full bg-amber-200 px-4 text-center text-[11px] font-medium text-[#2a1c02] disabled:opacity-60">
            {busy ? TT.going[L] : TT.back[L]}
          </button>
        </span>
      </div>
    </div>
  );
}
