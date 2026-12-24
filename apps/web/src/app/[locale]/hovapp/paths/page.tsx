import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PathRoom } from "@/components/journal/PathRoom";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pathsFor } from "@/lib/reading-paths";

export const revalidate = 3600;
export default async function AppPaths({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-paths");
  if (!s.sections.journal || !pageOn("/hovapp/paths", s.features, s.placeOff)) notFound();
  const [t, paths] = await Promise.all([getTranslations("ReadingPaths"), pathsFor(s.readingPaths, locale)]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <PathRoom paths={paths} app />
    </div>
  );
}
