import { setRequestLocale } from "next-intl/server";
import { cleanDocs } from "@/lib/docs";
import { NoAccess } from "@/components/admin/NoAccess";
import { type Bought, type Supplier, SupplierBook } from "@/components/admin/SupplierBook";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Dostawcy", lead: "Od kogo są rzeczy, ile kosztowały i ile zarobiły. Widzą to tylko administratorzy.", back: "Wszystkie rzeczy" },
  en: { title: "Suppliers", lead: "Who the pieces come from, what they cost and what they earned. Only administrators see this.", back: "All the pieces" },
  it: { title: "Fornitori", lead: "Da chi vengono i capi, quanto sono costati e quanto hanno reso. Lo vedono solo gli amministratori.", back: "Tutti i capi" },
};
/** Admin › Products › Suppliers (C49, switch «supplierBook»). */
export default async function AdminSuppliers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, role, allowed } = await getAdmin(), s = await getSettings(), t = T[locale as "it"] ?? T.en;
  if (role !== "admin" || !allowed("products") || s.features.supplierBook === false) return <NoAccess text={d.common.noAccess} />;
  const [{ data: sup }, { data: src }, { data: prod }, { data: sold }] = await Promise.all([
    supabase.from("suppliers" as never).select("*").order("name"), supabase.from("piece_sources" as never).select("product_id, supplier_id, cost, currency, bought_on"),
    supabase.from("products").select("id, title, price, status").order("title"), supabase.from("order_items").select("product_id, price, orders!inner(status, currency)").not("product_id", "is", null),
  ]);
  const eur = s.fx.eur_pln, of = new Map((src as unknown as { product_id: string; supplier_id: string | null; cost: number | null; currency: string; bought_on: string | null }[] ?? []).map((x) => [x.product_id, x]));
  const got = new Map<string, number>();
  for (const x of (sold ?? []) as unknown as { product_id: string; price: number; orders: { status: string; currency: string } }[]) if (!["cancelled", "refunded"].includes(x.orders.status)) got.set(x.product_id, Number(x.price) * (x.orders.currency === "EUR" ? eur : 1));
  const bought: Bought[] = (prod ?? []).map((p) => { const x = of.get(p.id); return { id: p.id, title: p.title, supplier: x?.supplier_id ?? null, cost: x?.cost == null ? null : Number(x.cost) * (x.currency === "EUR" ? eur : 1), sold: p.status === "sold" ? (got.get(p.id) ?? Number(p.price)) : null, on: x?.bought_on ?? null }; });
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<Link href="/admin/products" className={btnGhost}>{t.back}</Link>} />
      <SupplierBook suppliers={((sup ?? []) as unknown as Supplier[]).map((x) => ({ ...x, docs: cleanDocs(x.docs) }))} bought={bought} />
    </>
  );
}
