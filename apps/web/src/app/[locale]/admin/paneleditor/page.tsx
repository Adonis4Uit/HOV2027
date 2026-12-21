import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PanelEditor } from "@/components/admin/PanelEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getAdminNav } from "@/lib/admin-nav-server";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Menu panelu po Twojemu: przesuwaj pozycje, twórz grupy, zmieniaj nazwy i ikony, ukrywaj to, czego nie używasz. Tylko dla siebie albo dla wszystkich.",
  en: "The dashboard menu your way: move the entries, make groups, change names and icons, hide what you don't use. Only for you or for everyone.",
  it: "Il menu del pannello come vuoi tu: sposta le voci, crea gruppi, cambia nomi e icone, nascondi quello che non usi. Solo per te o per tutti.",
};

export default async function PanelEditorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("paneleditor")) return <NoAccess text={d.common.noAccess} />;
  const n = await getAdminNav();
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).paneleditor ?? "Admin Panel Editor"} lead={LEAD[locale] ?? LEAD.en} />
      <PanelEditor lang={locale} sections={n.sections} nav={n.names} shared={n.shared} mine={n.mine} />
    </>
  );
}
