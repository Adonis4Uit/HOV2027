import { setRequestLocale } from "next-intl/server";
import { ManyPieces } from "@/components/admin/many/ManyPieces";
import { ManyWords } from "@/components/admin/many/ManyWords";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { pieceKeys } from "@/lib/piece-words";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Wiele naraz", lead: "Jedna zmiana dla wielu rzeczy, tekstów albo kart. Najpierw widzisz wynik, potem zapisujesz.", tabs: { pieces: "Rzeczy", texts: "Teksty strony", cards: "Teksty kart" } },
  en: { title: "Many at once", lead: "One change for many pieces, texts or cards. You see the result first, then you save.", tabs: { pieces: "Pieces", texts: "Texts of the site", cards: "Texts of the cards" } },
  it: { title: "Molti insieme", lead: "Una modifica sola per molti capi, testi o carte. Prima vedi il risultato, poi salvi.", tabs: { pieces: "Capi", texts: "Testi del sito", cards: "Testi delle carte" } },
};
/** Admin, Many at once (N90, F8). */
export default async function AdminMany({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ t?: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(); if (!allowed("many")) return <NoAccess text={d.common.noAccess} />;
  const q = (await searchParams).t, tab = q === "texts" || q === "cards" ? q : "pieces", t = T[locale as "it"] ?? T.en;
  const [{ data }, cats] = tab === "pieces" ? await Promise.all([supabase.from("products").select("*").order("sort").order("created_at", { ascending: false }), getCategories()]) : [{ data: [] }, []];
  const list = cats.map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) }));
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <nav aria-label={t.title} className="mb-6 flex flex-wrap gap-2">{(["pieces", "texts", "cards"] as const).map((k) => <Link key={k} href={k === "pieces" ? "/admin/many" : `/admin/many?t=${k}`} aria-current={k === tab ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px]", k === tab ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/15 dark:border-white/20")}>{t.tabs[k]}</Link>)}</nav>
      {tab === "pieces" ? <ManyPieces categories={list} status={d.status} rows={(data ?? []).map((r) => ({ id: r.id, title: r.title, image: r.images?.[0] ?? null, keys: pieceKeys({ ...r, venus: r.venus ?? [] } as never, list.find((c) => c.slug === r.category)?.label), price: Number(r.price), sale: r.sale_price === null ? null : Number(r.sale_price), status: r.status, category: r.category ?? "", size: r.size ?? "", is_new: !!r.is_new }))} /> : <ManyWords key={tab} kind={tab} />}
    </>
  );
}
