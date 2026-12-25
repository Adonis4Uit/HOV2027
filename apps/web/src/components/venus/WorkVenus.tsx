"use client";
// C10 (switch «venusWork»): Venus at work: the interview, the meeting, the first day, what to leave at home, a sentence to say.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { cn } from "@/lib/cn";
import { type RoomData, RoomTop, usePick } from "./rooms";
import { swatchStyle } from "@/lib/venus-traits";
import { volumeColours } from "@/lib/venus-looks";

const DAYS = ["interview", "meeting", "first"] as const;
export function WorkVenus(d: RoomData) {
  const t = useTranslations("WorkVenus"), [s, pick, mine, ready] = usePick(), [k, setK] = useState<(typeof DAYS)[number]>("interview"), line = lineOf(d.app), calm = volumeColours(d.traits[s].colours.slice(0, 6), 1);
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} pic="portrait" />
      <section>
        <h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2>
        <div role="tablist" aria-label={t("title")} className={cn("mt-7 grid grid-cols-3 border-b", line)}>{DAYS.map((x) => <button key={x} type="button" role="tab" id={`w-${x}`} aria-selected={k === x} aria-controls="w-panel" onClick={() => setK(x)} className={cn("-mb-px min-h-14 border-b-2 px-1 text-[16px] leading-tight transition-colors sm:text-[18px]", k === x ? "border-[#C9A46A] text-gold" : "border-transparent opacity-75 hover:opacity-100")}>{t(`d.${x}.n`)}</button>)}</div>
        <div id="w-panel" role="tabpanel" aria-labelledby={`w-${k}`} className="mt-8 grid gap-8 md:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] md:gap-14">
          <p className="font-display text-[clamp(1.8rem,5vw,2.9rem)] leading-[1.16]">{t(`s.${s}.${k}`)}</p>
          <ul className="space-y-3 text-[17px] leading-relaxed">{(["a", "b", "c"] as const).map((x) => <li key={x} className={cn("border-t pt-3", line)}>{t(`d.${k}.${x}`)}</li>)}</ul>
        </div>
      </section>
      <section className={cn("grid gap-10 border-y py-10 md:grid-cols-2 md:gap-14", line)}>
        <div><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("sayT")}</h2><blockquote className="mt-4 font-display text-[clamp(1.5rem,4vw,2rem)] leading-snug text-gold italic">{t("quote", { text: t(`s.${s}.line`) })}</blockquote><p className="mt-3 text-[16px] opacity-75">{t("sayX")}</p></div>
        <div><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("avoidT")}</h2><p className="mt-4 text-[18px] leading-relaxed">{t(`s.${s}.avoid`)}</p></div>
      </section>
      <section className="grid gap-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14"><h2 className={H2}>{t("coloursT")}</h2><div><p className="max-w-2xl text-[17.5px] leading-relaxed">{t("coloursX")}</p><ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{calm.map((c) => <li key={c.hex}><span aria-hidden className={cn("block h-24 rounded-2xl border", line)} style={swatchStyle(c)} /><span className="mt-2 block text-[15.5px] first-letter:uppercase">{c.name}</span></li>)}</ul></div></section>
      <section className="grid gap-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14"><h2 className={H2}>{t("beforeT")}</h2><ol className="max-w-2xl">{(["1", "2", "3", "4"] as const).map((x) => <li key={x} className={cn("grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-4 border-t py-5 text-[17.5px] leading-relaxed", line)}><span className="font-display text-2xl leading-none text-gold">{x}</span>{t(`before.${x}`)}</li>)}</ol></section>
    </div>
  );
}
