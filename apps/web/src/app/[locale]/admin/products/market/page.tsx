import { setRequestLocale } from "next-intl/server";
import { MarketCalc } from "@/components/admin/MarketCalc";
import { MarketMode, type MarketPiece, type MarketSale } from "@/components/admin/MarketMode";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { fromRow, withSale } from "@/lib/catalog";
import { eurOf } from "@/lib/money";
import { localizePiece, PIECE_LANGS, type PieceI18n } from "@/lib/piece-i18n";
import { pieceKeys } from "@/lib/piece-words";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = { pl: ["Tryb targowy", "Sprzedajesz na żywo? Zeskanuj metkę, wpisz cenę i gotowe: rzecz od razu znika ze strony.", "Wszystkie rzeczy"], en: ["Market mode", "Selling in person? Read the label, write the price and that is it: the piece leaves the site at once.", "All pieces"], it: ["Modalità mercatino", "Vendi di persona? Leggi l'etichetta, scrivi il prezzo e basta: il capo sparisce subito dal sito.", "Tutti i capi"] };

export default async function AdminMarket({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings();
  if (!allowed("products") || !allowed("orders") || s.features.marketMode === false) return <NoAccess text={d.common.noAccess} />;
  const t = T[locale] ?? T.en!, day = new Date(`${new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date())}T00:00:00+01:00`);
  const [{ data: rows }, { data: orders }, { data: src }] = await Promise.all([
    supabase.from("products").select("*").neq("status", "draft").order("sort").order("created_at", { ascending: false }).limit(2000),
    supabase.from("orders").select("id, number, total, currency, status, admin_notes, created_at, order_items(title)").eq("shipping_method", "market").gte("created_at", day.toISOString()).order("created_at", { ascending: false }).limit(200),
    // Only administrators may read what a piece has cost: for the others the field stays empty.
    supabase.from("piece_sources" as never).select("cost, currency").not("cost", "is", null).limit(1000),
  ]);
  const costs = ((src ?? []) as unknown as { cost: number; currency: string }[]).map((x) => (x.currency === "EUR" ? x.cost * s.fx.eur_pln : Number(x.cost))), avg = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0);
  const pieces: MarketPiece[] = (rows ?? []).map((r) => {
    const base = fromRow(r as never), p = withSale({ ...base, priceEur: eurOf(base.price, base.priceEur, s.fx.eur_pln) }, s.fx.eur_pln), i18n = r.i18n as PieceI18n | null;
    return { id: r.id, slug: r.slug, title: localizePiece(p, locale).title, words: PIECE_LANGS.map((l) => i18n?.[l]?.title ?? "").join(" ") + ` ${pieceKeys(p)}`, image: p.images?.[0] ?? null, size: p.size, price: p.price, priceEur: p.priceEur, was: p.onSale ? (p.was ?? null) : null, status: p.status ?? "available" };
  });
  const sales: MarketSale[] = (orders ?? []).map((o) => ({ id: o.id, number: Number(o.number), title: (o.order_items as { title: string }[]).map((i) => i.title).join(", "), total: Number(o.total), currency: o.currency as "PLN" | "EUR", method: String(o.admin_notes ?? "other"), at: o.created_at, undone: o.status === "cancelled" || o.status === "refunded" }));
  return (
    <>
      <PageHead title={t[0]} lead={t[1]} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} />
      <MarketMode pieces={pieces} sales={sales} />
      {s.features.marketCalc !== false && <div className="mt-8"><MarketCalc price={avg(pieces.filter((p) => p.status === "available").map((p) => p.price))} cost={avg(costs)} /></div>}
    </>
  );
}
