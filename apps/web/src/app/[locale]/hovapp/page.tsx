import { getFormatter, setRequestLocale } from "next-intl/server";
import { TodayView, type TodaySky } from "@/components/hovapp/TodayView";
import { skyWords } from "@/components/oracle/SkySentence";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { weekList } from "@/lib/week-question";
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
  const [set, fmt] = await Promise.all([getSettings("app"), getFormatter()]), w = weekList(set.weekQuestions, locale, fmt, 1)[0]!;
  const line = set.sections.astrology && pageOn("/hovapp/line", set.features, set.placeOff) ? await skyWords() : null;
  return <TodayView sky={sky} line={line && { words: line.words, because: line.because }} question={set.sections.community && pageOn("/hovapp/question", set.features, set.placeOff) ? { q: w.q, dates: w.dates } : null} />;
}
