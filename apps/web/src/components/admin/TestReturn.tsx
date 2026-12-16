"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { backToAdmin } from "@/lib/impersonate";
import { TT, testL, useTestSession } from "./useTestSession";

/**
 * The way back to the administrator while browsing as a test account, in plain sight even when the test bar is
 * hidden: a gold row in the account menus, a block in the account navigation, a card on the Account page and in
 * the app (Me, More). Invisible for everybody else.
 */
export function TestReturn({ variant, app = false, onDone }: { variant: "menu" | "nav" | "card"; app?: boolean; onDone?: () => void }) {
  const L = testL(useLocale());
  const { active, name, hidden, setHidden } = useTestSession();
  const [busy, setBusy] = useState(false);
  if (!active) return null;
  const go = async () => { setBusy(true); onDone?.(); await backToAdmin(app ? "/hovapp/admin?tab=tests" : "/admin/settings"); setBusy(false); };
  if (variant === "menu" || variant === "nav")
    return (
      <div className={cn("bg-amber-400/15 text-[#5a4206] dark:text-amber-100", variant === "menu" ? "border-b border-amber-500/30 px-4 py-3" : "mb-3 rounded-sm border border-amber-500/40 px-4 py-3 lg:mb-5")}>
        <p className="text-[10px] leading-snug tracking-[0.16em] uppercase opacity-80">{TT.as[L]}</p>
        <p className="mt-0.5 truncate text-[12px]">{name}</p>
        <button type="button" role={variant === "menu" ? "menuitem" : undefined} disabled={busy} onClick={() => void go()} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-[#3a2a06] px-4 text-center text-[11px] leading-snug tracking-[0.12em] text-amber-50 uppercase disabled:opacity-60">
          <Icon name="shield" className="h-3.5 w-3.5 shrink-0" />{busy ? TT.going[L] : TT.back[L]}
        </button>
        {hidden && <button type="button" onClick={() => setHidden(false)} className="mt-1.5 w-full text-center text-[11px] underline underline-offset-2">{TT.show[L]}</button>}
      </div>
    );
  return (
    <section className={cn("rounded-3xl border p-5", app ? "border-amber-300/40 bg-amber-500/15 text-amber-50" : "border-amber-500/40 bg-amber-400/10")}>
      <p className="text-[10px] tracking-[0.22em] uppercase opacity-80">{TT.as[L]}</p>
      <p className="mt-1 font-display text-xl leading-tight">{name}</p>
      <p className="mt-2 text-sm leading-relaxed opacity-80">{TT.card[L]}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={busy} onClick={() => void go()} className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-center text-[11px] leading-snug tracking-[0.14em] uppercase disabled:opacity-60", app ? "bg-amber-200 text-[#2a1c02]" : "bg-[#3a2a06] text-amber-50")}>
          <Icon name="shield" className="h-4 w-4 shrink-0" />{busy ? TT.going[L] : TT.back[L]}
        </button>
        <button type="button" onClick={() => setHidden(!hidden)} className="inline-flex min-h-11 items-center justify-center rounded-full border border-current/30 px-5 text-center text-[11px] leading-snug tracking-[0.14em] uppercase">
          {hidden ? TT.show[L] : TT.hide[L]}
        </button>
      </div>
    </section>
  );
}
