"use client";
import { useLocale } from "next-intl";
import { formatMoney, useMoneyCurrency } from "@/components/bag/BagProvider";

/** A price in the visitor's currency: PLN, or the euro price (set by hand or at the day's rate). Works on the site and in the HOV APP. `other`: the price in the other currency, small, next to the main one. */
export function Price({ pln, eur, other, about }: { pln: number; eur?: number | null; other?: boolean; /** The euro price comes from the day's rate: «≈». */ about?: boolean }) {
  const cur = useMoneyCurrency(), locale = useLocale();
  if (!eur) return other ? null : <>{formatMoney(pln, "PLN", locale)}</>;
  const c = other ? (cur === "EUR" ? "PLN" : "EUR") : cur;
  return <>{about && c === "EUR" ? "≈ " : ""}{formatMoney(c === "EUR" ? eur : pln, c, locale)}</>;
}
