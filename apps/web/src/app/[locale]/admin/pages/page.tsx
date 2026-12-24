import { getTranslations, setRequestLocale } from "next-intl/server";
import { CampaignsManager } from "@/components/admin/CampaignsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PagesEditor } from "@/components/admin/PagesEditor";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Admin › Pages: the text pages, and the campaign pages made from a template (?tab=campaigns). */
export default async function AdminPages({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params, camp = (await searchParams).tab === "campaigns";
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("pages")) return <NoAccess text={d.common.noAccess} />;
  const t = await getTranslations("Campaign");
  const tab = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full px-5 text-sm", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10");
  return (
    <>
      <PageHead title={d.pagesA.title} lead={d.pagesA.lead} />
      <nav className="mb-5 flex flex-wrap gap-2"><Link href="/admin/pages" className={tab(!camp)}>{d.pagesA.title}</Link><Link href="/admin/pages?tab=campaigns" className={tab(camp)}>{t("tab")}</Link></nav>
      {camp ? <CampaignsManager initial={(await getSettings()).campaigns} signNames={(await signNames()).signs} categories={(await getCategories()).map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) }))} /> : <PagesEditor pages={(await supabase.from("site_pages").select("slug, title, body, updated_at").order("slug")).data ?? []} d={d} />}
    </>
  );
}
