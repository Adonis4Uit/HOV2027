"use client";
// On top of every page of the dashboard, only when something is closed for an emergency or an AI ceiling is near.
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { type AiCaps, type AiSpend, capWarn, type Emergency, EMERGENCY_KEYS, GROUP_NAME } from "@/lib/control";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, useL } from "../studio/kit";

const T = { shut: l("Zamknięte awaryjnie: {x}", "Closed for an emergency: {x}", "Chiuso per emergenza: {x}"), see: l("Otwórz", "Open", "Apri"), near: l("Limit AI, {x}: {n}%", "AI ceiling, {x}: {n}%", "Tetto dell'IA, {x}: {n}%"), k: { pay: l("zakupy", "purchases", "acquisti"), ai: l("AI", "AI", "IA"), join: l("nowe konta", "new accounts", "nuovi account") } };
export function ControlStrip({ e, caps }: { e: Emergency; caps: AiCaps }) {
  const L = useL(), path = usePathname(), shut = EMERGENCY_KEYS.filter((k) => e[k]), has = caps.on && Object.keys(caps).length > 1, [spend, setSpend] = useState<AiSpend | null>(null);
  useEffect(() => { if (has) void supabaseBrowser().rpc("ai_spend_admin" as never).then(({ data }) => setSpend(data as AiSpend | null)); }, [has, path]);
  const w = spend ? capWarn(caps, spend)[0] : undefined;
  if (path.startsWith("/admin/control") || (!shut.length && !w)) return null;
  const box = "mb-5 flex min-h-11 flex-wrap items-center justify-between gap-x-5 gap-y-1 rounded-xl border px-4 py-2.5 text-[15px]";
  return (
    <div className="print:hidden">
      {shut.length > 0 && <Link href="/admin/control?t=emergency" className={cn(box, "border-red-600/50 bg-red-600/10")}><span>{T.shut[L].replace("{x}", shut.map((k) => T.k[k][L]).join(", "))}</span><span className="underline underline-offset-4">{T.see[L]}</span></Link>}
      {w && <Link href="/admin/control?t=ai" className={cn(box, w.f >= 1 ? "border-red-600/50 bg-red-600/10" : "border-amber-500/50 bg-amber-500/12")}><span>{T.near[L].replace("{x}", GROUP_NAME[w.g][L]).replace("{n}", String(Math.round(w.f * 100)))}</span><span className="underline underline-offset-4">{T.see[L]}</span></Link>}
    </div>
  );
}
