import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { VenusTraitsEditor } from "@/components/admin/VenusTraitsEditor";
import { getAdmin } from "@/lib/admin";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  it: "I colori e i tessuti dei 12 segni, in modelli fra cui scegliere e da mescolare. Quello che salvi cambia ovunque: pagine delle Veneri, scheda di stile, passaporto, negozio, 3D, HOV APP, scanner e report.",
  en: "The colours and fabrics of the 12 signs, in models to choose from and to mix. What you save changes everywhere: Venus pages, style sheet, passport, shop, 3D, HOV APP, scanner and reports.",
  pl: "Kolory i tkaniny 12 znaków w modelach, które można wybierać i mieszać. To, co zapiszesz, zmienia się wszędzie: strony Wenus, karta stylu, paszport, sklep, 3D, HOV APP, skaner i raporty.",
};

/** Admin › Venus features: the editor of palettes and fabrics of the signs (setting venus_traits). */
export default async function AdminVenusTraits({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("venustraits")) return <NoAccess text={d.common.noAccess} />;
  const [s, { signs }] = await Promise.all([getSettings(), signNames()]);
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).venustraits ?? "Venus features"} lead={LEAD[locale] ?? LEAD.en} />
      <VenusTraitsEditor initial={s.venusTraits} signs={signs} />
    </>
  );
}
