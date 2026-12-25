"use client";
// C15 (switch «styleBook»): the dictionary of styles: where each one comes from, the Venuses who love it, five pieces to try it.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { STYLE_KEYS, stylePieces, styleSigns } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { useNames } from "./rooms";

export function StyleBook({ signsIn, signs, looks, app }: { signsIn: Record<Sign, string>; signs: Record<Sign, string>; looks?: boolean; app?: boolean }) {
  const t = useTranslations("StyleBook"), n = useNames(), id = useId(), { chart } = useMyChart(), mine = chart?.venus.sign, [q, setQ] = useState(""), [s, setS] = useState<Sign | "">(""), line = lineOf(app), find = finder(q);
  const list = STYLE_KEYS.filter((k) => (!s || styleSigns(k).includes(s)) && (!find || find(`${t(`k.${k}.n`)} ${k} ${t(`k.${k}.line`)} ${stylePieces(k).map((p) => `${n.type(p)} ${n.cloth(p)}`).join(" ")}`)));
  const base = app ? "/hovapp/venus" : "/venus";
  return (
    <div className="space-y-12 md:space-y-16">
      <header className="grid items-end gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16"><div><h1 className="font-display text-[clamp(2.9rem,9.5vw,6rem)] leading-[0.92] text-balance">{t("title")}</h1><p className="mt-6 max-w-xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p></div>
        <nav aria-label={t("index")}><ul className="flex flex-wrap gap-x-4 gap-y-0.5">{STYLE_KEYS.map((k) => <li key={k}><a href={`#${k}`} onClick={() => { setQ(""); setS(""); }} className="inline-flex min-h-10 items-center text-[16.5px] underline decoration-current/30 underline-offset-[5px] hover:text-gold">{t(`k.${k}.n`)}</a></li>)}</ul></nav></header>
      <div className={cn("grid gap-5 border-y py-7 md:grid-cols-2 md:gap-10", line)}>
        <div><label htmlFor={`${id}q`} className="block text-[16px] opacity-80">{t("search")}</label><input id={`${id}q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPh")} className={cn("mt-2 h-13 w-full rounded-xl border bg-transparent px-4 text-[17px] outline-none focus:border-gold", line)} /></div>
        <div><label htmlFor={`${id}s`} className="block text-[16px] opacity-80">{t("filter")}</label><select id={`${id}s`} value={s} onChange={(e) => setS(e.target.value as Sign | "")} className={cn("mt-2 h-13 w-full rounded-xl border bg-bg px-4 text-[17px] outline-none focus:border-gold", line)}><option value="">{t("all")}</option>{SIGNS.map((x) => <option key={x} value={x}>{t("venusIn", { sign: signsIn[x] })}{x === mine ? ` (${t("yours")})` : ""}</option>)}</select></div>
      </div>
      <p aria-live="polite" className={cn("text-[16.5px]", list.length ? "sr-only" : "")}>{list.length ? t("found", { n: list.length }) : t("none")}</p>
      {list.map((k) => (
        <article key={k} id={k} className={cn("grid scroll-mt-28 gap-8 border-b pb-12 last:border-0 md:grid-cols-2 md:gap-14 md:pb-16", line)}>
          <div className="min-w-0"><h2 className={cn(H2, "text-[clamp(2.4rem,7vw,4rem)]")}>{t(`k.${k}.n`)}</h2><p className="mt-4 font-display text-[clamp(1.35rem,3.6vw,1.75rem)] leading-snug">{t(`k.${k}.line`)}</p><p className="mt-4 text-[17.5px] leading-relaxed">{t(`k.${k}.from`)}</p>
            <p className="mt-6 text-[16px] text-gold">{t("loves")}</p><ul className="mt-3 flex flex-wrap gap-2">{styleSigns(k).map((x) => { const inside = <><SignGlyph sign={x} variant="line" className="h-5 w-5 text-gold" />{signs[x]}</>, cls = cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15.5px]", x === mine ? "border-gold bg-gold/15" : line); return <li key={x}>{looks ? <Link href={`${base}/${x}/looks`} className={cn(cls, "hover:border-gold")}>{inside}</Link> : <span className={cls}>{inside}</span>}</li>; })}</ul></div>
          <div className="@container min-w-0"><h3 className="sr-only">{t("five")}</h3><ul className="flex flex-wrap justify-center gap-y-5 rounded-[22px] bg-[#F4ECDF] px-3 py-6 text-[#2A1A20] sm:px-6">{stylePieces(k).map((p) => <li key={p.id} className={cn("w-1/3 min-w-0 px-1.5 text-center", !app && "@[34rem]:w-1/5")}><Garment p={p} className="mx-auto aspect-square w-full max-w-24" /><span className="mt-2 block text-[15px] leading-tight sm:text-[14.5px]">{n.name(p)}</span></li>)}</ul>
            <dl className="mt-5 text-[17px] leading-relaxed"><div className={cn("grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)]", line)}><dt className="text-gold">{t("start")}</dt><dd>{t(`k.${k}.start`)}</dd></div><div className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)]"><dt className="text-gold">{t("avoid")}</dt><dd>{t(`k.${k}.avoid`)}</dd></div></dl></div>
        </article>))}
      <p className="flex max-w-2xl gap-3 text-[16.5px] leading-relaxed opacity-80"><Icon name="star" className="mt-1 h-5 w-5 shrink-0 text-gold" />{t("end")}</p>
    </div>
  );
}
