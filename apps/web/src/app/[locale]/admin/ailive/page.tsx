import { setRequestLocale } from "next-intl/server";
import { AiLive } from "@/components/admin/AiLive";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { LIVE_TEXT } from "@/lib/ai-live";
import { gl } from "@/lib/gen";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Admin › AI at work: opened from the strip of the overview (only there while the AI is working) and from the search. */
export default async function AdminAiLive({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("reports")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings(), t = LIVE_TEXT[locale as "it"] ?? LIVE_TEXT.en;
  const titles = Object.fromEntries(Object.entries(s.gen.products).map(([k, p]) => [k, gl(p.title, locale) || k]));
  return <><PageHead title={t.title} lead={t.lead} /><AiLive g={s.gen} locale={locale} titles={titles} /></>;
}
