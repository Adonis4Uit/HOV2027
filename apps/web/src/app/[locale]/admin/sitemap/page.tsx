import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { FeedCard, type FeedPiece } from "@/components/admin/FeedCard";
import { SeoEditor } from "@/components/admin/SeoEditor";
import { SiteMap } from "@/components/admin/SiteMap";
import { listProducts } from "@/lib/catalog";
import { PRODUCT_CREDITS } from "@/lib/media";
import { gapsOf, inFeed } from "@/lib/product-feed";
import { SITE_URL } from "@/lib/site-url";
import { getSeo } from "@/lib/seo-server";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const TITLE: Record<string, string> = { pl: "Mapa strony i SEO", en: "Site map and SEO", it: "Mappa del sito e SEO" };

export default async function AdminSiteMap({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("sitemap")) return <NoAccess text={d.common.noAccess} />;
  const [s, seo, pieces] = await Promise.all([getSettings(), getSeo(), listProducts(locale)]), shop = pieces.filter((p) => p.id && !p.sold), on = s.shopEnabled && s.features.productFeed !== false;
  const feed: FeedPiece[] = shop.map((p) => ({ id: p.id!, title: p.title, gaps: gapsOf(p), out: !inFeed(p) }));
  return (
    <>
      <PageHead title={TITLE[locale] ?? "Site map"} lead="" />
      <div className="mb-6"><SeoEditor initial={seo} /></div>
      <div id="feeds" className="mb-6 scroll-mt-24"><FeedCard seo={seo} on={on} pieces={feed} sample={shop.some((p) => !!PRODUCT_CREDITS[p.slug])} site={SITE_URL} /></div>
      <SiteMap sections={s.sections} shopEnabled={s.shopEnabled} />
    </>
  );
}
