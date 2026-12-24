import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { MemberLookCard } from "@/components/admin/MemberLookCard";
import { ThemeManager } from "@/components/admin/ThemeManager";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Quattordici skin complete per il sito, ognuna con il modo chiaro e il modo scuro; le ultime cinque hanno anche uno sfondo fotografico e le icone coordinate. Scegline una, poi cambia qualsiasi colore: vale per tutti i visitatori.",
  en: "Fourteen complete skins for the site, each with a light and a dark mode; the last five also have a photographic background and matching icons. Pick one, then change any colour: it applies to every visitor.",
  pl: "Czternaście pełnych skórek strony, każda z trybem jasnym i ciemnym; pięć ostatnich ma też fotograficzne tło i pasujące ikony. Wybierz jedną, potem zmień dowolny kolor: dotyczy wszystkich odwiedzających.",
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
      <ThemeManager initial={s.siteTheme} icons={s.bottomIconSet} />
      <MemberLookCard initial={s.memberLook} />
    </>
  );
}
