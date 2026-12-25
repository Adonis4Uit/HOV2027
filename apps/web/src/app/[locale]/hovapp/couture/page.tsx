import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppTarot } from "@/components/hovapp/AppUnlocks";
import { HouseDeck } from "@/components/matrix/OracleProvider";
import { NightSpread } from "@/components/play/NightSpread";
import { CelticCross } from "@/components/tarot/CelticCross";
import { ThemeSpreads } from "@/components/tarot/ThemeSpreads";
import { TwoCards } from "@/components/tarot/TwoCards";
import { RoomLinks } from "@/components/tarot-room/LibraryParts";
import { RoomDoor } from "@/components/tarot-room/RoomDoor";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 3600;
/** HOV APP › Tarot Couture: the same rooms as /tarot/couture. */
export default async function AppCouture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-couture"), f = s.features;
  if (!pageOn("/hovapp/couture", f, s.placeOff) || !s.sections.tarot) notFound();
  const [t, ui, { signs }] = await Promise.all([getTranslations("Tarot"), getUiMedia(), signNames()]);
  return (
    <HouseDeck>
      <div className="space-y-16">
        <header className="text-center"><h1 className="font-display text-[clamp(2.6rem,10vw,4.4rem)] leading-[0.95]">Tarot Couture</h1><p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
        <RoomDoor app room="couture" rooms={s.tarotRooms} gates={s.appPlans.gates} signs={signs} image={s.tarotRooms.couture.image || undefined} />
        <section id="table" className="scroll-mt-24"><AppTarot signs={signs} cost={s.appPlans.costs.tarot} /></section>
        {f.themeSpreads !== false && <section id="themes" className="scroll-mt-24"><ThemeSpreads /></section>}
        {f.twoCards !== false && <section id="two" className="scroll-mt-24"><TwoCards /></section>}
        {f.nightSpread !== false && <section id="night" className="scroll-mt-24"><NightSpread /></section>}
        <section id="celtic-cross" className="scroll-mt-24"><CelticCross /></section>
        <RoomLinks app here="couture" couture library={pageOn("/hovapp/library", f, s.placeOff)} />
      </div>
    </HouseDeck>
  );
}
