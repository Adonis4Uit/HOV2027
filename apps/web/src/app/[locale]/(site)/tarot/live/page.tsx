import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LiveLobby } from "@/components/live/LiveLobby";
import { HubTiles } from "@/components/ui/HubTiles";
import { livePriceOf, staffCards } from "@/lib/live-server";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "LiveTable" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}
export const dynamic = "force-dynamic";

/** /tarot/live: a reading in real time with one of us, or a spread for two people (N90). */
export default async function LivePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const [s, t, team] = await Promise.all([getSettings("live"), getTranslations("LiveTable"), staffCards()]), f = s.features;
  if (!s.sections.tarot || !pageOn("/tarot/live", f, s.placeOff) || (f.liveTable === false && f.fourHands === false)) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1440px] hov-x pt-10 md:pt-16"><h1 className="font-display text-[clamp(2.8rem,9vw,6rem)] leading-[0.94] text-balance">{t("title")}</h1><p className="mt-5 mb-10 max-w-2xl text-[18px] leading-relaxed text-muted md:mb-14">{t("lead")}</p><LiveLobby team={team.filter((c) => c.live)} reader={f.liveTable !== false} two={f.fourHands !== false} cfg={s.live} payment={s.payment} price={livePriceOf(s)} ask={f.liveAsk !== false} /></div>
      <HubTiles hub="numbers" here="/tarot/live" />
    </>
  );
}
