"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { backToAdmin, readBack, type Back } from "@/lib/impersonate";

const T = {
  as: { pl: "Jesteś w koncie testowym", en: "You are in a test account", it: "Sei in un account di prova" },
  back: { pl: "Wróć do administratora", en: "Back to administrator", it: "Torna all'amministratore" },
  going: { pl: "Wracam…", en: "Going back…", it: "Torno…" },
};

/** Shown while the administrator browses as a test account in this browser: who, and the one-click way back. */
export function ImpersonateBar({ app = false }: { app?: boolean }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as "pl" | "en" | "it";
  const { user } = useAuth();
  const [b, setB] = useState<Back | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setB(readBack()), [user?.id]);
  if (!b || !user || user.email === b.email) return null;
  return (
    <div role="status" className={app ? "border-b border-amber-300/30 bg-amber-500/20 text-amber-50" : "sticky top-0 z-[60] bg-[#3a2a06] text-amber-50"}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 text-[12px] leading-tight">
        <span className="min-w-0"><b className="tracking-[0.12em] uppercase">{T.as[L]}</b> · {b.as || user.email}</span>
        <button type="button" disabled={busy} onClick={async () => { setBusy(true); await backToAdmin(app ? "/hovapp/admin?tab=tests" : "/admin/settings"); setBusy(false); }} className="inline-flex min-h-8 items-center rounded-full bg-amber-200 px-4 text-[11px] font-medium text-[#2a1c02] disabled:opacity-60">
          {busy ? T.going[L] : T.back[L]}
        </button>
      </div>
    </div>
  );
}
