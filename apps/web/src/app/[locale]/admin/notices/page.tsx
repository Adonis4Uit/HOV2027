import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { NoticesManager } from "@/components/admin/NoticesManager";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "I riquadri leggeri che dicono cosa è appena successo (salvato, email inviata, aggiunto alla borsa…), sul sito e nel pannello. Scegli aspetto e posizione, scrivi i testi, accendi o spegni ciascuno.",
  en: "The light cards that say what just happened (saved, e-mail sent, added to the bag…), on the site and in the dashboard. Choose look and position, write the texts, switch each one on or off.",
  pl: "Lekkie okienka, które mówią, co się właśnie stało (zapisano, e-mail wysłany, dodano do torby…), na stronie i w panelu. Wybierz wygląd i miejsce, napisz teksty, włącz lub wyłącz każde z nich.",
};

export default async function AdminNotices({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("notices")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={d.nav.notices ?? "Pop-up notices"} lead={LEAD[locale] ?? LEAD.en} />
      <NoticesManager initial={(await getSettings()).notices} />
    </>
  );
}
