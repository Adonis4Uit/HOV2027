"use client";
// F38 (switch «matrixWear»): the arcanum of the day becomes a colour, a cut, a detail and a piece of the shop. Seven days at a time.
import { CardName } from "@/components/matrix/CardName";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { useArcTexts } from "@/components/matrix/Side";
import { useOracle } from "@/components/matrix/OracleProvider";
import { H2, lineOf, MiniCard } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { SiteLink } from "@/components/hovapp/SiteLink";
import { Price } from "@/components/shop/Price";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { nowOf } from "@/lib/matrix-deep";
import { colourGap, pieceColours } from "@/lib/my-colours";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { full, useArc, useDay } from "./bits";

export type WearPiece = { slug: string; title: string; image: string; color: string; pln: number; eur: number };
export function MatrixWear({ pieces, app }: { pieces: WearPiece[]; app?: boolean }) {
  const t = useTranslations("MatrixWear"), b = useBorn(), arc = useArc(), day = useDay(), book = useArcTexts(), lang = pickLang(useLocale()), { arcanum } = useOracle(), line = lineOf(app), [now, setNow] = useState<Date | null>(null), [i, setI] = useState(0);
  useEffect(() => { const d = new Date(); d.setHours(12, 0, 0, 0); setNow(d); }, []);
  const week = useMemo(() => (b.born && now ? Array.from({ length: 7 }, (_, k) => { const d = new Date(now); d.setDate(d.getDate() + k); return { d, n: nowOf(b.born!.date, d).day }; }) : []), [b.born, now]);
  const known = useMemo(() => pieces.map((p) => ({ p, c: pieceColours(p.color) })).filter((x) => x.c.length), [pieces]);
  const cur = week[i], pal = cur ? arcanum(cur.n).palette : [], say = (k: string) => (cur ? full(book?.[cur.n]?.[k] ?? "…") : "");
  // The two pieces whose colour is closest to one of the three of the day; never one that has nothing to do with them.
  const near = useMemo(() => known.map((x) => ({ p: x.p, gap: Math.min(...x.c.flatMap((c) => pal.map((q) => colourGap(c, q)))) })).filter((x) => x.gap <= 30).sort((a, z) => a.gap - z.gap).slice(0, 3), [known, cur?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const To = app ? SiteLink : Link; // in the app the shop is a page of the site, shown or not by the settings of the areas
  return (
    <div className="space-y-12 md:space-y-16">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4a1a30" art={cur ? <div className="mx-auto w-[56%] max-w-[250px] lg:w-full"><MiniCard c={{ n: cur.n }} sizes="250px" /></div> : undefined}>
        {cur ? <><p className="mt-4 text-[17px] text-[#E8CB8F] first-letter:uppercase">{i === 0 ? t("today") : day(cur.d, { weekday: "long", day: "numeric", month: "long" })}</p><p className="mt-1 font-display text-[clamp(2.2rem,6vw,3.8rem)] leading-[1] text-balance"><CardName t={arc.name(cur.n)} /></p>
          <p className="mt-6 flex gap-3" aria-hidden>{pal.map((c) => <span key={c} className="h-14 w-14 rounded-full ring-1 ring-white/30 sm:h-16 sm:w-16" style={{ background: c }} />)}</p>
          <p className="mt-6 max-w-xl text-[17.5px] leading-relaxed text-white/85">{arcanum(cur.n).style[lang]}</p></> : undefined}
      </Night>
      {cur && <>
        <div role="group" aria-label={t("week")} className="grid grid-cols-7 gap-1.5 sm:gap-3">{week.map((w, k) => <button key={k} type="button" aria-pressed={k === i} aria-label={`${day(w.d, { weekday: "long", day: "numeric", month: "long" })}: ${arc.name(w.n)}`} onClick={() => { setI(k); track("mwear.day"); }} className={cn("flex min-w-0 flex-col items-center gap-2 rounded-2xl border px-0.5 py-3 transition-colors", k === i ? "border-gold bg-gold/12" : cn(line, "hover:border-gold"))}><span className="text-[14.5px] leading-none opacity-80">{day(w.d, { weekday: "short" })}</span><span className="font-display text-[1.45rem] leading-none tabular-nums">{day(w.d, { day: "numeric" })}</span><span aria-hidden className="flex">{arcanum(w.n).palette.map((c) => <i key={c} className="-ml-1.5 h-4 w-4 rounded-full ring-1 ring-current/30 first:ml-0 sm:h-5 sm:w-5" style={{ background: c }} />)}</span></button>)}</div>
        <dl key={i} className="hov-two-in grid gap-x-12 md:grid-cols-3">{(["cut", "detail", "letgo"] as const).map((k) => <div key={k} className={cn("border-t py-6", line)}><dt className="font-display text-[1.6rem] leading-tight">{t(k)}</dt><dd className="mt-2 text-[17.5px] leading-relaxed">{say(k)}</dd></div>)}</dl>
        <section><h2 className={H2}>{t(near.length ? "pieces" : "noPieces")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t(near.length ? "piecesX" : "noPiecesX")}</p>
          {near.length > 0 && <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 md:gap-x-9">{near.map(({ p }, k) => <li key={p.slug} className={cn("min-w-0", k === 2 && "hidden md:block")}><To href={`/shop/${p.slug}`} onClick={() => track("mwear.piece")} className="group block"><span className="relative block aspect-[3/4] overflow-hidden rounded-[14px] bg-[#EFE8DD]"><Image src={p.image} alt="" fill sizes="(min-width:768px) 340px, 46vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></span><span className="mt-3 block font-display text-[1.25rem] leading-tight underline-offset-4 group-hover:underline">{p.title}</span><span className="mt-1 block text-[16px] opacity-80"><Price pln={p.pln} eur={p.eur} /></span></To></li>)}</ul>}
          <To href={`/shop?col=${pal.map((c) => c.slice(1).toLowerCase()).join(",")}`} className="mt-8 inline-flex min-h-12 items-center gap-3 text-[17px] underline decoration-gold underline-offset-[7px]">{t("all")}<Icon name="arrow" className="h-4 w-4" /></To></section>
        <p className="max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("note")}</p>
      </>}
    </div>
  );
}
