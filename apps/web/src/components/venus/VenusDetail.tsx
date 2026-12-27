"use client";
/* eslint-disable @next/next/no-img-element */
// G32 (switch «venusDetail»): every morning one detail to look for on a garment, chosen by where Venus is, and a piece of the shop that has it.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { venusNow } from "@/lib/transit";
import { Icon } from "@/components/icons/Icon";
import { Price } from "@/components/shop/Price";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { type DetailPiece, detailOf } from "@/lib/venus-detail";

export function VenusDetail({ pieces, app }: { pieces: DetailPiece[]; app?: boolean }) {
  const t = useTranslations("VenusDetail"), tin = useTranslations("SignsIn"), lc = useLocale(), on = useFeature("venusDetail"), [day, setDay] = useState<Date | null>(null);
  useEffect(() => { setDay(new Date()); }, []);
  if (!on) return null;
  const sign = day ? venusNow(day).sign : null, d = day && sign ? detailOf(sign, day) : null, k = (d?.k ?? "pearl") as "pearl", turn = day ? day.getDate() : 0;
  const has = d ? pieces.filter((p) => p.has.includes(d.k)) : [], near = sign ? pieces.filter((p) => p.venus.includes(sign)) : [], pool = has.length ? has : near, p = pool[turn % Math.max(1, pool.length)];
  return (
    <div data-sign-wait={d ? undefined : ""} className={cn("grid overflow-hidden rounded-[26px] bg-[#1b0d18] text-[#F6ECDF]", p && "md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]")}>
      <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-14">
        <p className="flex items-center gap-2.5 text-[16px] text-[#E3C98F]">{sign && <SignGlyph sign={sign} variant="line" className="h-6 w-6 shrink-0" />}<span>{day?.toLocaleDateString(lc, { day: "numeric", month: "long" })}{sign && <>, {t("in", { sign: tin(sign) })}</>}</span></p>
        <h2 className="mt-4 text-[17px] text-white/75">{t("today")}</h2>
        <p className="mt-1 font-display text-[clamp(2.1rem,5.4vw,3.6rem)] leading-[1.02] text-balance">{t(`d.${k}.t`)}</p>
        <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/85">{t(`d.${k}.x`)}</p>
      </div>
      {p && (
        <Link href={`/shop/${p.slug}`} className="group flex flex-col border-t border-white/12 md:border-t-0 md:border-l">
          <span className="block min-h-0 flex-1 overflow-hidden">{p.img && <img {...lightImg(p.img, 640)} alt="" className="aspect-[5/4] h-full w-full object-cover object-[50%_18%] transition-transform duration-1000 group-hover:scale-[1.03] md:max-h-[380px]" />}</span>
          <span className="flex items-center gap-4 p-5 sm:px-7"><span className="min-w-0 flex-1"><span className="block text-[15px] text-[#E3C98F]">{t(has.length ? "has" : "near")}</span><span className="mt-0.5 block font-display text-[1.35rem] leading-tight">{p.title}</span><span className="mt-1 block text-[16px] text-white/80"><Price pln={p.price} eur={p.priceEur} /></span></span><Icon name="arrow" className="h-5 w-5 shrink-0 text-[#E3C98F] transition-transform group-hover:translate-x-1" /></span>
        </Link>
      )}
    </div>
  );
}
