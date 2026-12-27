import { available } from "@/lib/catalog";
import { VenusDetail } from "@/components/venus/VenusDetail";
import { detailPieces } from "@/lib/detail-pieces";
import { Moon3D } from "@/components/sky/Moon3D";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { SIGNS, ELEMENT_OF } from "@hov/astro/zodiac";
import { MyVenus } from "@/components/hovapp/MyVenus";
import { AppSphere } from "@/components/hovapp/AppSphere";
import { lonsNow, venusNow } from "@/lib/sky";
import { PopUpBook } from "@/components/venus/PopUpBook";
import { VenusStar } from "@/components/sky/VenusStar";
import { MyScent } from "@/components/astrology/MyScent";
import { venusStarYear } from "@/lib/venus-star";
import { AppCompat } from "@/components/hovapp/AppUnlocks";
import { Pillars } from "@/components/portrait/Pillars";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

export const revalidate = 3600;

/** HOV app › Venus: the sphere, your Venus, the twelve Venus signs and Venus × Venus. */
export default async function AppVenus({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tst, te, imgs, ui, { signs }, settings] = await Promise.all([getTranslations("HovApp.venus"), getTranslations("Style"), getTranslations("Shop.element"), getSiteImages(), getUiMedia(), signNames(), getSettings("app-venus")]);
  const [scenes, tas] = await Promise.all([getTranslations("Scenes"), getTranslations("Astrology")]);
  const now = new Date(), f = settings.features, more = f.venusMore !== false;
  return (
    <div className="space-y-8">
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title")}</h1>
      </header>
      {f.armillary !== false && <div className="mx-auto max-w-[420px]">
        <AppSphere {...lonsNow(now)} at={now.toISOString()} />
        <p className="mt-1 text-center text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/50 uppercase">{t("sphereHint")}</p>
      </div>}
      {settings.features.moon3d !== false && <Moon3D labels={scenes.raw("moon") as never} phases={tas.raw("phases") as string[]} signs={signs} />}
      <MyVenus emblems={imgs.emblems} />
      {pageOn("/hovapp/portrait", f) && <Pillars app cta className="pt-4" />}
      {more && f.popUpBook !== false && <PopUpBook />}
      <section>
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("twelve")}</p>
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {SIGNS.map((s, i) => (
            <li key={s} style={{ animation: `hov-app-in .6s ${i * 40}ms backwards` }}>
              <Link href={`/hovapp/venus/${s}`} className="group block rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center transition-all duration-500 hover:-translate-y-1 hover:border-[color:var(--app-gold)]/60">
                <span className="relative mx-auto block aspect-square w-full overflow-hidden rounded-full ring-1 ring-white/10">
                  <Image src={imgs.emblems[s]!} alt="" fill sizes="120px" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                </span>
                <span className="mt-2 block font-display text-base leading-tight">{signs[s]}</span>
                <span className="block text-[11px] tracking-[0.09em] text-[color:var(--app-ink)]/50 uppercase">{te(ELEMENT_OF[s])}</span>
                <span className="mt-1 line-clamp-1 text-[11px] text-[color:var(--app-ink)]/60 italic">{tst(`${s}.archetype`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {more && f.venusStar !== false && <VenusStar year={venusStarYear(now)} from={now.toISOString()} />}
      {more && f.perfume !== false && <section id="scent" className="scroll-mt-32"><MyScent app now={venusNow(now).sign} /></section>}
      {f.venusDetail !== false && <section id="detail" className="scroll-mt-32"><VenusDetail app pieces={settings.shopEnabled ? detailPieces(await available(locale)) : []} /></section>}
      {f.coupleCompat !== false && <section id="compat" className="scroll-mt-32 rounded-3xl border border-white/10 bg-white/[0.02] p-2">
        <AppCompat signs={signs} cover={ui["decor.coupes"]} cost={settings.appPlans.costs.compat} />
      </section>}
      <AppRelated cats={["style", "sky"]} here="/hovapp/venus" />
    </div>
  );
}
