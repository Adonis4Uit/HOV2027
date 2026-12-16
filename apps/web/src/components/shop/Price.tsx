"use client";
import { useLocale } from "next-intl";
import { formatMoney, useBag } from "@/components/bag/BagProvider";

/** A price in the visitor's currency: PLN, or the euro price (set by hand or at the day's rate). */
export function Price({ pln, eur }: { pln: number; eur: number }) {
  const { currency } = useBag();
  const locale = useLocale();
  return <>{formatMoney(currency === "EUR" ? eur : pln, currency, locale)}</>;
}
