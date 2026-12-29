import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LiveLobby } from "@/components/live/LiveLobby";
import { livePriceOf, staffCards } from "@/lib/live-server";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export default async function AppLive({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const [s, t, team] = await Promise.all([getSettings("app-live"), getTranslations("LiveTable"), staffCards()]), f = s.features;
  if (!s.sections.tarot || !pageOn("/hovapp/live", f, s.placeOff) || (f.liveTable === false && f.fourHands === false)) notFound();
  return <div><header className="mb-9"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header><LiveLobby app team={team.filter((c) => c.live)} reader={f.liveTable !== false} two={f.fourHands !== false} cfg={s.live} payment={s.payment} price={livePriceOf(s)} ask={f.liveAsk !== false} /></div>;
}
