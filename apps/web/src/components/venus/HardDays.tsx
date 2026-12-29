"use client";
// H33 (switch «hardDays»): ten difficult occasions, read with the element and the sign of her Venus.
import { ELEMENT_OF } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Lang } from "@/lib/tarot";
import { HAND, HARD } from "@/lib/venus-occasions";
import { kindOf } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, useNames, usePick } from "./rooms";

const KEYS = Object.keys(HARD);
export function HardDays(d: RoomData & { lang: Lang }) {
  const t = useTranslations("HardDays"), [s, pick, mine, ready] = usePick(), n = useNames(), line = lineOf(d.app), [k, setK] = useState(KEYS[0]!), top = useRef<HTMLDivElement>(null), h = HARD[k]!, l = d.lang;
  useEffect(() => { const q = new URLSearchParams(location.search).get("day"); if (q && HARD[q]) setK(q); }, []);
  const list = h.pieces.split(" ").map((x) => { const [type, fabric, hex] = x.split(":") as [string, string, string]; return { id: type, kind: kindOf(type), type, fabric, ink: { hex: `#${hex}`, name: "" } }; });
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} />
      <section><h2 className={H2}>{t("which")}</h2><ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">{KEYS.map((x) => <li key={x}><button type="button" aria-pressed={k === x} onClick={() => { setK(x); requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }} className={cn("flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border px-5 py-3 text-left font-display text-[1.25rem] leading-tight transition-colors", k === x ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"))}>{HARD[x]!.name[l]}<Icon name="arrow" className="h-4 w-4 shrink-0 text-gold" /></button></li>)}</ul></section>
      <div ref={top} aria-live="polite" className="scroll-mt-28 space-y-12 md:space-y-16">
        <section key={k} className="hov-rise grid items-center gap-9 md:grid-cols-2 md:gap-14"><div className="rounded-[24px] bg-[#F4ECDF] px-4 pt-9 pb-7 text-[#2A1A20] sm:px-8"><span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" /><ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-4">{list.map((p) => <li key={p.id} className="min-w-0 text-center"><span aria-hidden className="mx-auto block h-5 w-px bg-[#a87d3c]" /><Garment p={p} className="mx-auto aspect-square w-full max-w-32" /><span className="mt-2.5 block text-[14.5px] leading-tight sm:text-[15.5px]">{n.name(p)}</span></li>)}</ul></div>
          <div><h2 className="font-display text-[clamp(2.2rem,5.6vw,3.6rem)] leading-[1] text-balance">{h.name[l]}</h2><p className="mt-5 max-w-xl text-[18.5px] leading-relaxed">{h.base[l]}</p></div></section>
        <section className="rounded-[26px] bg-[#2a1026] p-7 text-[#F3E9DD] sm:p-12"><h3 className="text-[17px] text-[#E8CB8F]">{t("yours", { sign: d.signsIn[s] })}</h3><p className="mt-3 max-w-3xl font-display text-[clamp(1.7rem,4.6vw,2.9rem)] leading-[1.12] text-balance">{h.by[ELEMENT_OF[s]][l]}</p><p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-white/85">{HAND[s][h.soft ? "soft" : "up"][l]}</p></section>
        <section className={cn("grid gap-3 border-y py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h3 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("not")}</h3><p className="max-w-2xl text-[18px] leading-relaxed">{h.not[l]}</p></section>
      </div>
      <div className="flex flex-wrap gap-x-8">{d.shop && <Link href={`/shop?venus=${s}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("shop")}<Icon name="arrow" className="h-4 w-4" /></Link>}<Link href={d.app ? "/hovapp/closet" : "/account/closet"} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("closet")}<Icon name="arrow" className="h-4 w-4" /></Link></div>
    </div>
  );
}
