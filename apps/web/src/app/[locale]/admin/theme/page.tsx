import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ThemeManager } from "@/components/admin/ThemeManager";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Sei skin complete per il sito, ognuna con il modo chiaro e il modo scuro. Scegline una, poi cambia qualsiasi colore: vale per tutti i visitatori.",
  en: "Six complete skins for the site, each with a light and a dark mode. Pick one, then change any colour: it applies to every visitor.",
  pl: "Sześć pełnych skórek strony, każda z trybem jasnym i ciemnym. Wybierz jedną, potem zmień dowolny kolor: dotyczy wszystkich odwiedzających.",
};

export default async function AdminTheme({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("theme")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.nav.theme ?? "Theme Site"} lead={LEAD[locale] ?? LEAD.en} />
      <ThemeManager initial={s.siteTheme} />
    </>
  );
}
