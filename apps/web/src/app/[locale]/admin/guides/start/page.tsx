import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { StartManual } from "@/components/admin/StartManual";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getAdmin } from "@/lib/admin";
import { desksOf } from "@/lib/team";
import type { StartRole } from "@/lib/start-manual";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const T: Record<string, string[]> = { pl: ["Pierwsze pół godziny", "Dla nowej osoby w zespole: pięć kroków do swojej pracy.", "Przewodniki"], en: ["The first half hour", "For somebody new in the team: five steps into the work.", "Guides"], it: ["La prima mezz'ora", "Per chi è appena arrivato nel team: cinque passi dentro il lavoro.", "Guide"] };
/** Admin › guides/start (N102, block H). */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { d, allowed } = await getAdmin(), t = T[locale] ?? T.en!;
  if (!allowed("guides") || (await getSettings()).features.startManual === false) return <NoAccess text={d.common.noAccess} />;
  const { profile } = await getSession(), mine: StartRole[] = [...desksOf(profile), ...(profile?.role === "admin" ? ["admin" as const] : [])];
  return <><PageHead title={t[0]!} lead={t[1]!} action={<Link href="/admin/guides" className={btnGhost}>{t[2]}</Link>} /><StartManual mine={mine} /></>;
}
