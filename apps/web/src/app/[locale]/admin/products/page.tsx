import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PieceQuestions } from "@/components/admin/PieceQuestions";
import { QuickTable } from "@/components/admin/QuickTable";
import { ProductsTable, type Row } from "@/components/admin/ProductsTable";
import { btnGhost, btnPrimary, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";
import { pieceMissing } from "@/lib/piece-i18n";
import { pieceKeys } from "@/lib/piece-words";
import { getSettings } from "@/lib/settings";
import { isScopeRole } from "@/lib/team";

export default async function AdminProducts({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const ft = (await getSettings()).features, X = { pl: ["Tryb targowy", "Zastały w witrynie", "Kontrola zdjęć", "Dwie wersje", "Dostawcy"], en: ["Market mode", "Still in the window", "Photo check", "Two versions", "Suppliers"], it: ["Mercatino", "Fermi in vetrina", "Controllo foto", "Due versioni", "Fornitori"] }[locale as "it"] ?? ["Market mode", "Still in the window", "Photo check", "Two versions", "Suppliers"];
  const want = (await searchParams).tab, quick = ft.quickTable !== false, tab = want === "questions" ? "questions" : want === "table" && quick ? "table" : "list";
  const { count: waiting } = await supabase.from("piece_questions").select("id", { count: "exact", head: true }).eq("status", "new");
  const Q = ({ pl: ["Rzeczy", "Szybka tabela", "Pytania"], en: ["Pieces", "Quick table", "Questions"], it: ["Capi", "Tabella veloce", "Domande"] } as Record<string, string[]>)[locale] ?? ["Pieces", "Quick table", "Questions"];
  const tabs = (
    <nav className="mb-5 flex flex-wrap gap-2">
      {(["list", "table", "questions"] as const).map((x, i) => (x === "table" && !quick) ? null : <Link key={x} href={x === "list" ? "/admin/products" : `/admin/products?tab=${x}`} aria-current={tab === x ? "page" : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm ${tab === x ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 dark:border-white/15"}`}>{Q[i]}{x === "questions" && !!waiting && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6E2340] px-1.5 text-[12px] text-white">{waiting}</span>}</Link>)}
    </nav>
  );
  if (tab === "questions") return <><PageHead title={d.products.title} lead={d.products.lead} />{tabs}<PieceQuestions on={ft.pieceAnswers !== false} ai={!isScopeRole(role)} /></>;
  const { data } = await supabase.from("products").select("*").order("sort").order("created_at", { ascending: false });
  const cats = (await getCategories()).map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) }));
  if (tab === "table") return <><PageHead title={d.products.title} lead={d.products.lead} />{tabs}<QuickTable categories={cats} status={d.status} rows={(data ?? []).map((r) => ({ id: r.id, title: r.title, image: r.images?.[0] ?? null, keys: pieceKeys({ ...r, venus: r.venus ?? [] } as never, cats.find((c) => c.slug === r.category)?.label), price: Number(r.price), sale: r.sale_price == null ? null : Number(r.sale_price), status: r.status, category: r.category, size: r.size ?? "", is_new: !!r.is_new }))} /></>;
  // The list needs few columns; of the texts only which languages are missing or still to be read.
  const rows: Row[] = (data ?? []).map((r) => ({ id: r.id, slug: r.slug, title: r.title, era: r.era, category: r.category, size: r.size, price: r.price, status: r.status, venus: r.venus, images: r.images, is_new: r.is_new, sale_price: r.sale_price, sale_ends_at: r.sale_ends_at, created_at: r.created_at, missing: r.i18n ? pieceMissing(r) : [], check: r.i18n?.check?.length > 0 }));
  return (
    <>
      <PageHead
        title={d.products.title}
        lead={d.products.lead}
        action={
          <div className="flex flex-wrap gap-2">
            {ft.photoSeries !== false && <Link href="/admin/products/series" className={btnGhost}><Icon name="camera" className="h-4 w-4" /> {({ pl: "Zdjęcia w serii", en: "Photos in series", it: "Foto in serie" } as Record<string, string>)[locale] ?? "Photos in series"}</Link>}
            {(ft.pieceOffer !== false || ft.sizeWish !== false) && <Link href="/admin/offers" className={btnGhost}><Icon name="chart" className="h-4 w-4" /> {({ pl: "Propozycje", en: "Offers", it: "Proposte" } as Record<string, string>)[locale] ?? "Offers"}</Link>}
            {ft.pieceMonth !== false && <Link href="/admin/products/month" className={btnGhost}><Icon name="star" className="h-4 w-4" /> {({ pl: "Rzecz miesiąca", en: "Piece of the month", it: "Capo del mese" } as Record<string, string>)[locale] ?? "Piece of the month"}</Link>}
            {ft.pieceSteps !== false && <Link href="/admin/products/steps" className={btnGhost}><Icon name="check" className="h-4 w-4" /> {({ pl: "Droga do sklepu", en: "The way to the shop", it: "Verso il negozio" } as Record<string, string>)[locale] ?? "The way to the shop"}</Link>}
            {ft.pieceTags !== false && <Link href="/admin/products/tags" className={btnGhost}><Icon name="external" className="h-4 w-4" /> {({ pl: "Metki", en: "Tags", it: "Cartellini" } as Record<string, string>)[locale] ?? "Tags"}</Link>}
            {ft.marketMode !== false && allowed("orders") && <Link href="/admin/products/market" className={btnGhost}><Icon name="bag" className="h-4 w-4" /> {X[0]}</Link>}
            {ft.stillPieces !== false && <Link href="/admin/products/still" className={btnGhost}><Icon name="eye" className="h-4 w-4" /> {X[1]}</Link>}
            {ft.photoCheck !== false && <Link href="/admin/products/photos" className={btnGhost}><Icon name="camera" className="h-4 w-4" /> {X[2]}</Link>}
            {ft.pieceTrials !== false && <Link href="/admin/products/trials" className={btnGhost}><Icon name="chart" className="h-4 w-4" /> {X[3]}</Link>}
            {ft.supplierBook !== false && role === "admin" && <Link href="/admin/products/suppliers" className={btnGhost}><Icon name="truck" className="h-4 w-4" /> {X[4]}</Link>}
            <Link href="/admin/categories" className={btnGhost}><Icon name="filter" className="h-4 w-4" /> <span className="hidden sm:inline">{d.nav.categories}</span></Link>
            <Link href="/admin/products/new" className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {d.products.newTitle}</Link>
          </div>
        }
      />
      {tabs}
      <ProductsTable ai={!isScopeRole(role)} rows={rows} d={{ search: d.common.search, all: d.common.all, none: d.common.none, status: d.status, categories: Object.fromEntries(cats.map((c) => [c.slug, c.label])) }} />
    </>
  );
}
