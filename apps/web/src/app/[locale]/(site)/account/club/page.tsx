import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ElementClub, SolarReturn } from "@/components/lab/LabAccount";
import { PointGift } from "@/components/mine/PointGift";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

export default async function ClubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.club) notFound();
  const { signs } = await signNames();
  return (
    <div className="space-y-8">
      <ElementClub gifts={settings.features.clubGifts === false ? undefined : settings.clubGifts} />
      <PointGift />
      {settings.lab.birthday && <SolarReturn signs={signs} shop={settings.shopEnabled} />}
    </div>
  );
}
