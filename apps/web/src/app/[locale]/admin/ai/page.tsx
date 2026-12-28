import { setRequestLocale } from "next-intl/server";
import { AiManager } from "@/components/admin/AiManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getAiCalls } from "@/lib/ai-admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "La dashboard dell'intelligenza artificiale: modelli, fornitori e chiavi, strumenti che la usano, limiti e costi, prove e registro.",
  en: "The artificial intelligence dashboard: models, providers and keys, the tools that use it, limits and costs, tests and log.",
  pl: "Panel sztucznej inteligencji: modele, dostawcy i klucze, narzędzia, które z niej korzystają, limity i koszty, testy i dziennik.",
};

/** Admin › AI: everything the site and the HOV APP ask an AI to do. */
export default async function AdminAi({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  const tab = (await searchParams).tab;
  setRequestLocale(locale);
  const { d, allowed, supabase } = await getAdmin();
  if (!allowed("ai")) return <NoAccess text={d.common.noAccess} />;
  const [s, calls] = await Promise.all([getSettings(), getAiCalls(supabase)]);
  return (
    <>
      <PageHead title={d.nav.ai ?? "AI"} lead={LEAD[locale] ?? LEAD.en} />
      <AiManager initial={s.vision} aiInitial={s.ai} calls={calls} startTab={tab} genInitial={s.genSaved} deepInitial={s.deep} />
    </>
  );
}
