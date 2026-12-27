"use client";
// G34 (switch «mendVenus», off: part of Admin › Tailoring): mending that shows and becomes part of the garment, chosen by the sign of Venus.
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { cn } from "@/lib/cn";
import { type RoomData, RoomTop, usePick } from "./rooms";

const WAYS = ["sashiko", "darn", "flower", "patch", "beads", "gold"] as const, HURTS = ["hole", "elbow", "seam", "stain", "button"] as const;
type Way = (typeof WAYS)[number];
export const MEND_OF: Record<Sign, { way: Way; thread: string }> = { aries: { way: "sashiko", thread: "#D8432B" }, taurus: { way: "flower", thread: "#B77A8C" }, gemini: { way: "patch", thread: "#E3B23C" }, cancer: { way: "darn", thread: "#C9CDD6" }, leo: { way: "gold", thread: "#D9A441" }, virgo: { way: "darn", thread: "#7C8B6F" }, libra: { way: "flower", thread: "#E7A9A9" }, scorpio: { way: "beads", thread: "#6E1530" }, sagittarius: { way: "patch", thread: "#7B4FA0" }, capricorn: { way: "sashiko", thread: "#E9E2D2" }, aquarius: { way: "beads", thread: "#4FB3C6" }, pisces: { way: "gold", thread: "#8FC7BE" } };

/** A piece of cloth with the mending on it, drawn in the thread of the sign. */
function Cloth({ way, thread: own, className }: { way: Way; thread: string; className?: string }) {
  const thread = way === "gold" ? "#D9A441" : own;
  const s = { stroke: thread, strokeWidth: 2.4, strokeLinecap: "round" as const, fill: "none" }, r = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <svg viewBox="0 0 240 180" aria-hidden className={className}>
      <rect width="240" height="180" rx="14" fill="#2b2f45" />{r(23).map((i) => <path key={i} d={`M0 ${i * 8 + 4}H240`} stroke="#fff" strokeOpacity=".045" />)}{r(30).map((i) => <path key={i} d={`M${i * 8 + 4} 0V180`} stroke="#fff" strokeOpacity=".045" />)}
      {way === "sashiko" && r(5).flatMap((y) => r(7).map((x) => <path key={`${x}${y}`} d={`M${50 + x * 23.3 - 6} ${43 + y * 23.5}h12M${50 + x * 23.3} ${43 + y * 23.5 - 6}v12`} {...s} />))}
      {way === "darn" && <g transform="translate(75 45)">{r(11).map((i) => <path key={i} d={`M0 ${i * 9}h90`} {...s} strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={i % 2 ? 9 : 0} />)}{r(11).map((i) => <path key={`v${i}`} d={`M${i * 9} 0v90`} {...s} strokeOpacity=".55" strokeWidth="4" strokeDasharray="9 9" strokeDashoffset={i % 2 ? 0 : 9} />)}</g>}
      {way === "flower" && [[88, 78, 1], [146, 66, 0.72], [128, 122, 0.85]].map(([x, y, k], j) => <g key={j} transform={`translate(${x} ${y}) scale(${k})`}>{r(8).map((i) => <path key={i} d="M0-7C-11-20-7-34 0-38 7-34 11-20 0-7Z" transform={`rotate(${i * 45})`} {...s} fill={thread} fillOpacity=".25" />)}<circle r="6" fill="#F3DFAE" /></g>)}
      {way === "patch" && <><path d="M72 44 166 38 174 132 66 140Z" fill={thread} fillOpacity=".55" />{r(9).map((i) => <path key={i} d={`M${74 + i * 11.5} ${40 - i * 0.7}v9M${68 + i * 13} ${135 - i}v9`} {...s} stroke="#F6EFE0" />)}{r(8).map((i) => <path key={`s${i}`} d={`M${70 - i * 0.7} ${52 + i * 11.5}h-9M${167 + i} ${48 + i * 11}h9`} {...s} stroke="#F6EFE0" />)}</>}
      {way === "beads" && r(46).map((i) => { const a = i * 2.4, d = 8.6 * Math.sqrt(i); return <circle key={i} cx={(120 + d * Math.cos(a)).toFixed(1)} cy={(90 + d * Math.sin(a) * 0.95).toFixed(1)} r={i % 5 ? 3 : 4.6} fill={i % 3 ? thread : "#F3DFAE"} />; })}
      {way === "gold" && <><path d="M58 28C74 52 98 50 104 78S146 96 150 122s28 22 34 34M104 78C90 92 86 104 70 112M150 122c-14 6-20 18-22 32" {...s} strokeWidth="5" /><path d="M58 28C74 52 98 50 104 78S146 96 150 122s28 22 34 34" stroke="#FFF3CF" strokeWidth="1.2" fill="none" strokeOpacity=".8" /></>}
    </svg>
  );
}

export function MendVenus(d: RoomData) {
  const t = useTranslations("MendVenus"), [s, pick, mine, ready] = usePick(), line = lineOf(d.app), m = MEND_OF[s], [w, setW] = useState<Way | null>(null), way = w ?? m.way;
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={(x) => { pick(x); setW(null); }} mine={mine} label={t("ring")} pic="look" />
      <section className="grid items-center gap-x-14 gap-y-8 md:grid-cols-2"><Cloth key={s + way} way={way} thread={m.thread} className="hov-film-in w-full" />
        <div><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><p className="mt-4 text-[18px] leading-relaxed">{t(`s.${s}`)}</p><h3 className="mt-8 font-display text-[1.7rem] leading-tight">{t(`w.${way}.n`)}</h3><p className="mt-2.5 text-[17.5px] leading-relaxed">{t(`w.${way}.x`)}</p><p className="mt-4 text-[17px] leading-relaxed text-gold">{t(`w.${way}.need`)}</p></div></section>
      <section><h2 className={H2}>{t("all")}</h2><div role="group" aria-label={t("all")} className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{WAYS.map((k) => <button key={k} type="button" aria-pressed={k === way} onClick={() => { setW(k); window.scrollBy({ top: -420, behavior: "smooth" }); }} className={cn("rounded-[18px] border p-2 text-left transition-colors", k === way ? "border-gold" : cn(line, "hover:border-gold/60"))}><Cloth way={k} thread={m.thread} className="w-full" /><span className="flex min-h-12 items-center px-2 text-[16px] leading-tight">{t(`w.${k}.n`)}</span></button>)}</div></section>
      <section><h2 className={H2}>{t("hurtT")}</h2><dl className="mt-7">{HURTS.map((k) => <div key={k} className={cn("grid gap-x-12 gap-y-1.5 border-t py-6 md:grid-cols-[15rem_minmax(0,1fr)]", line)}><dt className="font-display text-[1.45rem] leading-tight">{t(`h.${k}.t`)}</dt><dd className="text-[17.5px] leading-relaxed">{t(`h.${k}.x`)}</dd></div>)}</dl></section>
    </div>
  );
}
