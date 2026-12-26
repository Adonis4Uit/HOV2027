"use client";
// Admin, Control, «Ready to open» (F1): everything still missing before the real launch, in green or red, with the way to put each row right.
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { LAUNCH_GROUP, LAUNCH_TEXT, type LaunchGroup, type LaunchRow } from "@/lib/launch-text";
import { setSetting } from "@/lib/save-setting";
import { l, pill, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnGhost, Card } from "../ui";

const T = {
  ready: l("Wszystko gotowe: można otwierać.", "Everything is ready: you can open.", "È tutto pronto: puoi aprire."), left: l("Do otwarcia brakuje: {n}", "Still missing before opening: {n}", "Prima di aprire mancano: {n}"),
  of: l("{a} z {b} gotowych", "{a} of {b} ready", "{a} su {b} pronte"), fix: l("Popraw", "Put it right", "Sistema"), see: l("Otwórz", "Open", "Apri"), tick: l("Zrobione", "Done", "Fatto"), untick: l("Cofnij", "Undo", "Togli"), hand: l("zaznaczasz ręcznie", "you tick it yourself", "la spunti tu"), on: l("zrobione {d}", "done on {d}", "fatto il {d}"),
  soft: l("nieobowiązkowe", "optional", "facoltativo"), only: l("Tylko brakujące", "Only what is missing", "Solo quello che manca"), all: l("Wszystko", "Everything", "Tutto"), err: l("Nie udało się zapisać.", "It was not saved.", "Non è stato salvato."), again: l("Sprawdź jeszcze raz", "Look again", "Ricontrolla"),
};
export function LaunchBoard({ rows, done }: { rows: LaunchRow[]; done: Record<string, string> }) {
  const L = useL(), toast = useToast(), router = useRouter(), [only, setOnly] = useState(true), [mine, setMine] = useState(done);
  const list = rows.map((r) => (r.hand ? { ...r, ok: !!mine[r.k], v: mine[r.k] ?? "" } : r)), must = list.filter((r) => !r.soft), ok = must.filter((r) => r.ok).length, miss = must.length - ok, pc = Math.round((ok / Math.max(1, must.length)) * 100);
  const tick = async (k: string) => { const v = { ...mine }; if (v[k]) delete v[k]; else v[k] = new Date().toISOString().slice(0, 10); setMine(v); const r = await setSetting("launch", { done: v }); if (!r.ok) { setMine(mine); toast(T.err[L], "error"); } };
  const shown = (g: LaunchGroup) => list.filter((r) => r.g === g && (!only || !r.ok)).sort((a, b) => Number(a.ok) - Number(b.ok) || Number(!!a.soft) - Number(!!b.soft));
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
          <svg viewBox="0 0 44 44" className="h-24 w-24 shrink-0 -rotate-90" role="img" aria-label={`${pc}%`}><circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeWidth="4" className="text-black/10 dark:text-white/10" /><circle cx="22" cy="22" r="19" fill="none" stroke={miss ? "#C6A15B" : "#059669"} strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pc} 100`} /><text x="22" y="22" transform="rotate(90 22 22)" textAnchor="middle" dominantBaseline="central" className="fill-current font-display text-[11px]">{pc}%</text></svg>
          <div className="min-w-0 flex-1 basis-56"><p className="font-display text-3xl leading-tight">{miss ? T.left[L].replace("{n}", String(miss)) : T.ready[L]}</p><p className={cn(soft, "mt-1")}>{T.of[L].replace("{a}", String(ok)).replace("{b}", String(must.length))}</p></div>
          <button type="button" onClick={() => router.refresh()} className={btnGhost}>{T.again[L]}</button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2"><button type="button" aria-pressed={only} onClick={() => setOnly(true)} className={pill(only)}>{T.only[L]}</button><button type="button" aria-pressed={!only} onClick={() => setOnly(false)} className={pill(!only)}>{T.all[L]}</button></div>
      </Card>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {(Object.keys(LAUNCH_GROUP) as LaunchGroup[]).map((g) => { const xs = shown(g), tot = list.filter((r) => r.g === g && !r.soft), good = tot.filter((r) => r.ok).length; return !xs.length && only ? null : (
          <Card key={g}>
            <div className="mb-2 flex items-baseline justify-between gap-4"><h2 className="font-display text-2xl">{LAUNCH_GROUP[g][L]}</h2><span className={cn(soft, "tabular-nums")}>{good}/{tot.length}</span></div>
            <ul className="divide-y divide-black/[0.06] dark:divide-white/10">{xs.map((r) => { const t = LAUNCH_TEXT[r.k]!; return (
              <li key={r.k} className="flex gap-3 py-4">
                <span aria-hidden className={cn("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full", r.ok ? "bg-emerald-600/12 text-emerald-700 dark:text-emerald-300" : r.soft ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-red-600/12 text-red-700 dark:text-red-300")}><Icon name={r.ok ? "check" : "close"} className="h-3.5 w-3.5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] leading-snug">{t.n[L]}{r.soft && <span className="text-black/50 dark:text-white/50"> · {T.soft[L]}</span>}{r.hand && !r.ok && <span className="text-black/50 dark:text-white/50"> · {T.hand[L]}</span>}</p>
                  {r.hand && r.ok ? <p className={cn(soft, "mt-0.5")}>{T.on[L].replace("{d}", new Date(`${r.v}T12:00:00`).toLocaleDateString(L))}</p> : !r.ok && <p className={cn(soft, "mt-0.5")}>{t.d[L].replace("{v}", String(r.v) || "0")}{r.names?.length ? ` ${r.names.join(", ")}.` : ""}</p>}
                  {(!r.ok || r.hand) && <div className="mt-2.5 flex flex-wrap gap-2">{!r.ok && <Link href={r.href} className={btnGhost}>{r.hand ? T.see[L] : T.fix[L]}</Link>}{r.hand && <button type="button" onClick={() => void tick(r.k)} className={btnGhost}>{r.ok ? T.untick[L] : T.tick[L]}</button>}</div>}
                </div>
              </li>
            ); })}</ul>
          </Card>
        ); })}
      </div>
    </div>
  );
}
