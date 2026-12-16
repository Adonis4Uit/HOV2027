"use client";
import type { Sign } from "@hov/astro/zodiac";
import type { Product } from "@/lib/catalog";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";

export type ToolProducts = { products: Product[]; prices: Record<string, string>; was: Record<string, string>; signsIn: Record<string, string>; labels: ProductCardLabels };

/** Pieces for a list of signs (first sign first), optionally under a budget. */
export function Matches({ signs, max, data, limit = 8, groups }: { signs: Sign[]; max?: number | null; data: ToolProducts; limit?: number; groups?: { exact: string; kin: string } }) {
  // Each piece shows the sign it was chosen for (the first of `signs` it carries), never an unrelated one.
  const best = (p: Product) => signs.find((s) => p.venus.includes(s))!;
  const list = data.products
    .filter((p) => !p.sold && p.venus.some((v) => signs.includes(v)) && (max == null || p.price <= max))
    .sort((a, b) => signs.indexOf(best(a)) - signs.indexOf(best(b)))
    .slice(0, limit);
  if (!list.length) return null;
  const card = (p: Product) => <ProductCard key={p.slug} product={p} sign={best(p)} price={data.prices[p.slug] ?? ""} was={data.was[p.slug]} signsIn={data.signsIn} labels={data.labels} />;
  if (!groups) {
    return (
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4" data-stagger>
        {list.map(card)}
      </div>
    );
  }
  const exact = list.filter((p) => best(p) === signs[0]);
  const kin = list.filter((p) => best(p) !== signs[0]);
  return (
    <div className="space-y-14">
      {[[groups.exact, exact], [groups.kin, kin]].map(([title, items]) =>
        (items as Product[]).length ? (
          <section key={title as string}>
            <p className="mb-6 text-center text-[11px] tracking-[0.28em] text-muted uppercase">{title as string}</p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4" data-stagger>
              {(items as Product[]).map(card)}
            </div>
          </section>
        ) : null,
      )}
    </div>
  );
}
