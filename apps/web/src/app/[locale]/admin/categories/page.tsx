import { setRequestLocale } from "next-intl/server";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export default async function AdminCategories({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("categories")) return <NoAccess text={d.common.noAccess} />;
  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase.from("product_categories").select("slug, name, sort, visible").order("sort").order("slug"),
    supabase.from("products").select("category"),
  ]);
  const counts: Record<string, number> = {};
  for (const p of prods ?? []) counts[p.category] = (counts[p.category] ?? 0) + 1;
  return (
    <>
      <PageHead title={d.cats.title} lead={d.cats.lead} />
      <CategoriesManager rows={cats ?? []} counts={counts} d={d} />
    </>
  );
}
