import type { Sign } from "@hov/astro/zodiac";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyVenusRoom } from "@/components/account/MyVenusRoom";
import { Link } from "@/i18n/navigation";
import { myVenusData } from "@/lib/my-venus";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { oneSign } from "@/lib/venus-sheet";

/** Account › My Venus (owner, 24/12/2026; switch `myVenus`): from the chart saved in the profile. */
export default async function MyVenusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ profile }, s, t] = await Promise.all([getSession(), getSettings(), getTranslations("MyVenus")]);
  if (!pageOn("/account/venus", s.features, s.placeOff)) notFound();
  const chart = (profile?.chart ?? null) as Record<string, { sign: Sign; degree: number } | null> | null, sign = oneSign(chart?.venus?.sign ?? profile?.venus_sign ?? undefined);
  if (!sign) return (
    <div className="rounded-[26px] bg-[#160d14] p-7 text-[#F3E9DD] sm:p-12"><h2 className="font-display text-[clamp(2.2rem,7vw,3.6rem)] leading-[0.98]">{t("emptyT")}</h2><p className="mt-4 max-w-lg text-[17px] leading-relaxed text-white/80">{t("emptyX")}</p><Link href="/account/profile" className="mt-7 inline-flex min-h-12 items-center rounded-full bg-[#C9A46A] px-7 text-[16px] text-[#1A0A14]">{t("emptyC")}</Link></div>
  );
  return <MyVenusRoom data={await myVenusData(locale, sign)} me={{ sign, degree: chart?.venus?.degree ?? null, rising: chart?.ascendant?.sign ?? null, date: profile?.birth_date ?? "", time: profile?.birth_time ? String(profile.birth_time).slice(0, 5) : "", city: profile?.birth_city_id ? String(profile.birth_city_id) : "" }} />;
}
