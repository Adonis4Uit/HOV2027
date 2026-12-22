import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { VenusTraitsEditor } from "@/components/admin/VenusTraitsEditor";
import { getAdmin } from "@/lib/admin";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  it: "Colori, fantasie, abbinamenti, tessuti e silhouette dei 12 segni. Quello che salvi qui cambia ovunque: pagine delle Veneri, passaporto, negozio, HOV APP, scanner e report.",
  en: "Colours, patterns, mixes, fabrics and silhouette of the 12 signs. What you save here changes everywhere: Venus pages, passport, shop, HOV APP, scanner and reports.",
  pl: "Kolory, wzory, połączenia, tkaniny i sylwetka 12 znaków. To, co zapiszesz, zmienia się wszędzie: strony Wenus, paszport, sklep, HOV APP, skaner i raporty.",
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
