import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { WeeklyAudio, type WeekEvent } from "@/components/hovapp/extras/WeeklyAudio";
import { AppHoroThree } from "@/components/hovapp/AppHoroThree";
import { signNames } from "@/lib/i18n-helpers";
import { isoWeek } from "@/lib/extras";
import { getSettings } from "@/lib/settings";
import { skyNow, weekAhead } from "@/lib/sky";

export const revalidate = 3600;

/** HOV APP › The week to listen to. */
export default async function AppAudio({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, s] = await Promise.all([getTranslations("Extras.audio"), getSettings()]);
  const now = new Date();
  const sky = skyNow(now);
  const signOf = (b: string) => sky.planets.find((p) => p.body === b)!.sign;
  const events = weekAhead(now, 7) as WeekEvent[];
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <WeeklyAudio at={now.toISOString()} events={events} venusSign={signOf("Venus")} sunSign={signOf("Sun")} rate={s.extras.audioRate} week={isoWeek(now)} />
      <AppHoroThree signs={(await signNames()).signs} />
    </div>
  );
}
