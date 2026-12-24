import { setRequestLocale } from "next-intl/server";
import { ExtrasAdmin } from "@/components/admin/ExtrasAdmin";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings, savedFeatures } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  pl: "Funkcje dodatkowe: ile są używane, test A/B strony głównej, aukcje, look tygodnia, kalendarz redakcyjny i wszystkie ustawienia (z przyciskiem powrotu do domyślnych).",
  en: "The extra features: how much they are used, the home page A/B test, auctions, look of the week, the editorial calendar and every setting (with a back-to-default button).",
  it: "Le funzioni extra: quanto vengono usate, il test A/B della home, le aste, il look della settimana, il calendario editoriale e tutte le impostazioni (con il tasto per tornare ai predefiniti).",
};
const TITLE: Record<string, string> = { pl: "Dodatki", en: "Extras", it: "Extra" };

export default async function AdminExtras({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("extras")) return <NoAccess text={d.common.noAccess} />;
  const settings = await getSettings();
  return (
    <>
      <PageHead title={TITLE[locale] ?? TITLE.en!} lead={LEAD[locale] ?? LEAD.en} />
      <ExtrasAdmin initial={settings.extras} features={await savedFeatures()} />
    </>
  );
}
