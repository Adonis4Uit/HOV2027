"use client";
/** The reports shop on the site: the currency comes from the bag (PLN / EUR switch of the header). */
import { useBag } from "@/components/bag/BagProvider";
import type { GenProduct } from "@/lib/gen";
import { ReportShop } from "./ReportShop";

export function SiteReportShop({ items, launch, compact }: { items: [string, GenProduct][]; launch: boolean; compact?: boolean }) {
  const { currency } = useBag();
  return <ReportShop items={items} currency={currency === "EUR" ? "EUR" : "PLN"} launch={launch} compact={compact} />;
}
