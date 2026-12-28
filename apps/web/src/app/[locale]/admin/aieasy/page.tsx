import { setRequestLocale } from "next-intl/server";
import { AiEasy } from "@/components/admin/AiEasy";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Tutta l'IA in parole semplici: cosa funziona adesso, quale modello scrive ogni report, le chiavi e il terminale con tutti i lavori, anche dal vivo. Le stesse impostazioni delle pagine avanzate.",
  en: "All the AI in plain words: what works now, which model writes each report, the keys and the terminal with every job, live too. The same settings as the advanced pages.",
  pl: "Całe AI prostymi słowami: co działa teraz, który model pisze każdy raport, klucze i terminal ze wszystkimi zadaniami, także na żywo. Te same ustawienia co na stronach zaawansowanych.",
};

/** Admin › AI made simple: the beginner dashboard of every AI setting, with the live terminal of every job. */
export default async function AdminAiEasy({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string; o?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("aieasy")) return <NoAccess text={d.common.noAccess} />;
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).aieasy ?? "AI made simple"} lead={LEAD[locale] ?? LEAD.en} />
      <AiEasy gen={s.genSaved} ai={s.ai} startTab={sp.tab} startOrder={sp.o} />
    </>
  );
}
