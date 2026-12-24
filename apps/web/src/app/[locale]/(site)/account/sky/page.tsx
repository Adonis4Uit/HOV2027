import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SkyLine, type NatalChart } from "@/components/account/SkyLine";
import { cityById } from "@/lib/cities";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export default async function SkyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("acc-sky");
  if (s.features.skyLine === false) notFound();
  const { user, profile } = await getSession();
  if (!user) return null;
  const city = profile?.birth_city_id ? cityById(profile.birth_city_id) : null;
  return <SkyLine chart={(profile?.chart ?? null) as NatalChart | null} birth={(profile?.birth_date as string | null) ?? null} place={city ? { latitude: city.latitude, longitude: city.longitude } : null} together={s.sections.astrology !== false && s.features.together !== false} />;
}
