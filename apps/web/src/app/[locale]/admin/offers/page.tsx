import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { OffersBoard } from "@/components/admin/OffersBoard";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = { pl: ["Propozycje", "Ceny proponowane przez klientki i rozmiary, o które proszą.", "Rzeczy"], en: ["Offers", "The prices proposed by the clients and the sizes they ask for.", "Pieces"], it: ["Proposte", "I prezzi proposti dalle clienti e le taglie che chiedono.", "Capi"] };
/** Admin › Pieces › Offers (H36, H39). */
export default async function AdminOffers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { d, allowed } = await getAdmin(), s = await getSettings(), t = T[locale] ?? T.en!, tab = (await searchParams).tab;
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  return <><PageHead title={t[0]} lead={t[1]} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} /><OffersBoard rules={s.offers} tab={tab === "sizes" ? 1 : tab === "rules" ? 2 : 0} on={[s.features.pieceOffer !== false, s.features.sizeWish !== false]} /></>;
}
