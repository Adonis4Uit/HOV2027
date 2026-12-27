"use client";
import { useFeature } from "@/components/ui/SiteUi";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { MoonShape } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, MoonDisc } from "./kit";

const EIGHT: MoonShape[] = ["new", "waxC", "first", "waxG", "full", "wanG", "last", "wanC"];
/** G30: the phase of the Moon of the birth and the way of beginning and finishing things that goes with it. */
export function BirthPhase({ mine, app }: { mine: MoonShape | null; app?: boolean }) {
  const t = useTranslations("BirthPhase"), tm = useTranslations("MoonIn"), [pick, setPick] = useState<MoonShape | null>(null), k = pick ?? mine ?? "full", on = useFeature("birthPhase");
  if (!on) return null;
  return (
    <section id="phase" className="scroll-mt-28"><h2 className={H2}>{t(mine ? "titleMine" : "title")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("lead")}</p>
      <ul className="-mx-1 mt-7 grid grid-cols-4 gap-y-5 sm:grid-cols-8">{EIGHT.map((x, i) => <li key={x} className="flex justify-center"><button type="button" aria-pressed={x === k} aria-label={tm(`phases.${x}`)} title={tm(`phases.${x}`)} onClick={() => setPick(x)} className={cn("rounded-full p-1.5 transition-shadow", x === k ? "shadow-[0_0_0_2px_#C9A46A]" : "opacity-75 hover:opacity-100")}><MoonDisc angle={i * 45} label="" className="h-14 w-14 shadow-none sm:h-16 sm:w-16" /></button></li>)}</ul>
      <div className={cn("mt-8 grid gap-x-14 gap-y-6 border-t pt-8 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]", lineOf(app))} aria-live="polite"><div><h3 className="font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-tight">{t(`${k}.t`)}</h3><p className="mt-2 text-[16px] text-gold first-letter:uppercase">{tm(`phases.${k}`)}{k === mine && `, ${t("yours")}`}</p></div>
        <dl className="space-y-5 text-[17.5px] leading-relaxed">{(["begin", "end", "help"] as const).map((r) => <div key={r}><dt className="text-[16px] text-gold">{t(r)}</dt><dd>{t(`${k}.${r}`)}</dd></div>)}</dl></div>
    </section>
  );
}
