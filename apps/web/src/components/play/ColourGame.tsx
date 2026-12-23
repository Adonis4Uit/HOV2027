"use client";
// New idea I7 (23/12): an outfit in the colours of a sign with one piece missing. Four tints to choose from; the right one is the third of that palette.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";

type Round = { sign: Sign; miss: 0 | 1 | 2; opts: string[] };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const far = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot((x[0]! - y[0]!) * 0.9, (x[1]! - y[1]!) * 1.2, x[2]! - y[2]!); };
const mix = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
function deal(not?: Sign): Round {
  const sign = mix(SIGNS.filter((s) => s !== not) as Sign[])[0]!, miss = Math.floor(Math.random() * 3) as 0 | 1 | 2, right = PALETTES[sign][miss], opts = [right];
  // The others come from the other signs and never look like the right one or like each other.
  for (const c of mix((SIGNS as readonly Sign[]).filter((s) => s !== sign).flatMap((s) => [...PALETTES[s]]))) { if (opts.length > 3) break; if (/^#[0-9a-f]{6}$/i.test(c) && opts.every((o) => far(o, c) > 95) && PALETTES[sign].every((o) => far(o, c) > 70)) opts.push(c); }
  return { sign, miss, opts: mix(opts) };
}
const GAMES = 8;

export function ColourGame() {
  const t = useTranslations("ColourGame"), ts = useTranslations("Signs");
  const [r, setR] = useState<Round | null>(null), [i, setI] = useState(1), [pick, setPick] = useState<string | null>(null), [good, setGood] = useState(0);
  useEffect(() => setR(deal()), []);
  if (!r) return <div className="h-[460px]" />;
  const p = PALETTES[r.sign], c = p.map((x, k) => (k === r.miss ? pick ?? null : x)), end = i > GAMES, ok = pick === p[r.miss];
  const fill = (k: number) => (c[k] ? { fill: c[k]!, style: { transition: "fill .4s" } } : { fill: "transparent", stroke: "currentColor", strokeWidth: 2, strokeDasharray: "6 6", opacity: 0.6 });
  const go = () => { setPick(null); setI((x) => x + 1); if (i < GAMES) setR(deal(r.sign)); };
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <svg viewBox="0 0 300 380" role="img" aria-label={t("outfit")} className="mx-auto w-full max-w-[320px] rounded-[22px] bg-ink/[0.045]">
        {/* Hanger, blouse, skirt, bag: three colours of the same palette */}
        <path d="M150 52v-9c0-6 9-6 9-13s-9-9-13-4" fill="none" stroke="#C49A55" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M150 52L92 80H208Z" fill="none" stroke="#C49A55" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M118 74C128 92 172 92 182 74L214 88 236 150 208 162 200 134 203 206H97L100 134 92 162 64 150 86 88Z" {...fill(1)} />
        <path d="M99 208H201L232 344C190 356 110 356 68 344Z" {...fill(0)} />
        {c[1] && <path d="M150 90V204" stroke="#000" strokeOpacity=".16" strokeWidth="2" />}{c[0] && [[128, 104], [150, 150], [172, 196]].map(([a, b]) => <path key={a} d={`M${a} 212L${b} 349`} stroke="#000" strokeOpacity=".16" strokeWidth="2" />)}
        <path d="M232 226c0-30 34-30 34 0" fill="none" stroke="#C49A55" strokeWidth="3.5" /><path d="M222 226H276L284 280H214Z" {...fill(2)} />
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        {end ? <div className="mt-5 animate-[hov-fade-in_.5s_both]"><p className="font-display text-2xl">{t("score", { n: good, of: GAMES })}</p><p className="mt-1 text-[16px] text-muted">{t(good > 6 ? "best" : good > 3 ? "well" : "try")}</p><button type="button" onClick={() => { setI(1); setGood(0); setPick(null); setR(deal()); }} className="mt-5 min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg">{t("again")}</button></div> : <>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead", { sign: ts(r.sign) })}</p>
          <div role="group" aria-label={t("choose")} className="mt-6 grid max-w-sm grid-cols-4 gap-3">
            {r.opts.map((o, k) => <button key={o} type="button" disabled={pick !== null} aria-label={t("tint", { n: k + 1 })} onClick={() => { setPick(o); if (o === p[r.miss]) setGood((g) => g + 1); }} className={cn("grid aspect-square place-items-center rounded-2xl border border-ink/15 text-2xl transition", pick !== null && o === p[r.miss] && "ring-4 ring-emerald-600 ring-offset-2 ring-offset-bg", pick === o && !ok && "ring-4 ring-red-600 ring-offset-2 ring-offset-bg", pick === null && "hover:-translate-y-1")} style={{ background: o }} />)}
          </div>
          <div aria-live="polite" className="mt-5 min-h-[5.5rem]">{pick !== null ? <div className="animate-[hov-fade-in_.3s_both]"><p className="text-[16px]"><b className="font-medium">{t(ok ? "right" : "wrong")}</b> {t("palette", { sign: ts(r.sign) })}</p><div className="mt-3 flex items-center gap-4"><span className="flex">{p.map((x) => <span key={x} className="-ml-2 h-9 w-9 rounded-full border-2 border-bg first:ml-0" style={{ background: x }} />)}</span><button type="button" onClick={go} className="min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg">{t(i < GAMES ? "next" : "finish")}</button></div></div> : <p className="text-[15px] text-muted">{i} / {GAMES}</p>}</div>
        </>}
      </div>
    </div>
  );
}
