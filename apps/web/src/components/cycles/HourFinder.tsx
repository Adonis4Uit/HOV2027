"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { CityField } from "@/components/calculator/CityField";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { instantOf, okBirth, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { GOLD_BTN, H2, INPUT, lineOf, useBorn } from "./kit";
import { mediaPic } from "@/lib/tile-pics";
import { useSiteUi } from "@/components/ui/SiteUi";
import Image from "next/image";

/** Which signs each answer speaks for (0 = Aries). */
const Q: Record<string, Record<string, number[]>> = {
  room: { a: [0, 4, 8], b: [1, 5, 9], c: [2, 6, 10], d: [3, 7, 11] },
  pace: { a: [0, 3, 6, 9], b: [1, 4, 7, 10], c: [2, 5, 8, 11] },
  seen: { a: [3, 7, 11], b: [0, 4, 8], c: [2, 5, 6], d: [1, 9, 10] },
  dress: { a: [5, 7, 9], b: [1, 3, 11], c: [0, 4, 8], d: [2, 6, 10] },
  anger: { a: [0, 4, 8], b: [1, 3, 7, 9], c: [2, 6, 10], d: [5, 11] },
  child: { a: [0, 2, 8], b: [1, 6, 11], c: [5, 9, 7], d: [3, 4, 10] },
  shy: { a: [3, 5, 7, 9], b: [4, 6, 8, 0], c: [1, 2, 10, 11] },
};
const PART: Record<string, [number, number]> = { night: [0, 6], morning: [6, 12], afternoon: [12, 18], evening: [18, 24] };
type Span = { sign: number; from: number; to: number };
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;

/** H21 (switch «hourFinder»): for whoever does not know the hour of birth: seven questions that narrow the possible ascendants, each with its hours. */
export function HourFinder({ signs, app }: { signs: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("HourFinder"), b = useBorn(), line = lineOf(app), src = mediaPic(useSiteUi().media, "tile.hourfind"), [ans, setAns] = useState<Record<string, string>>({}), [part, setPart] = useState(""), [spans, setSpans] = useState<Span[]>([]), [used, setUsed] = useState(""), ready = okBirth(b.f.date) && !!b.f.city, date = b.f.date, city = b.f.city;
  useEffect(() => {
    if (!okBirth(date) || !city) return setSpans([]);
    let off = false;
    void Promise.all([import("@hov/astro"), placeOf(city.id)]).then(([{ ascendant }, pl]) => {
      if (off || !pl) return; const out: Span[] = [];
      for (let m = 0; m < 1440; m += 4) { const s = Math.floor(ascendant(instantOf(date, hm(m), city.timeZone), pl.latitude, pl.longitude) / 30) % 12, l = out[out.length - 1]; if (l && l.sign === s) l.to = m + 4; else out.push({ sign: s, from: m, to: m + 4 }); }
      setSpans(out);
    });
    return () => { off = true; };
  }, [date, city]);
  const done = Object.keys(Q).filter((k) => ans[k]).length, best = useMemo(() => {
    const pts = Array<number>(12).fill(0); let max = 0;
    for (const [k, v] of Object.entries(ans)) { const hit = Q[k]?.[v]; if (!hit) continue; const w = 12 / hit.length / 3; max += w; for (const s of hit) pts[s]! += w; }
    const win = PART[part];
    return SIGNS.map((s, i) => ({ s, i, p: max ? pts[i]! / max : 0, h: spans.filter((x) => x.sign === i).map((x) => (win ? { ...x, from: Math.max(x.from, win[0] * 60), to: Math.min(x.to, win[1] * 60) } : x)).filter((x) => x.to - x.from >= 4) })).filter((x) => x.h.length).sort((x, y) => y.p - x.p).slice(0, 3);
  }, [ans, part, spans]);
  const chip = (on: boolean) => cn("min-h-12 rounded-2xl border px-5 py-3 text-left text-[17px] leading-snug transition-colors", on ? "border-gold bg-gold/18" : cn(line, "hover:border-gold/60"));
  return (
    <div className="space-y-16 md:space-y-24">
      <div className="relative overflow-hidden rounded-[26px] text-[#F3E9DD]" style={{ background: "radial-gradient(120% 90% at 85% 0%, #2f2a4d 0%, #160d14 60%)" }}>
        {src && <div aria-hidden className="hov-open-pic relative aspect-[5/4] w-full sm:aspect-[2/1] lg:absolute lg:top-0 lg:right-0 lg:aspect-auto lg:h-full lg:w-[42%]"><Image src={src} alt="" fill priority sizes="(min-width: 1024px) 42vw, 100vw" className="object-cover" /></div>}
        <div className="relative -mt-10 p-6 pt-0 sm:-mt-16 sm:p-10 sm:pt-0 lg:mt-0 lg:max-w-[60%] lg:p-14"><h1 className="font-display text-[clamp(2.7rem,8vw,4.8rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
          <div className="mt-8 grid max-w-xl gap-5"><label className="text-[15px] text-white/75">{t("date")}<input type="date" min="1920-01-01" max={new Date().toISOString().slice(0, 10)} value={b.f.date} onChange={(e) => b.set({ date: e.target.value })} className={INPUT} /></label><CityField label={<span className="text-[15px] tracking-normal text-white/75 normal-case">{t("city")}</span>} hint="" placeholder={t("cityP")} emptyText={t("cityNone")} value={b.f.city} onChange={(c) => b.set({ city: c })} /></div></div>
      </div>
      <section><h2 className={H2}>{t("askT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("askX")}</p>
        <div className="mt-6">{Object.entries(Q).map(([k, o], i) => <fieldset key={k} className={cn("grid gap-x-12 gap-y-4 border-t py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><legend className="contents"><span className="font-display text-[1.55rem] leading-tight">{i + 1}. {t(`q.${k}.q` as "q.room.q")}</span></legend><div className="grid gap-2.5 sm:grid-cols-2">{Object.keys(o).map((v) => <button key={v} type="button" aria-pressed={ans[k] === v} onClick={() => setAns((x) => { const n = { ...x }; if (n[k] === v) delete n[k]; else n[k] = v; return n; })} className={chip(ans[k] === v)}>{t(`q.${k}.${v}` as "q.room.a")}</button>)}</div></fieldset>)}
          <fieldset className={cn("grid gap-x-12 gap-y-4 border-y py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><legend className="contents"><span className="font-display text-[1.55rem] leading-tight">{t("partQ")}</span></legend><div className="grid gap-2.5 sm:grid-cols-2">{["", ...Object.keys(PART)].map((v) => <button key={v || "no"} type="button" aria-pressed={part === v} onClick={() => setPart(v)} className={chip(part === v)}>{t(`part.${v || "no"}` as "part.no")}</button>)}</div></fieldset></div></section>
      <section aria-live="polite"><h2 className={H2}>{t("resT")}</h2>
        {!ready ? <p className="mt-4 text-[17.5px] opacity-80">{t("needDate")}</p> : done < 4 ? <p className="mt-4 text-[17.5px] opacity-80">{t("needMore", { n: 4 - done })}</p> : !best.length ? <p className="mt-4 text-[17.5px] opacity-80">{t("needDate")}</p> : <>
          <ol className="mt-8">{best.map((x, i) => <li key={x.s} className={cn("grid items-start gap-x-10 gap-y-4 border-t py-8 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,17rem)]", line)}><SignGlyph sign={x.s} variant="line" className={cn("text-gold", i ? "h-10 w-10" : "h-16 w-16")} /><div><h3 className={cn("font-display leading-tight", i ? "text-[1.6rem]" : "text-[2.2rem]")}>{t("asc", { sign: signs[x.s] })}</h3><p className="mt-2 max-w-xl text-[17px] leading-relaxed">{t(`a.${x.s}`)}</p></div>
            <div><p className="text-[15.5px] opacity-75">{t("hours")}</p>{x.h.map((h) => { const mid = hm((h.from + h.to) / 2); return <div key={h.from} className="mt-1"><p className="font-display text-[1.5rem] tabular-nums">{hm(h.from)} – {hm(h.to)}</p><button type="button" onClick={() => { b.set({ time: mid }); setUsed(mid); }} aria-pressed={used === mid} className="min-h-11 text-[16px] text-gold underline underline-offset-[5px]">{t(used === mid ? "usedB" : "use", { h: mid })}</button></div>; })}</div></li>)}</ol>
          {used && b.f.time === used && <div className={cn("mt-2 max-w-2xl rounded-2xl border p-6", line)}><p className="text-[17px] leading-relaxed">{t("keepX", { h: used })}</p><button type="button" onClick={() => { b.go(); setUsed(`${used} `); }} className={cn(GOLD_BTN, "mt-5")}>{t("keep")}</button></div>}
          {used.endsWith(" ") && <p role="status" className="mt-4 text-[17px] text-gold">{t("kept")}</p>}</>}
      </section>
      <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("howT")}</h2><div className="space-y-4 text-[17.5px] leading-relaxed"><p>{t("how1")}</p><p>{t("how2")}</p></div></section>
    </div>
  );
}
