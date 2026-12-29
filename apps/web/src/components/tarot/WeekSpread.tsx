"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { MiniCard, Opening, useCardName } from "@/components/mine/kit";
import { WeekRoom } from "@/components/salon/WeekRoom";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { WeekSpreadData } from "@/lib/week-spread";

const PLACE = ["comes", "asks", "wear"] as const;

/** H11: the spread of the week. The cards turn one at a time; below, what people in the Salon make of them. */
export function WeekSpread({ list, talk, app }: { list: WeekSpreadData[]; /** The Salon is open. */ talk: boolean; app?: boolean }) {
  const t = useTranslations("WeekSpread"), { arcanum, lang, load } = useCardName(), [i, setI] = useState(0), [up, setUp] = useState(0), w = list[i]!;
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setUp(i ? 3 : 0); }, [i]);
  const card = (n: number) => (app ? "/hovapp/library" : n <= 22 ? `/tarot/${n}` : `/tarot/library#minor`);
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="tile.weekspread" wide title={t("title")} lead={t("lead")} glow="#3a1230">
        <p className="mt-8 text-[17px] text-[#E8CB8F]">{w.dates}</p>
        <ol className="mt-5 grid grid-cols-3 gap-3 sm:gap-7 lg:max-w-3xl">{w.cards.map((c, k) => { const open = up > k; return (
          <li key={`${w.week}${k}`} className="min-w-0 text-center"><p className="mb-3 text-[15.5px] leading-tight text-white/80 sm:text-[17px]">{t(`place.${PLACE[k]!}`)}</p>
            <button type="button" onClick={() => setUp((x) => Math.max(x, k + 1))} aria-label={open ? arcanum(c.n).full[lang] : t("turn")} disabled={open} className="relative block aspect-[2/3] w-full [perspective:900px]"><span className="absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d]" style={{ transform: open ? "rotateY(180deg)" : "none" }}><span className="absolute inset-0 grid place-items-center rounded-[10px] bg-[radial-gradient(circle_at_50%_40%,#5a1c40,#22101d)] ring-1 ring-[#C9A46A]/60 [backface-visibility:hidden]"><span aria-hidden className="font-display text-[clamp(2rem,7vw,3.6rem)] text-[#C9A46A]">♀</span></span><span className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><MiniCard c={{ n: c.n }} sizes="260px" className="rounded-[10px]" /></span></span></button>
            <p className={cn("mt-3 font-display text-[1.02rem] leading-tight transition-opacity duration-500 sm:text-[1.4rem]", !open && "opacity-0")}>{arcanum(c.n).full[lang]}</p></li>); })}</ol>
        {up < 3 && <button type="button" onClick={() => setUp(3)} className="mt-6 min-h-12 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("turnAll")}</button>}
      </Opening>
      <section className={cn("grid gap-x-14 gap-y-10 transition-opacity duration-700 md:grid-cols-3", up < 3 && "opacity-40")} aria-hidden={up < 3}>{w.cards.map((c, k) => <div key={k} className="border-t border-current/15 pt-7"><p className="text-[16px] text-gold">{t(`place.${PLACE[k]!}`)}</p><h2 className="mt-1 font-display text-[1.75rem] leading-tight">{arcanum(c.n).full[lang]}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{k === 0 ? c.say : k === 1 ? c.tip : `${t("fabric")} ${w.wear}.`}</p>{up >= 3 && <Link href={card(c.n)} className="mt-3 inline-flex min-h-12 items-center text-[16.5px] underline decoration-gold/60 underline-offset-[6px]">{t("page")}</Link>}</div>)}</section>
      {talk && <WeekRoom key={w.week} app={app} kicker={t("title")} here={app ? "/hovapp/week-spread" : "/tarot/week"} weeks={[{ week: `${w.week}-spread`, dates: w.dates, q: t("talkT") }]} />}
      {list.length > 1 && <section className="border-t border-current/15 pt-9"><h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)]">{t("pastT")}</h2><ul className="mt-5 grid gap-x-10 sm:grid-cols-2">{list.map((x, k) => k !== i && <li key={x.week} className="border-t border-current/15"><button type="button" onClick={() => { setI(k); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="group grid min-h-20 w-full grid-cols-[132px_minmax(0,1fr)] items-center gap-5 py-4 text-left"><span aria-hidden className="grid grid-cols-3 gap-1.5">{x.cards.map((c) => <MiniCard key={c.n} c={{ n: c.n }} alt={false} sizes="44px" className="rounded-[4px]" />)}</span><span className="text-[17px] group-hover:text-gold">{k === 0 ? t("thisWeek") : x.dates}</span></button></li>)}</ul></section>}
      <p className="max-w-2xl text-[16px] leading-relaxed opacity-75">{t("how")}</p>
    </div>
  );
}
