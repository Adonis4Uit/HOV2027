"use client";
/* eslint-disable @next/next/no-img-element */
// G35 (switch «venusTouch»): six fabrics to recognise with the hands, and which Venuses love them.
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { CARE_CLOTH } from "@/lib/fabrics";
import { type RoomData, RoomTop, usePick } from "./rooms";

/** Who loves each cloth, from the strongest. */
export const LOVES = { silk: ["libra", "pisces", "cancer", "taurus", "leo"], wool: ["capricorn", "virgo", "taurus", "sagittarius"], linen: ["virgo", "gemini", "sagittarius"], velvet: ["scorpio", "leo", "taurus"], cashmere: ["taurus", "cancer", "capricorn"], cotton: ["gemini", "virgo", "aries", "aquarius"] } as const satisfies Record<string, readonly Sign[]>;
type Cloth = keyof typeof LOVES;
const ORDER = Object.keys(LOVES) as Cloth[], LOOK = ["feel", "test", "fake", "body", "age"] as const;
export function FabricTouch(d: RoomData) {
  const t = useTranslations("FabricTouch"), [s, pick, mine, ready] = usePick(), line = lineOf(d.app), best = [...ORDER].sort((a, b) => { const r = (k: Cloth) => { const i = (LOVES[k] as readonly Sign[]).indexOf(s); return i < 0 ? 9 : i; }; return r(a) - r(b); })[0]!, [own, setOwn] = useState<Cloth | null>(null), c = own ?? best;
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={(x) => { pick(x); setOwn(null); }} mine={mine} label={t("ring")} pic="look" />
      <section><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t(`s.${s}`)}</p></section>
      <section>
        <div role="tablist" aria-label={t("tabs")} className="grid grid-cols-3 gap-2.5 md:grid-cols-6">{ORDER.map((k) => <button key={k} type="button" role="tab" aria-selected={k === c} onClick={() => setOwn(k)} className={cn("overflow-hidden rounded-[16px] border text-left transition-colors", k === c ? "border-gold" : cn(line, "hover:border-gold/60"))}><img src={CARE_CLOTH[k].flat} alt="" className="aspect-[5/3] w-full object-cover" /><span className={cn("flex min-h-12 items-center px-3.5 text-[16.5px]", k === c && "text-gold")}>{t(`f.${k}.n`)}</span></button>)}</div>
        <div role="tabpanel" className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
          <div className="overflow-hidden rounded-[24px]"><img key={c} src={CARE_CLOTH[c].flat} alt={t(`f.${c}.n`)} className="aspect-[4/5] max-h-[560px] w-full object-cover hov-film-in" /></div>
          <div><h3 className="font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-none">{t(`f.${c}.n`)}</h3>
            <dl className="mt-6">{LOOK.map((k) => <div key={k} className={cn("grid gap-x-8 gap-y-1 border-t py-5 sm:grid-cols-[11rem_minmax(0,1fr)]", line)}><dt className="text-[16.5px] text-gold">{t(`q.${k}`)}</dt><dd className="text-[17.5px] leading-relaxed">{t(`f.${c}.${k}`)}</dd></div>)}</dl>
            <div className={cn("border-t pt-5", line)}><p className="text-[16.5px] text-gold">{t("loves")}</p><ul className="mt-3 flex flex-wrap gap-2.5">{LOVES[c].map((x) => <li key={x}><button type="button" aria-pressed={x === s} onClick={() => { pick(x); setOwn(c); }} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[16px]", x === s ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"))}><SignGlyph sign={x} variant="line" className="h-5 w-5 text-gold" />{d.signs[x]}</button></li>)}</ul></div>
          </div>
        </div>
      </section>
      {/* N103: what to ask for in a good cloth, and which Venuses mind most. */}
      <section><h2 className={H2}>{t("goodT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("goodX")}</p><dl className="mt-7 grid gap-x-14 md:grid-cols-2">{ORDER.map((k) => <div key={k} className={cn("border-t py-5", line)}><dt className="font-display text-[1.6rem] leading-tight">{t(`f.${k}.n`)}</dt><dd className="mt-1.5 text-[17px] leading-relaxed">{t(`good.${k}`)}</dd></div>)}</dl></section>
      <section><h2 className={H2}>{t("whoT")}</h2><dl className="mt-7">{(["a", "b", "c"] as const).map((k) => <div key={k} className={cn("grid gap-x-12 gap-y-2 border-t py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", line)}><dt className="text-[19px] leading-snug text-gold">{t(`who.${k}`)}</dt><dd className="text-[17.5px] leading-relaxed">{t(`who.${k}X`)}</dd></div>)}</dl></section>
      <section><h2 className={H2}>{t("handsT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("handsX")}</p><ol className="mt-7 grid gap-x-14 md:grid-cols-2">{(["1", "2", "3", "4"] as const).map((k) => <li key={k} className={cn("border-t py-6", line)}><h3 className="font-display text-[1.45rem] leading-tight">{t(`h.${k}.t`)}</h3><p className="mt-2 text-[17px] leading-relaxed">{t(`h.${k}.x`)}</p></li>)}</ol>
        <Link href={d.app ? "/hovapp/stains" : "/care"} className="mt-4 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("care")}<Icon name="arrow" className="h-4 w-4" /></Link></section>
    </div>
  );
}
