import { getTranslations, setRequestLocale } from "next-intl/server";
import { Rituals, type MoonEvent } from "@/components/hovapp/extras/Rituals";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { signNames } from "@/lib/i18n-helpers";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 3600;

/** HOV APP › Rituals: the next new and full moons with a wardrobe ritual for each. */
export default async function AppRituals({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, { signs }, { data }] = await Promise.all([
    getTranslations("Extras.rituals"),
    signNames(),
    createPublicClient().from("moon_events").select("at, kind, sign").gte("at", new Date(Date.now() - 2 * 86_400_000).toISOString()).order("at").limit(6),
  ]);
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} />
      <Rituals events={(data as MoonEvent[]) ?? []} signs={signs} />
    </div>
  );
}
