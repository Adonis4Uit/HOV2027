import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Closet } from "@/components/closet/Closet";
import { signNames } from "@/lib/i18n-helpers";
import { venusNow } from "@/lib/sky";

export const revalidate = 3600;

/** HOV app › My wardrobe: the same as Account › My wardrobe. */
export default async function AppCloset({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  if ((await getSettings("app-closet")).features.closet === false) notFound();
  const [t, { signsIn }] = await Promise.all([getTranslations("Closet"), signNames()]);
  return (
    <div>
      <header className="mb-7 text-center"><h1 className="font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-[0.95]">{t("title")}</h1><p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed opacity-70">{t("lead")}</p></header>
      <Closet sky={venusNow().sign} signsIn={signsIn} app />
    </div>
  );
}
