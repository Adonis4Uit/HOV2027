"use client";
// Admin › Guides › The first half hour (H60): one road by role, one step at a time; what is ticked stays in her account.
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { useItems } from "@/lib/my-items";
import { START_ROLES, type StartRole } from "@/lib/start-manual";
import { l, useL } from "./studio/kit";
import { btnGhost, btnPrimary } from "./ui";

const T = { min: l("{n} min", "{n} min", "{n} min"), left: l("Zostało około {n} minut", "About {n} minutes left", "Mancano circa {n} minuti"), all: l("Gotowe. Witaj w zespole.", "Done. Welcome to the team.", "Fatto. Benvenuta, benvenuto nel team."), go: l("Otwórz", "Open", "Apri"), know: l("Udało się, gdy:", "You have it when:", "Ci sei quando:"), done: l("Zrobione", "Done", "Fatto"), undo: l("Jeszcze raz", "Once more", "Ancora una volta"), again: l("Zacznij od nowa", "Start again", "Ricomincia"), print: l("Drukuj", "Print", "Stampa"), who: l("Czym się zajmujesz?", "What will you do?", "Di che cosa ti occupi?") };
export function StartManual({ mine }: { /** The roads of the person who is looking; an administrator sees them all. */ mine: StartRole[] }) {
  const L = useL(), i = { pl: 0, en: 1, it: 2 }[L], store = useItems<{ on: string[] }>("firsthour"), roles = START_ROLES.filter((r) => mine.includes(r.id)), [at, setAt] = useState<StartRole>(roles[0]?.id ?? "shop"), r = roles.find((x) => x.id === at) ?? roles[0];
  if (!r) return null;
  const on = store.items?.find((x) => x.ref === r.id)?.data.on ?? [], left = r.steps.filter((s) => !on.includes(s.id)).reduce((n, s) => n + s.min, 0), next = r.steps.find((s) => !on.includes(s.id))?.id;
  const tick = (id: string) => void store.put(r.id, { on: on.includes(id) ? on.filter((x) => x !== id) : [...on, id] });
  return (
    <div>
      {roles.length > 1 && <div data-print-hide><p className="text-[16px] opacity-70">{T.who[L]}</p><div className="mt-3 flex flex-wrap gap-2">{roles.map((x) => <button key={x.id} type="button" aria-pressed={x.id === r.id} onClick={() => setAt(x.id)} className={cn("min-h-12 rounded-full px-5 text-[16px]", x.id === r.id ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/12 dark:border-white/15")}>{x.name[i]}</button>)}</div></div>}
      <div className="mt-8 rounded-2xl bg-[#17151A] p-6 text-[#F3E9DD] sm:p-9"><h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight text-balance">{r.lead[i]}</h2><div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={r.steps.length} aria-valuenow={on.length}><div className="h-full rounded-full bg-[#C6A15B] transition-[width] duration-700" style={{ width: `${(on.length / r.steps.length) * 100}%` }} /></div><p className="mt-3 text-[16px] text-[#E7CB93]" role="status">{left ? T.left[L].replace("{n}", String(left)) : T.all[L]}</p></div>
      <ol className="mt-6 space-y-4">{r.steps.map((s, n) => { const ok = on.includes(s.id); return (
        <li key={s.id} className={cn("grid gap-x-7 gap-y-4 rounded-2xl border p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-7", s.id === next ? "border-[#C6A15B] bg-white dark:bg-white/[0.05]" : "border-black/[0.07] bg-white/60 dark:border-white/10 dark:bg-transparent")}>
          <span className={cn("grid h-12 w-12 place-items-center rounded-full font-display text-xl", ok ? "bg-[#C6A15B] text-[#17151A]" : "border border-black/15 dark:border-white/20")}>{ok ? <Icon name="check" className="h-5 w-5" /> : n + 1}</span>
          <div className="min-w-0"><h3 className="font-display text-[1.55rem] leading-tight">{s.t[i]} <span className="ml-1 font-sans text-[15px] opacity-60">{T.min[L].replace("{n}", String(s.min))}</span></h3><p className="mt-2 max-w-2xl text-[17px] leading-relaxed">{s.x[i]}</p><p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-75">{T.know[L]} {s.ok[i]!.charAt(0).toLowerCase() + s.ok[i]!.slice(1)}</p></div>
          <div data-print-hide className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch"><Link href={s.href.startsWith("/admin") ? hereAdmin(s.href) : s.href} className={cn(btnGhost, "justify-center")}>{T.go[L]}</Link><button type="button" aria-pressed={ok} onClick={() => tick(s.id)} className={cn(ok ? btnGhost : btnPrimary, "justify-center")}>{T[ok ? "undo" : "done"][L]}</button></div>
        </li>); })}</ol>
      <div data-print-hide className="mt-6 flex flex-wrap gap-2"><button type="button" onClick={() => print()} className={btnGhost}>{T.print[L]}</button>{on.length > 0 && <button type="button" onClick={() => void store.drop(r.id)} className={btnGhost}>{T.again[L]}</button>}</div>
    </div>
  );
}
