import { SIGNS } from "@hov/astro/zodiac";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TagStudio } from "@/components/admin/TagStudio";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import type { PieceI18n } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = { pl: ["Metki z kodem QR", "Do wydrukowania, wycięcia i przywiązania do ubrania. Kod otwiera stronę rzeczy w telefonie.", "Rzeczy"], en: ["Tags with a QR code", "To print, cut out and tie to the garment. The code opens the page of the piece on the phone.", "Pieces"], it: ["Cartellini con il QR", "Da stampare, ritagliare e legare al capo. Il codice apre la sua pagina sul telefono.", "Capi"] };

/** Admin › Pieces › Tags (G11, switch «pieceTags»). */
export default async function AdminTags({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings(), t = T[locale] ?? T.en!;
  if (!allowed("products") || s.features.pieceTags === false) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("slug, title, size, price, price_eur, sale_price, maker, fabric, note, images, venus, i18n, status").neq("status", "sold").order("created_at", { ascending: false }).limit(1000);
  const names = Object.fromEntries(await Promise.all((["pl", "en", "it"] as const).map(async (l) => { const ts = await getTranslations({ locale: l, namespace: "Signs" }); return [l, Object.fromEntries(SIGNS.map((x) => [x, ts(x)]))]; }))) as Record<"pl" | "en" | "it", Record<string, string>>;
  return (
    <>
      <PageHead title={t[0]} lead={t[1]} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} />
      <TagStudio signNames={names} pieces={(data ?? []).map((r) => ({ ...r, price: Number(r.price), price_eur: r.price_eur == null ? null : Number(r.price_eur), i18n: r.i18n as PieceI18n | null }))} />
    </>
  );
}
