import { setRequestLocale } from "next-intl/server";
import { InboxCentre } from "@/components/admin/InboxCentre";
import { LeftMessages } from "@/components/admin/LeftMessages";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { loadInbox } from "@/lib/admin-inbox";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Zamówienia, prośby, pytania ze stron, raporty z problemem i błędy strony w jednej liście. Każda osoba z zespołu ma własne «widziane».",
  en: "Orders, requests, questions from the pages, reports with a problem and errors of the site in one list. Each person of the team has their own «seen».",
  it: "Ordini, richieste, domande dalle pagine, report con un problema ed errori del sito in una sola lista. Ogni persona del team ha i suoi «già visto».",
};

/** Admin › Notice centre. */
export default async function AdminInbox({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, d, allowed } = await getAdmin();
  if (!allowed("inbox") || !user) return <NoAccess text={d.common.noAccess} />;
  return <><PageHead title={(d.nav as Record<string, string>).inbox ?? "Notices"} lead={LEAD[locale] ?? LEAD.en ?? ""} /><LeftMessages learn={(await getSettings()).features.replyMemory !== false} /><InboxCentre {...await loadInbox(supabase, user.id)} /></>;
}
