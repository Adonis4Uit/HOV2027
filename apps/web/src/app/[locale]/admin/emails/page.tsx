import { setRequestLocale } from "next-intl/server";
import { EmailsManager } from "@/components/admin/EmailsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

const LEAD: Record<string, string> = {
  pl: "Szablony e-maili domu: podgląd w każdym języku, kod HTML do skopiowania i instrukcja, gdzie go wkleić.",
  en: "The house e-mail templates: preview in every language, HTML code to copy and where to paste it.",
  it: "I modelli email della casa: anteprima in ogni lingua, codice HTML da copiare e dove incollarlo.",
};

export default async function AdminEmails({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("emails")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={d.nav.emails} lead={LEAD[locale] ?? LEAD.en} />
      <EmailsManager />
    </>
  );
}
