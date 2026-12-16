import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SeoEditor } from "@/components/admin/SeoEditor";
import { SiteMap } from "@/components/admin/SiteMap";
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
  const s = await getSettings();
  return (
    <>
      <PageHead title={TITLE[locale] ?? "Site map"} lead="" />
      <div className="mb-6"><SeoEditor initial={await getSeo()} /></div>
      <SiteMap sections={s.sections} shopEnabled={s.shopEnabled} />
    </>
  );
}
