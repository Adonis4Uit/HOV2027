"use client";
// N89 (switch «matrixDays»): things to do with the Matrix a little every day. E69 one arcanum to care for in twenty-two small steps,
// E78 twenty-two questions to answer in writing or aloud, E77 what was written a year ago, read again.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Opening } from "@/components/mine/kit";
import { useFeature } from "@/components/ui/SiteUi";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import { matrixPro } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { AloudPart } from "./AloudPart";
import { Chapters, DoorCard } from "./bits";
import { CarePart } from "./CarePart";
import { YearPart } from "./YearPart";

const ALL = ["care", "aloud", "year"] as const;
type Part = (typeof ALL)[number];
export function MatrixDays({ texts, app }: { texts: DeepTexts; app?: boolean }) {
  const t = useTranslations("MatrixDays"), birth = useBirth(), box = useRef<HTMLDivElement>(null), [part, setPart] = useState<Part>("care"), on = { care: true, aloud: useFeature("matrixAloud"), year: useFeature("matrixThen") }, list = ALL.filter((k) => on[k]), cur = list.includes(part) ? part : "care";
  useEffect(() => { const p = new URLSearchParams(location.search).get("part"); if (p && (ALL as readonly string[]).includes(p)) setPart(p as Part); }, []);
  const m = useMemo(() => (birth.ready && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(birth.date) ? matrixPro(birth.date) : null), [birth.ready, birth.date]), mine = m ? [...new Set([m.A, m.E, m.B, m.C, m.D])] : [];
  const go = (k: Part) => { setPart(k); track(`mdays.${k}`); const u = new URL(location.href); u.searchParams.set("part", k); history.replaceState(history.state, "", u); };
  return (
    <div className="space-y-12 md:space-y-16">
      <Opening title={t("title")} lead={t("lead")} glow="#23402f" art={<div aria-hidden className="relative mx-auto grid aspect-square w-full max-w-[330px] place-items-center"><Ring done={new Set(Array.from({ length: 8 }, (_, i) => i + 1))} now={9} /><DoorCard n={mine[0] ?? 17} app sizes="150px" className="absolute w-[40%]" /></div>} />
      <div ref={box} className="grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <Chapters list={list.map((k) => ({ k, name: t(`tab.${k}`) }))} now={cur} go={go} label={t("chapters")} app={app} />
        <div key={cur} className="hov-two-in min-w-0">{cur === "care" ? <CarePart x={texts} mine={mine} app={app} /> : cur === "aloud" ? <AloudPart x={texts} mine={mine} app={app} /> : <YearPart app={app} />}</div>
      </div>
    </div>
  );
}
/** Twenty-two beads in a circle: one lights up for every day done. */
export function Ring({ done, now, go, label }: { done: Set<number>; now?: number; go?: (d: number) => void; label?: (d: number) => string }) {
  return <svg viewBox="0 0 400 400" role={go ? "group" : undefined} aria-hidden={go ? undefined : true} className="w-full"><circle cx="200" cy="200" r="172" fill="none" stroke="#C9A46A" strokeOpacity=".28" strokeWidth="1.5" />{Array.from({ length: 22 }, (_, i) => { const d = i + 1, a = (i / 22) * Math.PI * 2 - Math.PI / 2, x = +(200 + 172 * Math.cos(a)).toFixed(1), y = +(200 + 172 * Math.sin(a)).toFixed(1), ok = done.has(d), on = d === now, can = !!go && (ok || on); return (
    <g key={d} role={can ? "button" : undefined} tabIndex={can ? 0 : undefined} aria-label={can ? label?.(d) : undefined} onClick={() => can && go(d)} onKeyDown={(e) => { if (can && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(d); } }} className={can ? "cursor-pointer outline-none [&:focus-visible>circle:last-of-type]:stroke-[#F6E3B8] [&:focus-visible>circle:last-of-type]:stroke-[4]" : undefined}>
      {on && <circle cx={x} cy={y} r="22" fill="none" stroke="#C9A46A" strokeWidth="1.5" className="origin-center motion-safe:animate-pulse" />}<circle cx={x} cy={y} r="16" fill={ok ? "#C9A46A" : "#1d1420"} stroke="#C9A46A" strokeOpacity={ok || on ? 1 : 0.45} strokeWidth="1.5" /><text x={x} y={y + 5} textAnchor="middle" fontSize="14" fill={ok ? "#1A0A14" : "#E8CB8F"} fillOpacity={ok || on ? 1 : 0.6}>{d}</text></g>); })}</svg>;
}
