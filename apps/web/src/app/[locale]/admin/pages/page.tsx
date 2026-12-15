import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PagesEditor } from "@/components/admin/PagesEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminPages({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("pages")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("site_pages").select("slug, title, body, updated_at").order("slug");
  return (
    <>
      <PageHead title={d.pagesA.title} lead={d.pagesA.lead} />
      <PagesEditor pages={data ?? []} d={d} />
    </>
  );
}
