import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ElementClub, SolarReturn } from "@/components/lab/LabAccount";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export default async function ClubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.club) notFound();
  const [t, { signs }] = await Promise.all([getTranslations("Lab.club"), signNames()]);
  return (
    <div className="space-y-8">
      <div>
        <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
        <h1 className="mt-3 font-display text-4xl leading-none md:text-5xl">{t("title")}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{t("lead")}</p>
      </div>
      <ElementClub />
      {settings.lab.birthday && <SolarReturn signs={signs} shop={settings.shopEnabled} />}
    </div>
  );
}
