import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { classicPatches, classicWith, tarotFaces } from "@/lib/brain/tarot-read";
import { DeskCard } from "@/components/tarot/DeskCard";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppDeskCard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-desk-card");
  if (!pageOn("/hovapp/desk-card", s.features, s.placeOff)) notFound();
  const lang = pickLang(locale), [cp, faces] = await Promise.all([classicPatches(), tarotFaces("classic", "venus", lang)]), names = faces.map((x) => x.name), texts = faces.map((x) => classicWith(x.n, lang, cp[String(x.n)]).tip);
  return <SiteDeck><DeskCard app texts={texts} names={names} /></SiteDeck>;
}
