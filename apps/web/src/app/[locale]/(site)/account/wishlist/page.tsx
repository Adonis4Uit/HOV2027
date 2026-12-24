import { EmptyBox } from "@/components/ui/EmptyBox";
import { getSettings } from "@/lib/settings";
import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductCard } from "@/components/ui/ProductCard";
import { fromRow } from "@/lib/catalog";
import { localizePiece } from "@/lib/piece-i18n";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSession } from "@/lib/supabase/server";
import { getUiMedia } from "@/lib/site-media";
import { PriceAlert } from "@/components/extras/PriceAlert";
import { WishlistShare } from "@/components/extras/WishlistShare";

export default async function WishlistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).shopEnabled) notFound();
  if (!(await sectionOn("wishlist"))) notFound();
  const { supabase } = await getSession();
  const t = await getTranslations("Account");
  const { signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const { data } = await supabase.from("wishlist").select("created_at, products(*)").order("created_at", { ascending: false });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = (data ?? []).map((r: any) => r.products).filter(Boolean).map((r) => localizePiece(fromRow(r), locale));
  if (!items.length)
    return (
      <EmptyBox image={(await getUiMedia())["empty.wishlist"]!} title={t("wishlistEmpty")} href="/shop" cta={t("orders.browse")} />
    );
  return (
    <>
    <WishlistShare />
    <PriceAlert />
    <div className="grid grid-cols-2 gap-x-6 gap-y-12 xl:grid-cols-3">
      {items.map((p) => (
        <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} />
      ))}
    </div>
    </>
  );
}
