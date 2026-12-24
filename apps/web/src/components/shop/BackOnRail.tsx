import { getTranslations } from "next-intl/server";
import { listProducts } from "@/lib/catalog";
import { priceFormatter } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { createPublicClient } from "@/lib/supabase/public";
import { RailList, type RailPiece } from "./RailList";

/** Idea 17: the pieces somebody was keeping and that are free again, and the ones on hold with the hour they come free. Who kept them is never known here (freed_pieces). */
export async function BackOnRail({ locale, className }: { locale: string; className?: string }) {
  const { data, error } = await createPublicClient().rpc("freed_pieces" as never, { p_days: 10 } as never);
  const rows = (data as unknown as { product_id: string; state: "held" | "free"; at: string }[] | null) ?? [];
  if (error || !rows.length) return null;
  const all = new Map((await listProducts()).map((p) => [p.id, p])), price = priceFormatter(locale);
  const pieces = rows.flatMap((r): RailPiece[] => { const p = all.get(r.product_id), im = p && productImage(p); return p && im && !p.sold && !p.reserved && !p.velvet ? [{ slug: p.slug, title: p.title, price: price.format(p.price), image: im, state: r.state, at: r.at }] : []; }).slice(0, 8);
  if (!pieces.length) return null;
  const t = await getTranslations("Rail");
  return (
    <section className={className} aria-labelledby="rail">
      <h2 id="rail" className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98]">{t("title")}</h2>
      <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-muted">{t("lead")}</p>
      <RailList pieces={pieces} />
    </section>
  );
}
