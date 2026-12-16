import { getSettings } from "@/lib/settings";
import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductCard } from "@/components/ui/ProductCard";
import { Link } from "@/i18n/navigation";
import { fromRow } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSession } from "@/lib/supabase/server";
import { getUiMedia } from "@/lib/site-media";
import Image from "next/image";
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
  const items = (data ?? []).map((r: any) => r.products).filter(Boolean).map(fromRow);
  if (!items.length)
    return (
      <div className="border border-dashed border-hairline p-12 text-center">
        <span className="relative mx-auto mb-6 block h-40 w-40 overflow-hidden rounded-full ring-1 ring-hairline"><Image src={(await getUiMedia())["empty.wishlist"]!} alt="" fill sizes="160px" className="object-cover" /></span>
        <p className="font-display text-2xl italic">{t("wishlistEmpty")}</p>
        <Link href="/shop" className="mt-6 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">{t("orders.browse")}</Link>
      </div>
    );
  return (
    <>
    <WishlistShare />
    <div className="grid grid-cols-2 gap-x-6 gap-y-12 xl:grid-cols-3">
      {items.map((p) => (
        <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} />
      ))}
    </div>
    </>
  );
}
