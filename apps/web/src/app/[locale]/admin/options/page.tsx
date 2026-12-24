import { setRequestLocale } from "next-intl/server";
import { FeaturesEditor } from "@/components/admin/FeaturesEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Wszystko, co można włączyć lub wyłączyć, w jednym miejscu i według tematu. Wyszukiwarka znajduje też ustawienia w innych częściach panelu.",
  en: "Everything that can be switched on or off, in one place and by subject. The search also finds the settings in the other parts of the dashboard.",
  it: "Tutto ciò che si accende o si spegne, in un posto solo e per argomento. La ricerca trova anche le impostazioni nelle altre parti della Dashboard.",
};

/** Admin › Options (owner, 24/12/2026): the switches of the house by subject, with one search. */
export default async function AdminOptions({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("options")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).options ?? "Options"} lead={LEAD[locale] ?? LEAD.en} />
      <FeaturesEditor initial={(await getSettings()).features} />
    </>
  );
}
