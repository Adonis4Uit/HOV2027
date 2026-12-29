import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { NO_SOURCE, PieceSourceCard, type Source } from "@/components/admin/PieceSourceCard";
import { PieceStepsStrip } from "@/components/admin/PieceSteps";
import { PieceTools } from "@/components/admin/PieceTools";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { cleanDocs } from "@/lib/docs";
import { cleanFlaws } from "@/lib/flaws";
import { cleanTale } from "@/lib/tale";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { getCategories, categoryLabel } from "@/lib/categories";
import type { ProductInput } from "@/lib/actions/admin";
import { SIGNS } from "@hov/astro/zodiac";

export default async function EditProduct({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const ts = await getTranslations("Signs");
  const n = (v: unknown) => (v == null ? "" : String(v));
  const initial: ProductInput = {
    id: data.id, slug: data.slug, title: data.title, maker: n(data.maker), origin: n(data.origin), year: data.year, era: n(data.era) || "90s",
    category: data.category, size: n(data.size) || "M", price: Number(data.price), price_eur: data.price_eur ? Number(data.price_eur) : null,
    fabric: n(data.fabric), color: n(data.color), condition: n(data.condition), measurements: n(data.measurements), venus: data.venus ?? [],
    tone: data.tone, note: n(data.note), images: data.images ?? [], status: data.status, is_new: data.is_new, fast_ship: !!data.fast_ship, occasions: data.occasions ?? [], sort: data.sort,
    sale_price: data.sale_price == null ? null : Number(data.sale_price), sale_price_eur: data.sale_price_eur == null ? null : Number(data.sale_price_eur), sale_ends_at: data.sale_ends_at ?? null, sale_starts_at: data.sale_starts_at ?? null, sale_label: data.sale_label ?? null,
    velvet: !!data.velvet, velvet_code: data.velvet_code ?? null, velvet_signs: data.velvet_signs ?? [], velvet_until: data.velvet_until ?? null,
    story: data.story ?? null, audio_url: data.audio_url ?? null, flaws: cleanFlaws(data.flaws), ...((data as { tale?: unknown }).tale !== undefined && { tale: cleanTale((data as { tale?: unknown }).tale) }), i18n: data.i18n ?? { lang: "en" },
  };
  const st = await getSettings(), book = role === "admin" && st.features.supplierBook !== false;
  const [src, sup] = book ? await Promise.all([supabase.from("piece_sources" as never).select("supplier_id, cost, currency, bought_on, note, docs").eq("product_id", id).maybeSingle(), supabase.from("suppliers" as never).select("id, name").order("name")]) : [null, null], from = src?.data as unknown as Source | null;
  return (
    <>
      <Link href="/admin/products" className="mb-5 inline-flex h-11 items-center gap-2 rounded-full border border-black/10 px-4 text-sm text-black/70 hover:bg-black/[0.04] hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5"><span aria-hidden className="text-base">←</span> {d.products.title}</Link>
      <PageHead title={data.title} lead={d.products.editTitle} />
      <div className="mb-5"><PieceTools piece={initial} signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))} /></div>
      {st.features.pieceSteps !== false && <div className="mb-5"><PieceStepsStrip piece={{ id: data.id, title: data.title, image: data.images?.[0] ?? null, status: data.status, created_at: data.created_at, measurements: data.measurements, photos: data.images?.length ?? 0 }} /></div>}
      <ProductEditor eurRate={st.fx.eur_pln} categories={(await getCategories()).map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) + (c.visible ? "" : " · —") }))} d={d} initial={initial} signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))} />
      {book && <div className="mt-6"><PieceSourceCard id={id} eur={st.fx.eur_pln} price={initial.sale_price ?? initial.price} suppliers={(sup?.data ?? []) as unknown as { id: string; name: string }[]} initial={from ? { ...from, cost: from.cost == null ? null : Number(from.cost), docs: cleanDocs(from.docs) } : NO_SOURCE} /></div>}
    </>
  );
}
