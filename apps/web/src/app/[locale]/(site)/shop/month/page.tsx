import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MonthStory } from "@/components/shop/MonthStory";
import { NextPages } from "@/components/ui/NextPages";
import { sayL3 } from "@/lib/l3";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { abs } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string }> };
const pick = async (m?: string) => { const { now, past } = (await getSettings()).pieceMonth; return { one: (m && past.find((x) => x.id === m)) || now, now, past }; };
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const { locale } = await params, { one } = await pick((await searchParams).m);
  return one ? pageMeta(`${sayL3(one.title, locale)} · House of Venus`, sayL3(one.lead, locale), locale, one.cover ? { image: abs(one.cover) } : undefined) : {};
}
export const dynamic = "force-dynamic";
/** H41: the piece of the month, told in full. The months that are over stay at ?m=YYYY-MM. */
export default async function MonthPage({ params, searchParams }: P) {
  const { locale } = await params; setRequestLocale(locale);
  const s = await getSettings("shop-month"), { one, now, past } = await pick((await searchParams).m);
  if (!one || !s.shopEnabled || !pageOn("/shop/month", s.features, s.placeOff)) notFound();
  return <><MonthStory m={one} past={[...(now && now.id !== one.id ? [now] : []), ...past.filter((x) => x.id !== one.id)]} /><NextPages page="pieceMonth" here="/shop/month" /></>;
}
