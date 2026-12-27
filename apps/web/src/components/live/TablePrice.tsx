"use client";
/** What a live table costs, in money and (when they are accepted) in Venus Points. */
import { useTranslations } from "next-intl";
import { Price } from "@/components/shop/Price";
import { cn } from "@/lib/cn";
import type { LivePrice } from "@/lib/live-server";

export function TablePrice({ price: p, short, className }: { price: LivePrice; /** Only the figures. */ short?: boolean; className?: string }) {
  const t = useTranslations("LiveTable.pay");
  if (p.free) return null;
  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="font-display text-[2.1rem] leading-none tabular-nums"><Price pln={p.pln} eur={p.eur} /></span>{p.points > 0 && <span className="text-[16.5px] text-[#E8C27A]">{t("or", { n: p.points })}</span>}</p>
      {!short && <p className={cn("mt-2 max-w-xl text-[15.5px] leading-relaxed opacity-75")}>{t("back")}</p>}
    </div>
  );
}
