"use client";
import type { VenusCycle } from "@hov/astro/skies";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { bornAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, Night, useBorn } from "./kit";

type At = { n: number; from: Date; to: Date; cycle: VenusCycle };
type Data = { mine: At; now: At; back: { from: Date; to: Date }; t: number };
const TIME = ["hidden", "morning", "morning", "morning", "hidden", "evening", "evening", "evening"] as const;
/** Where the edges of the chapters fall on the drawing: the turn seen from the Earth, 0 at the bottom (between us and the Sun), then up on the right. */
const EDGE = [-14, 14, 50, 104, 152, 208, 256, 310, 346];
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [Math.round(Math.sin(a) * r * 100) / 100, Math.round(Math.cos(a) * r * 100) / 100] as const; };
const arc = (n: number, r0: number, r1: number) => { const a = EDGE[n - 1]! + 1.2, b = EDGE[n]! - 1.2, [ax, ay] = P(a, r1), [bx, by] = P(b, r1), [cx, cy] = P(b, r0), [dx, dy] = P(a, r0); return `M${ax} ${ay}A${r1} ${r1} 0 0 0 ${bx} ${by}L${cx} ${cy}A${r0} ${r0} 0 0 1 ${dx} ${dy}Z`; };
const angleOf = (x: At, at: Date) => { const f = (at.getTime() - x.from.getTime()) / (x.to.getTime() - x.from.getTime()); return EDGE[x.n - 1]! + (EDGE[x.n]! - EDGE[x.n - 1]!) * Math.min(0.96, Math.max(0.04, f)); };

/** B9: the eight chapters of the nineteen months of Venus, hers and today's (switch «venusChapter»). */
export function VenusChapter({ app }: { app?: boolean }) {
  const t = useTranslations("Chapter"), fmt = useFormatter(), b = useBorn(), [d, setD] = useState<Data | null>(null), [today, setToday] = useState<{ x: At; t: number } | null>(null), [sel, setSel] = useState(0), line = lineOf(app);
  useEffect(() => { let off = false; void import("@hov/astro/skies").then(({ venusChapter }) => { if (off) return; const n = new Date(), x = venusChapter(n); setToday({ x, t: n.getTime() }); setSel((s) => s || x.n); }); return () => { off = true; }; }, []);
  useEffect(() => {
    if (!b.born || !today) return setD(null);
    let off = false; const when = bornAt(b.born);
    void import("@hov/astro/skies").then(({ nextChapter, venusChapter }) => { if (off) return; const mine = venusChapter(when); setD({ mine, now: today.x, back: nextChapter(mine.n, new Date(Math.max(today.t, today.x.to.getTime() - 1))), t: today.t }); setSel(mine.n); });
    return () => { off = true; };
  }, [b.born, today]);
  const day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric" }), name = (n: number) => t(`ch.${n}.name` as "ch.1.name");
  const mark = (deg: number, label: string, gold: boolean) => { const [x, y] = P(deg, 66), [lx, ly] = P(deg, gold ? 86 : 43); return <g key={label} pointerEvents="none"><circle cx={x} cy={y} r="5.4" fill={gold ? "#F6E3B8" : "#160d14"} stroke="#F6E3B8" strokeWidth="1.4" /><text x={lx} y={ly} fill="#F6E3B8" fontSize="8" textAnchor={!gold ? "middle" : lx > 30 ? "start" : lx < -30 ? "end" : "middle"} dominantBaseline="central">{label}</text></g>; };
  const orbit = (
    <figure className="mx-auto w-full max-w-[430px] lg:max-w-[470px]">
      <svg viewBox="-106 -92 212 214" className="block w-full" role="group" aria-label={t("orbit")}>
        <circle r="13" fill="#E8B547" /><circle r="19" fill="none" stroke="#E8B547" strokeOpacity=".45" /><circle r="25" fill="none" stroke="#E8B547" strokeOpacity=".2" /><text y="0.5" fontSize="6.6" fill="#3a2208" textAnchor="middle" dominantBaseline="central">{t("sun")}</text>
        {TIME.map((k, i) => { const n = i + 1, on = sel === n, [x, y] = P((EDGE[i]! + EDGE[i + 1]!) / 2, 66); return (
          <g key={n} role="button" tabIndex={0} aria-pressed={on} aria-label={`${n}. ${name(n)}`} onClick={() => setSel(n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(n); } }} className="cursor-pointer outline-none [&:focus-visible>path]:stroke-[#F6E3B8]">
            <path d={arc(n, 56, 76)} fill={k === "morning" ? "#E9A08B" : k === "evening" ? "#8C6FC4" : "#6b5a52"} fillOpacity={on ? 0.95 : 0.34} stroke="transparent" strokeWidth="1.6" className="transition-[fill-opacity] duration-300 motion-reduce:transition-none" />
            <text x={x} y={y} fontSize="9.5" fill={on ? "#160d14" : "#F3E9DD"} textAnchor="middle" dominantBaseline="central">{n}</text>
          </g>); })}
        <circle cy="103" r="7" fill="#5E86A8" /><path d="M-5 101q4 -4 7 0t3 4" stroke="#A7C59A" strokeWidth="1.8" fill="none" /><text y="116" fontSize="7.4" fill="#F3E9DD" fillOpacity=".8" textAnchor="middle">{t("earth")}</text>
        {d && mark(angleOf(d.mine, d.mine.from.getTime() <= bornAt(b.born!).getTime() ? bornAt(b.born!) : d.mine.from), t("you"), true)}
        {today && mark(angleOf(today.x, new Date(today.t)), t("now"), false)}
      </svg>
      <figcaption className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[14.5px] text-white/75">{([["#E9A08B", "morning"], ["#8C6FC4", "evening"], ["#6b5a52", "hidden"]] as const).map(([c, k]) => <span key={k} className="flex items-center gap-2"><i aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: c }} />{t(k)}</span>)}</figcaption>
    </figure>
  );
  const cyc = today?.x.cycle;
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#4a1f35" dateOnly art={orbit}>
        {d && <>
          <p className="mt-4 text-[17.5px] text-[#E8CB8F]">{t("yours", { n: d.mine.n })}</p>
          <p className="mt-1.5 font-display text-[clamp(2.6rem,8vw,4.6rem)] leading-[0.96] text-balance">{name(d.mine.n)}</p>
          <p className="mt-5 max-w-xl text-[18.5px] leading-relaxed text-white/90">{t(`ch.${d.mine.n}.born` as "ch.1.born")}</p>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-white/70">{d.mine.n === d.now.n ? t("same", { date: day(d.now.to) }) : t("back", { from: day(d.back.from), to: day(d.back.to) })}</p>
        </>}
      </Night>
      {sel > 0 && <section>
        <div className="hov-noscrollbar hov-bleed hov-x flex gap-2.5 overflow-x-auto pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t("orbit")}>{TIME.map((_, i) => <button key={i} type="button" aria-pressed={sel === i + 1} onClick={() => setSel(i + 1)} className={cn("min-h-12 shrink-0 rounded-full border px-5 text-[16px] transition-colors", sel === i + 1 ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{i + 1}. {name(i + 1)}</button>)}</div>
        <div key={sel} className="mt-9">
          <p className="text-[16px] text-gold first-letter:uppercase">{t(TIME[sel - 1]!)}{today?.x.n === sel && `. ${t("today", { n: sel, date: day(today.x.to) })}`}</p>
          <h2 className={cn(H2, "mt-2")}>{name(sel)}</h2>
          <dl className="mt-7 grid gap-x-14 md:grid-cols-2">{([["skyT", "sky"], ["bornT", "born"], ["styleT", "style"], ["nowT", "now"]] as const).map(([h, k]) => <div key={k} className={cn("border-t py-6", line)}><dt className="font-display text-2xl leading-tight">{t(h)}</dt><dd className="mt-2 text-[18px] leading-relaxed">{t(`ch.${sel}.${k}` as "ch.1.sky")}</dd></div>)}</dl>
        </div>
      </section>}
      {cyc && <section><h2 className={H2}>{t("dates")}</h2>
        <ol className={cn("mt-7 border-b", line)}>{([["dMeet", cyc.meet], ["dWest", cyc.west], ["dBehind", cyc.behind], ["dEast", cyc.east], ["dNext", cyc.next]] as const).map(([k, x]) => <li key={k} className={cn("grid gap-x-8 gap-y-0.5 border-t py-4 text-[17px] sm:grid-cols-[14rem_minmax(0,1fr)]", line, today && x.getTime() < today.t && "opacity-60")}><span className="tabular-nums">{day(x)}</span><span>{t(k)}</span></li>)}</ol>
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed opacity-65">{t("note")}</p></section>}
    </div>
  );
}
