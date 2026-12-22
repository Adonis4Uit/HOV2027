import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { MyCalendar } from "@/components/account/MyCalendar";
import { myDays, myEvents, sayEvent, warsawDay, type Me, type Say } from "@/lib/my-calendar";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export default async function CalendarPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings()).features.myCalendar === false) notFound();
  const { supabase, user, profile } = await getSession();
  if (!user) return null;
  const today = warsawDay(new Date());
  const q = (await searchParams).m ?? "";
  const cur = /^20\d{2}-(0[1-9]|1[0-2])$/.test(q) ? q : today.slice(0, 7);
  const [y, m] = cur.split("-").map(Number) as [number, number];
  const [t, ts, tb, tr] = await Promise.all([getTranslations("MyCalendar"), getTranslations("SignsIn"), getTranslations("Astrology.bodies"), getTranslations("MyTransits")]);
  const say = { t, sign: ts, body: tb, tr } as unknown as Say;
  const me = (profile ?? {}) as Me;
  // Two hours early: the first night of the month in Warsaw belongs to it.
  const events = await myEvents(supabase, user.id, me, new Date(Date.UTC(y, m - 1, 1) - 7_200_000), new Date(Date.UTC(y, m, 1)));
  const { days, first } = myDays(me.birth_date, y, m - 1);
  const ym = (d: Date) => d.toISOString().slice(0, 7);
  return <MyCalendar key={cur} days={days} first={first} today={today} month={cur} prev={ym(new Date(Date.UTC(y, m - 2, 1)))} next={ym(new Date(Date.UTC(y, m, 1)))} hasBirth={!!me.birth_date} events={events.filter((e) => e.day.startsWith(cur)).map((e) => ({ day: e.day, at: e.at, k: e.k, ...sayEvent(e, say) }))} />;
}
