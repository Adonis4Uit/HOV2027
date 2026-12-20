import { setRequestLocale } from "next-intl/server";
import { GenManager } from "@/components/admin/GenManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "I report scritti dall’IA per i clienti (sito e app): prodotti, regole IA, ordini, problemi e stalli, recensioni, statistiche, prova. È la stessa pagina di AI Venus Mini › Generatori, a tutta pagina.",
  en: "The reports the AI writes for the clients (site and app): products, AI rules, orders, problems and stalls, reviews, stats, test. The same page as AI Venus Mini › Generators, full page.",
  pl: "Raporty pisane przez AI dla klientów (strona i aplikacja): produkty, zasady AI, zamówienia, problemy i zastoje, opinie, statystyki, test. Ta sama strona co AI Venus Mini › Generatory, na całą stronę.",
};

/** Admin › AI reports: the generators page on its own (also in Admin › AI › Generators). */
export default async function AdminReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("reports")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).reports ?? "AI reports"} lead={LEAD[locale] ?? LEAD.en} />
      <GenManager initial={s.gen} />
    </>
  );
}
