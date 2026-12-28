import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { BookAdmin } from "@/components/admin/BookAdmin";
import { PriceBook } from "@/components/admin/PriceBook";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Jeden cennik czytań", lead: "Darmowe, poziomy, kredyty, Twoje odczyty i raporty w jednym miejscu.", back: "Astro, Num, Matrix & Tarot" },
  en: { title: "One price list of the readings", lead: "Free ones, levels, credits, your own readings and the reports in one place.", back: "Astro, Num, Matrix & Tarot" },
  it: { title: "Listino unico delle letture", lead: "Gratis, livelli, crediti, le tue letture e i report in un solo posto.", back: "Astro, Num, Matrix & Tarot" },
};
/** Admin › Astro › One price list (idea E15). */
export default async function AdminReadingPrices({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("settings")) return <NoAccess text={d.common.noAccess} />;
  const t = T[(locale in T ? locale : "en") as "en"], s = await getSettings();
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<Link href="/admin/astro" className={btnGhost}><Icon name="arrow" className="h-4 w-4 rotate-180" /> {t.back}</Link>} />
      <PriceBook plans={s.appPlansSaved} hand={s.readingPrices} gen={s.genSaved} rate={s.fx.eur_pln} names={d.readings.kinds} />
      <div className="mt-6"><BookAdmin cfg={s.book} rate={s.fx.eur_pln} /></div>
    </>
  );
}
