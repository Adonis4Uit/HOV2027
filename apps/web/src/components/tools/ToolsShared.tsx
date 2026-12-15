"use client";
import type { Sign } from "@hov/astro/zodiac";
import type { Product } from "@/lib/catalog";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";

export type ToolProducts = { products: Product[]; prices: Record<string, string>; was: Record<string, string>; signsIn: Record<string, string>; labels: ProductCardLabels };

/** Pieces for a list of signs (first sign first), optionally under a budget. */
export function Matches({ signs, max, data, limit = 8 }: { signs: Sign[]; max?: number | null; data: ToolProducts; limit?: number }) {
  const list = data.products
    .filter((p) => !p.sold && p.venus.some((v) => signs.includes(v)) && (max == null || p.price <= max))
    .sort((a, b) => signs.indexOf(a.venus.find((v) => signs.includes(v))!) - signs.indexOf(b.venus.find((v) => signs.includes(v))!))
    .slice(0, limit);
  if (!list.length) return null;
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4" data-stagger>
      {list.map((p) => (
        <ProductCard key={p.slug} product={p} price={data.prices[p.slug] ?? ""} was={data.was[p.slug]} signsIn={data.signsIn} labels={data.labels} />
      ))}
    </div>
  );
}
