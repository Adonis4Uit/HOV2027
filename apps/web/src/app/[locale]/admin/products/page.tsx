import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ProductsTable, type Row } from "@/components/admin/ProductsTable";
import { btnGhost, btnPrimary, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";

export default async function AdminProducts({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("id, slug, title, era, category, size, price, status, venus, images, is_new, sale_price, sale_ends_at, created_at").order("sort").order("created_at", { ascending: false });
  return (
    <>
      <PageHead
        title={d.products.title}
        lead={d.products.lead}
        action={
          <div className="flex gap-2">
            <Link href="/admin/categories" className={btnGhost}><Icon name="filter" className="h-4 w-4" /> <span className="hidden sm:inline">{d.nav.categories}</span></Link>
            <Link href="/admin/products/new" className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {d.products.newTitle}</Link>
          </div>
        }
      />
      <ProductsTable rows={(data ?? []) as Row[]} d={{ search: d.common.search, all: d.common.all, none: d.common.none, status: d.status, categories: Object.fromEntries((await getCategories()).map((c) => [c.slug, categoryLabel(c, c.slug, locale)])) }} />
    </>
  );
}
