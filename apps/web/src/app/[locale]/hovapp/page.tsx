import { setRequestLocale } from "next-intl/server";
import { TodayView, type TodaySky } from "@/components/hovapp/TodayView";
import { skyNow, venusNow, weekAhead } from "@/lib/sky";

export const revalidate = 1800;

/** HOV app › Today. The sky is computed here (every half hour); everything personal is read in the browser. */
export default async function AppToday({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const s = skyNow(now);
  const moon = s.planets.find((p) => p.body === "Moon")!;
  const v = venusNow(now);
  const sky: TodaySky = {
    at: now.toISOString(),
    moon: { sign: moon.sign, angle: s.moon.angle, illumination: s.moon.illumination, step: s.moon.step },
    venus: { sign: v.sign, degree: v.degree, retro: v.retro, next: v.next ? { date: v.next.date, sign: v.next.sign } : null },
    events: weekAhead(now, 21).map((e) => ({ kind: e.kind, date: e.date, body: e.body, sign: e.sign })),
  };
  return <TodayView sky={sky} />;
}
