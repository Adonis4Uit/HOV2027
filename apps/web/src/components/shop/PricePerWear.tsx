"use client";
// New idea 7 (22/12): what a piece costs every time it is worn. Two sliders, a real division, nothing else.
import { useMoneyCurrency } from "@/components/bag/BagProvider";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

export function PricePerWear({ pln, eur }: { pln: number; eur: number }) {
  const currency = useMoneyCurrency(), price = currency === "EUR" ? eur : pln;
  const t = useTranslations("PricePerWear");
  const locale = useLocale();
  const [times, setTimes] = useState(2);
  const [years, setYears] = useState(3);
  const uses = times * 12 * years, one = price / uses;
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
  const bar = (label: string, v: number, set: (n: number) => void, max: number) => (
    <label className="block"><span className="flex justify-between gap-4 text-[14px]"><span>{label}</span></span><input type="range" min={1} max={max} value={v} onChange={(e) => set(Number(e.target.value))} className="mt-1 h-11 w-full accent-[#B08D57]" /></label>
  );
  return (
    <details className="group border-t border-hairline">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[15px] [&::-webkit-details-marker]:hidden"><span>{t("title")}</span><span className="shrink-0 font-mono text-[14px] text-gold">{money(one)}</span></summary>
      <div className="pb-6">
        {bar(t("times", { n: times }), times, setTimes, 12)}
        {bar(t("years", { n: years }), years, setYears, 10)}
        <p aria-live="polite" className="mt-3 text-[15px] leading-relaxed">{t("result", { uses, price: money(one) })}</p>
      </div>
    </details>
  );
}
