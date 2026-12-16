import { setRequestLocale } from "next-intl/server";
import { HelpManager } from "@/components/admin/HelpManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getHelp } from "@/lib/help-server";

export const dynamic = "force-dynamic";
const TITLE: Record<string, string> = { pl: "Centrum pomocy", en: "Help centre", it: "Centro assistenza" };
const LEAD: Record<string, string> = {
  pl: "Pytania i odpowiedzi strony /help w grupach, po polsku, angielsku i włosku. Każde pytanie można ukryć, przenieść lub usunąć. Google dostaje je jako dane FAQ.",
  en: "The questions and answers of /help in groups, in Polish, English and Italian. Each question can be hidden, moved or deleted. Google receives them as FAQ data.",
  it: "Le domande e risposte di /help a gruppi, in polacco, inglese e italiano. Ogni domanda si può nascondere, spostare o eliminare. Google le riceve come dati FAQ.",
};

export default async function AdminHelp({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("help")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={TITLE[locale] ?? "Help centre"} lead={LEAD[locale] ?? LEAD.en ?? ""} />
      <HelpManager initial={await getHelp()} />
    </>
  );
}
