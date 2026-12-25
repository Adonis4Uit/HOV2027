"use client";
// C9 (switch «venusUniform»): three formulas for each Venus, to repeat on the mornings with no time.
import { useTranslations } from "next-intl";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FORMULAS, uniformOf } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, useNames, usePick } from "./rooms";

export function Uniform(d: RoomData) {
  const t = useTranslations("Uniform"), [s, pick, mine, ready] = usePick(), n = useNames(), line = lineOf(d.app), sets = uniformOf(s, d.traits[s].colours.slice(0, 6));
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} />
      <div aria-live="polite" className="space-y-14 md:space-y-20">
        <h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2>
        {FORMULAS.map((f, i) => (
          <section key={f} className="grid items-center gap-7 md:grid-cols-2 md:gap-14">
            {/* The three pieces hang on one gold rail. */}
            <div className={cn("rounded-[24px] bg-[#F4ECDF] px-4 pb-7 pt-9 text-[#2A1A20] sm:px-8", i % 2 > 0 && "md:order-2")}>
              <span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" />
              <ul className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-4">{sets[f].map((p) => <li key={p.id} className="min-w-0 text-center"><span aria-hidden className="mx-auto block h-5 w-px bg-[#a87d3c]" /><Garment p={p} className="mx-auto aspect-square w-full max-w-32" /><span className="mt-2.5 block text-[15px] leading-tight">{n.name(p)}</span></li>)}</ul>
            </div>
            <div className="min-w-0"><h3 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.02]">{t(`f.${f}`)}</h3><p className="mt-4 max-w-xl text-[18px] leading-relaxed">{t(`s.${s}.${f}`)}</p></div>
          </section>
        ))}
        <section className={cn("grid gap-4 border-y py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h3 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("twistT")}</h3><p className="max-w-2xl text-[18px] leading-relaxed">{t(`s.${s}.twist`)}</p></section>
      </div>
      <section className="grid gap-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14"><h2 className={H2}>{t("howT")}</h2><div><ol className="max-w-2xl">{(["1", "2", "3"] as const).map((k) => <li key={k} className={cn("grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-4 border-t py-5 text-[17.5px] leading-relaxed", line)}><span className="font-display text-2xl leading-none text-gold">{k}</span>{t(`how.${k}`)}</li>)}</ol>
        <div className="mt-4 flex flex-wrap gap-x-8">{d.shop && <Link href={`/shop?venus=${s}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("shop", { sign: d.signsIn[s] })}<Icon name="arrow" className="h-4 w-4" /></Link>}<Link href={d.app ? "/hovapp/closet" : "/account/closet"} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("closet")}<Icon name="arrow" className="h-4 w-4" /></Link></div></div></section>
    </div>
  );
}
