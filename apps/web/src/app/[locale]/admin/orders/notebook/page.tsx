import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ShopNotebook } from "@/components/admin/ShopNotebook";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
const T: Record<string, string[]> = { pl: ["Notatnik sklepu", "Każdy dzień w trzech zdaniach, zapisuje się sam. Możesz dopisać swoje.", "Zamówienia"], en: ["The notebook of the shop", "Every day in three sentences, written by itself. You can add your own.", "Orders"], it: ["Il quaderno del negozio", "Ogni giorno in tre frasi, si scrive da solo. Puoi aggiungere la tua.", "Ordini"] };
/** Admin › orders/notebook (N102, block H). */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { d, allowed } = await getAdmin(), t = T[locale] ?? T.en!;
  if (!allowed("orders") || (await getSettings()).features.shopNotebook === false) return <NoAccess text={d.common.noAccess} />;
  return <><PageHead title={t[0]!} lead={t[1]!} action={<Link href="/admin/orders" className={btnGhost}>{t[2]}</Link>} /><ShopNotebook /></>;
}
