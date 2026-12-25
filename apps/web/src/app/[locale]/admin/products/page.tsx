import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PieceQuestions } from "@/components/admin/PieceQuestions";
import { ProductsTable, type Row } from "@/components/admin/ProductsTable";
import { btnGhost, btnPrimary, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";
import { pieceMissing } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";
import { isScopeRole } from "@/lib/team";

export default async function AdminProducts({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const ft = (await getSettings()).features, X = { pl: ["Tryb targowy", "Zastały w witrynie", "Kontrola zdjęć"], en: ["Market mode", "Still in the window", "Photo check"], it: ["Mercatino", "Fermi in vetrina", "Controllo foto"] }[locale as "it"] ?? ["Market mode", "Still in the window", "Photo check"];
  const tab = (await searchParams).tab === "questions" ? "questions" : "list";
  const { count: waiting } = await supabase.from("piece_questions").select("id", { count: "exact", head: true }).eq("status", "new");
  const Q = ({ pl: ["Rzeczy", "Pytania"], en: ["Pieces", "Questions"], it: ["Capi", "Domande"] } as Record<string, string[]>)[locale] ?? ["Pieces", "Questions"];
  const tabs = (
    <nav className="mb-5 flex gap-2">
      {(["list", "questions"] as const).map((x, i) => <Link key={x} href={x === "list" ? "/admin/products" : "/admin/products?tab=questions"} aria-current={tab === x ? "page" : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm ${tab === x ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15"}`}>{Q[i]}{x === "questions" && !!waiting && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6E2340] px-1.5 text-[12px] text-white">{waiting}</span>}</Link>)}
    </nav>
  );
  if (tab === "questions") return <><PageHead title={d.products.title} lead={d.products.lead} />{tabs}<PieceQuestions on={ft.pieceAnswers !== false} ai={!isScopeRole(role)} /></>;
  const { data } = await supabase.from("products").select("*").order("sort").order("created_at", { ascending: false });
  // The list needs few columns; of the texts only which languages are missing or still to be read.
  const rows: Row[] = (data ?? []).map((r) => ({ id: r.id, slug: r.slug, title: r.title, era: r.era, category: r.category, size: r.size, price: r.price, status: r.status, venus: r.venus, images: r.images, is_new: r.is_new, sale_price: r.sale_price, sale_ends_at: r.sale_ends_at, created_at: r.created_at, missing: r.i18n ? pieceMissing(r) : [], check: r.i18n?.check?.length > 0 }));
  return (
    <>
      <PageHead
        title={d.products.title}
        lead={d.products.lead}
        action={
          <div className="flex flex-wrap gap-2">
            {ft.marketMode !== false && allowed("orders") && <Link href="/admin/products/market" className={btnGhost}><Icon name="bag" className="h-4 w-4" /> {X[0]}</Link>}
            {ft.stillPieces !== false && <Link href="/admin/products/still" className={btnGhost}><Icon name="eye" className="h-4 w-4" /> {X[1]}</Link>}
            {ft.photoCheck !== false && <Link href="/admin/products/photos" className={btnGhost}><Icon name="camera" className="h-4 w-4" /> {X[2]}</Link>}
            <Link href="/admin/categories" className={btnGhost}><Icon name="filter" className="h-4 w-4" /> <span className="hidden sm:inline">{d.nav.categories}</span></Link>
            <Link href="/admin/products/new" className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {d.products.newTitle}</Link>
          </div>
        }
      />
      {tabs}
      <ProductsTable ai={!isScopeRole(role)} rows={rows} d={{ search: d.common.search, all: d.common.all, none: d.common.none, status: d.status, categories: Object.fromEntries((await getCategories()).map((c) => [c.slug, categoryLabel(c, c.slug, locale)])) }} />
    </>
  );
}
