import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArcHub } from "@/components/arcstyle/ArcHub";
import { arcWall } from "@/lib/arc-style";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

/** The same page as /matrix/style, inside the HOV APP. */
export default async function AppArcHub({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-arc-style");
  if (!pageOn("/hovapp/arc-style", s.features, s.placeOff)) notFound();
  return <ArcHub wall={await arcWall(pickLang(locale))} payment={s.payment} app />;
}
