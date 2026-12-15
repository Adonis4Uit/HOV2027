"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";
import type { Product } from "@/lib/catalog";

/** The home "new arrivals" grid; pieces for the visitor's own Venus get the gold ring. */
export function ArrivalsGrid({ pieces, prices, was, signsIn, labels, limit = 4 }: { pieces: Product[]; prices: Record<string, string>; was: Record<string, string>; signsIn: Record<string, string>; labels: ProductCardLabels; limit?: number }) {
  const t = useTranslations("Shop");
  const { profile } = useAuth();
  const mine = (profile?.venus_sign ?? null) as Sign | null;
  const list = mine ? [...pieces].sort((a, b) => Number(b.venus.includes(mine)) - Number(a.venus.includes(mine))) : pieces;
  const shown = list.slice(0, limit);
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4" data-stagger>
      {shown.map((p) => (
        <ProductCard key={p.slug} product={p} price={prices[p.slug] ?? ""} was={was[p.slug]} signsIn={signsIn} labels={labels} mine={mine && p.venus.includes(mine) && !p.sold ? { label: t("forYou"), rank: p.venus[0] === mine ? 1 : 2 } : null} />
      ))}
    </div>
  );
}
