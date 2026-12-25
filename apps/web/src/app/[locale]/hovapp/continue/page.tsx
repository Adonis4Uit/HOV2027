import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HandOff } from "@/components/mine/HandOff";
import { getSettings } from "@/lib/settings";

/** HOV app: the same room as on the site (switch: handOff). */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-continue");
  if (s.features.handOff === false) notFound();
  const t = await getTranslations("HandOff");
  return (
    <div>
      <header className="mb-8 text-center">
        <h1 className="font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-[0.95] text-balance">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-md text-[16px] leading-relaxed opacity-75">{t("lead")}</p>
      </header>
      <HandOff app />
    </div>
  );
}
