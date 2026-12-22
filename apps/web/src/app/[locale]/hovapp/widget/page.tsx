import { setRequestLocale } from "next-intl/server";
import { WidgetView } from "@/components/hovapp/WidgetView";
import { skyNow, venusNow } from "@/lib/sky";

export const revalidate = 1800;

/** HOV app › «Your Venus today» in one glance, for the home-screen shortcut. */
export default async function AppWidget({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const s = skyNow(now);
  const moon = s.planets.find((p) => p.body === "Moon")!;
  const v = venusNow(now);
  return <WidgetView at={now.toISOString()} venus={v.sign} degree={v.degree} moon={{ sign: moon.sign, step: s.moon.step, angle: s.moon.angle }} />;
}
