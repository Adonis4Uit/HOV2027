import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseStory } from "@/components/journal/HouseStories";
import { BackLink } from "@/components/ui/BackLink";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { HOUSES } from "@/lib/why";

export const generateStaticParams = () => [];
export const revalidate = 3600;
export default async function AppHouse({ params }: { params: Promise<{ locale: string; house: string }> }) {
  const { locale, house } = await params, k = HOUSES.find((x) => x === house);
  if (!k) notFound();
  setRequestLocale(locale);
  const s = await getSettings("app-houses");
  if (!s.sections.journal || !pageOn("/hovapp/houses", s.features, s.placeOff)) notFound();
  const t = await getTranslations("HouseStories");
  return <div><div className="mb-6"><BackLink href="/hovapp/houses">{t("all")}</BackLink></div><HouseStory locale={locale} k={k} app shop={false} /></div>;
}
