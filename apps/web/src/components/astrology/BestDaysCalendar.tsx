"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import type { Act, BestDay } from "@/lib/best-days";

const ICON: Record<Act, string> = { shop: "♀", hair: "✂", date: "♡", start: "✦", rest: "☾" };

/** The month grid of good days, with a filter by activity and the details of a tapped day. */
export function BestDaysCalendar({ days, first, acts, labels, signs, today }: { days: BestDay[]; first: number; acts: readonly Act[]; labels: { all: string; acts: Record<Act, string>; why: Record<Act, string>; week: string[]; mercuryRx: string; venusRx: string; moonIn: string; pickDay: string; nothing: string }; signs: Record<string, string>; today: number | null }) {
  const [act, setAct] = useState<Act | null>(null);
  const [pick, setPick] = useState<number | null>(today);
  const d = days.find((x) => x.day === pick) ?? null;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <div className="hov-noscrollbar hov-bleed hov-x flex gap-1.5 overflow-x-auto pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => setAct(null)} className={cn("h-10 shrink-0 rounded-full border px-4 text-[12px]", !act ? "border-ink bg-ink text-bg" : "border-hairline")}>{labels.all}</button>
          {acts.map((a) => <button key={a} type="button" onClick={() => setAct(a === act ? null : a)} className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[12px] whitespace-nowrap", act === a ? "border-gold bg-gold/15" : "border-hairline")}><span className="text-gold">{ICON[a]}</span> {labels.acts[a]}</button>)}
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] tracking-[0.11em] text-muted uppercase">{labels.week.map((w) => <span key={w}>{w}</span>)}</div>
        <ol className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: first }, (_, i) => <li key={`e${i}`} />)}
          {days.map((x) => {
            const hit = act ? x.acts.includes(act) : x.acts.length > 0;
            return (
              <li key={x.day}>
                <button type="button" onClick={() => setPick(x.day)} aria-pressed={pick === x.day} className={cn("flex aspect-square w-full flex-col items-center justify-between rounded-xl border p-1 transition sm:p-1.5", pick === x.day ? "border-ink" : hit ? "border-gold/60 bg-gold/10" : "border-hairline opacity-60", today === x.day && "ring-2 ring-gold")}>
                  <span className="flex w-full items-center justify-between"><span className="font-mono text-[11px]">{x.day}</span>{x.peak && <MoonGlyph angle={x.phase * 45} className="h-3 w-3" />}</span>
                  <span className="flex flex-wrap justify-center gap-0.5 text-[11px] leading-none text-gold">{(act ? x.acts.filter((a) => a === act) : x.acts).map((a) => <span key={a}>{ICON[a]}</span>)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="rounded-[24px] border border-hairline p-6 lg:sticky lg:top-[calc(var(--hov-header-h)+1.5rem)] lg:self-start">
        {!d ? <p className="text-sm text-muted">{labels.pickDay}</p> : (
          <>
            <p className="font-display text-5xl leading-none">{d.day}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted"><MoonGlyph angle={d.phase * 45} className="h-5 w-5 shrink-0" /> {labels.moonIn.replace("{sign}", signs[d.sign] ?? d.sign)}</p>
            {d.acts.length ? (
              <ul className="mt-5 space-y-3">
                {d.acts.map((a) => <li key={a} className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">{ICON[a]}</span><span><span className="block font-display text-lg leading-tight">{labels.acts[a]}</span><span className="block text-sm text-muted">{labels.why[a]}</span></span></li>)}
              </ul>
            ) : <p className="mt-5 text-sm text-muted">{labels.nothing}</p>}
            {(d.mercuryRx || d.venusRx) && <div className="mt-5 space-y-1 border-t border-hairline pt-4 text-[12px] text-muted">{d.mercuryRx && <p>☿ ℞ {labels.mercuryRx}</p>}{d.venusRx && <p>♀ ℞ {labels.venusRx}</p>}</div>}
          </>
        )}
      </div>
    </div>
  );
}
