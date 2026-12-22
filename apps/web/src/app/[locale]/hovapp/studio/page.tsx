import type { Sign } from "@hov/astro/zodiac";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { Studio } from "@/components/hovapp/extras/Studio";
import { skyNow } from "@/lib/sky";

export const revalidate = 1800;

/** HOV APP › Studio: Story cards and the wallpaper of the day. */
export default async function AppStudio({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.studio");
  const now = new Date();
  const sky = skyNow(now);
  const signOf = (b: string) => sky.planets.find((p) => p.body === b)!.sign as Sign;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now);
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <Studio at={now.toISOString()} venus={signOf("Venus")} sun={signOf("Sun")} moonSign={signOf("Moon")} moonStep={sky.moon.step} today={today} />
    </div>
  );
}
