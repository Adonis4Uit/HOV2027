"use client";
// Idea 7 of N48 (switch «stainAid»): the stain and the fabric in, the right steps out. The cloth is the photo of that fabric; the stain on it pales with every step she ticks.
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { lineOf } from "@/components/mine/kit";
import { SiteLink } from "@/components/hovapp/SiteLink";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { CARE_CLOTH, FABRICS, type Fabric } from "@/lib/fabrics";
import { LOOK, neverFor, outlookFor, type Stain, STAINS, type StepId, stepsFor } from "@/lib/stains";

const DROPS: [number, number, number][] = [[400, 270, 78], [512, 214, 40], [322, 196, 30], [476, 356, 46], [298, 344, 24], [566, 300, 20], [404, 150, 16], [610, 236, 11], [248, 268, 12]];
/** The stain, drawn: every kind spreads its own way. */
function Mark({ stain, left }: { stain: Stain; left: number }) {
  const id = useId().replace(/[^\w]/g, ""), k = LOOK[stain], f = `url(#s${id})`;
  return (
    <svg viewBox="0 0 832 560" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 h-full w-full transition-opacity duration-1000 ease-out motion-reduce:transition-none" style={{ opacity: k.a * left, mixBlendMode: k.blend }}>
      <defs>
        <filter id={`s${id}`} x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency={k.shape === "line" ? 0.05 : 0.014} numOctaves="3" seed={STAINS.indexOf(stain) + 3} /><feDisplacementMap in="SourceGraphic" scale={k.shape === "line" ? 7 : k.shape === "drops" ? 34 : 74} xChannelSelector="R" yChannelSelector="G" /><feGaussianBlur stdDeviation={k.shape === "cloud" ? 12 : k.shape === "line" ? 0.7 : 1.3} /></filter>
        <radialGradient id={`g${id}`}><stop offset="0" stopColor={k.c} stopOpacity={k.shape === "ring" ? 0.32 : 0.92} /><stop offset="0.8" stopColor={k.c} stopOpacity={k.shape === "ring" ? 0.42 : 0.95} /><stop offset="0.93" stopColor={k.edge} stopOpacity="1" /><stop offset="1" stopColor={k.edge} stopOpacity="0.7" /></radialGradient>
        <radialGradient id={`c${id}`}><stop offset="0" stopColor={k.c} stopOpacity=".9" /><stop offset="1" stopColor={k.c} stopOpacity="0" /></radialGradient>
      </defs>
      <g filter={f}>
        {(k.shape === "pool" || k.shape === "ring") && <><ellipse cx="416" cy="282" rx="172" ry="138" fill={`url(#g${id})`} /><circle cx="628" cy="196" r="17" fill={k.c} /><circle cx="214" cy="392" r="11" fill={k.c} />{k.shape === "pool" && <circle cx="602" cy="398" r="24" fill={k.c} />}</>}
        {k.shape === "drops" && DROPS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={`url(#g${id})`} />)}
        {k.shape === "smear" && <g fill="none" strokeLinecap="round" stroke={k.c}><path d="M236 330C330 262 450 300 604 196" strokeWidth="58" opacity=".92" /><path d="M270 372C380 320 470 340 590 268" strokeWidth="26" opacity=".62" /><path d="M300 262C380 226 450 236 540 178" strokeWidth="16" opacity=".5" stroke={k.edge} /></g>}
        {k.shape === "line" && <g fill="none" strokeLinecap="round" stroke={k.c}><path d="M200 318c60-90 96 60 142-24s70-60 88 18 74 26 98-52 60 6 106-30" strokeWidth="7" /><path d="M356 388c60-18 120 4 214-34" strokeWidth="5" /><circle cx="642" cy="226" r="19" fill={k.c} stroke="none" /></g>}
        {k.shape === "cloud" && [[330, 240, 120], [470, 310, 140], [560, 200, 80], [260, 370, 70]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={`url(#c${id})`} />)}
      </g>
    </svg>
  );
}

export function StainAid({ app }: { app?: boolean }) {
  const repairs = useFeature("repairPlaces");
  const t = useTranslations("Stains"), tf = useTranslations("Extras.care"), line = lineOf(app);
  const [stain, setStain] = useState<Stain>("wine"), [fabric, setFabric] = useState<Fabric>("denim"), [dry, setDry] = useState(false), [done, setDone] = useState<StepId[]>([]);
  useEffect(() => { const q = new URLSearchParams(location.search), s = STAINS.find((x) => x === q.get("stain")), f = FABRICS.find((x) => x === q.get("fabric")); if (s) setStain(s); if (f) setFabric(f); if (q.get("dry")) setDry(true); }, []);
  const change = (n: { stain?: Stain; fabric?: Fabric; dry?: boolean }) => {
    const s = n.stain ?? stain, f = n.fabric ?? fabric, d = n.dry ?? dry; setStain(s); setFabric(f); setDry(d); setDone([]);
    const u = new URL(location.href); u.searchParams.set("stain", s); u.searchParams.set("fabric", f); if (d) u.searchParams.set("dry", "1"); else u.searchParams.delete("dry"); history.replaceState(history.state, "", u);
  };
  // On a phone the two rows scroll: the one chosen is always in view.
  const toPicked = (el: HTMLDivElement | null) => { const b = el?.querySelector<HTMLElement>("[aria-pressed=true]"); if (el && b && el.scrollWidth > el.clientWidth && (b.offsetLeft < el.scrollLeft || b.offsetLeft + b.offsetWidth > el.scrollLeft + el.clientWidth)) el.scrollLeft = b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2; };
  const steps = useMemo(() => stepsFor(stain, fabric, dry), [stain, fabric, dry]), never = neverFor(stain, fabric), out = outlookFor(stain, fabric, dry), n = steps.filter((x) => done.includes(x)).length;
  const left = 1 - (n / steps.length) * (out === "pro" ? 0.55 : 0.97), chip = (on: boolean) => cn("min-h-12 w-max border-b-2 text-left font-display text-[clamp(1.35rem,4vw,1.75rem)] leading-tight transition-colors", on ? "border-[#C9A46A]" : "border-transparent opacity-60 hover:opacity-100");
  return (
    <div>
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <fieldset><legend className="text-[17px] opacity-80">{t("which")}</legend><div ref={toPicked} className="hov-noscrollbar -mx-5 mt-2 grid auto-cols-max grid-flow-col grid-rows-2 justify-start gap-x-6 gap-y-1 overflow-x-auto px-5 whitespace-nowrap sm:-mx-8 sm:px-8 md:mx-0 md:flex md:flex-wrap md:overflow-visible md:px-0">{STAINS.map((x) => <button key={x} type="button" aria-pressed={stain === x} onClick={() => change({ stain: x })} className={chip(stain === x)}>{t(`stain.${x}`)}</button>)}</div></fieldset>
        <fieldset><legend className="text-[17px] opacity-80">{t("on")}</legend><div ref={toPicked} className="hov-noscrollbar -mx-5 mt-2 grid auto-cols-max grid-flow-col grid-rows-2 justify-start gap-x-6 gap-y-1 overflow-x-auto px-5 whitespace-nowrap sm:-mx-8 sm:px-8 md:mx-0 md:flex md:flex-wrap md:overflow-visible md:px-0">{FABRICS.map((x) => <button key={x} type="button" aria-pressed={fabric === x} onClick={() => change({ fabric: x })} className={chip(fabric === x)}>{tf(`f.${x}.name`)}</button>)}</div></fieldset>
      </div>
      <div className="mt-10 grid items-start gap-x-12 gap-y-9 lg:mt-14 lg:grid-cols-2">
        <div className="lg:sticky lg:top-28">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[24px] bg-[#14100D] shadow-[0_30px_70px_-40px_rgba(0,0,0,.7)] sm:aspect-[3/2]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CARE_CLOTH[fabric].flat} alt={t("alt", { stain: t(`stain.${stain}`), fabric: tf(`f.${fabric}.name`) })} className="absolute inset-0 h-full w-full object-cover" />
            <span key={`${stain}${fabric}${dry}`} className="hov-stain absolute inset-0 block"><Mark stain={stain} left={left} /></span>
          </div>
          <div role="group" aria-label={t("when")} className="mt-5 grid grid-cols-2 gap-2.5">{[false, true].map((d) => <button key={String(d)} type="button" aria-pressed={dry === d} onClick={() => change({ dry: d })} className={cn("min-h-13 rounded-full border px-4 py-2 text-[16px] leading-tight", dry === d ? "border-[#C9A46A] bg-[#C9A46A]/20" : line)}>{t(d ? "dry" : "fresh")}</button>)}</div>
        </div>
        <div>
          <h2 className="font-display text-[clamp(2rem,5.4vw,3rem)] leading-[1.02] text-balance">{t("heading", { stain: t(`stain.${stain}`), fabric: tf(`f.${fabric}.name`).toLowerCase() })}</h2>
          <p className="mt-3 max-w-xl text-[17px] leading-relaxed opacity-85" role="status">{t(`out.${out}`)}</p>
          <ol className={cn("mt-7 border-b", line)}>
            {steps.map((x, i) => { const on = done.includes(x); return (
              <li key={x} className={cn("border-t", line)}>
                <button type="button" aria-pressed={on} onClick={() => setDone(on ? done.filter((d) => d !== x) : [...done, x])} className="group grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-x-5 py-5 text-left">
                  <span aria-hidden className={cn("mt-0.5 grid h-10 w-10 place-items-center rounded-full border-2 border-[#C9A46A] font-display text-[19px] transition-colors", on && "bg-[#C9A46A] text-[#1A0A14]")}>{on ? <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg> : i + 1}</span>
                  <span className={cn("pt-1.5 text-[17px] leading-relaxed transition-opacity", on && "opacity-55")}>{t(`steps.${x}`)}</span>
                </button>
              </li>
            ); })}
          </ol>
          <h3 className="mt-11 font-display text-[clamp(1.6rem,4.4vw,2.1rem)] leading-tight">{t("neverTitle")}</h3>
          <ul className="mt-4 space-y-3">{never.map((x) => <li key={x} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-[17px] leading-relaxed"><svg aria-hidden viewBox="0 0 24 24" className="mt-1.5 h-5 w-5 text-[#B4495B]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg><span>{t(`never.${x}`)}</span></li>)}</ul>
          <p className={cn("mt-10 border-t pt-6 text-[16px] leading-relaxed opacity-80", line)}>{t("test")}</p>
          <p className="mt-4 flex flex-wrap gap-x-7 gap-y-1">{([["/journal/vintage", "near"], [app ? "" : `/care#${fabric}`, "guide"]] as const).filter(([h, k]) => h && (k !== "near" || repairs)).map(([h, k]) => (h === "/journal/vintage" && app ? <SiteLink key={k} href="/hovapp/vintage" className="inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t(k)}</SiteLink> : <SiteLink key={k} href={h} className="inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t(k)}</SiteLink>))}</p>
        </div>
      </div>
    </div>
  );
}
