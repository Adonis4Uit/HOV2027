import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { venusNow } from "@/lib/sky";
import { swatchStyle } from "@/lib/venus-traits";
import { localTraits } from "@/lib/venus-traits-server";

/** Home: how your Venus dresses, with the three doors (Rising, Venus, Midheaven) and the sheet of the sign Venus is in today. */
export async function StyleSheetBand() {
  const s = await getSettings();
  if (s.features.styleSheet === false) return null;
  const locale = await getLocale();
  const [t, im, { signsIn }] = await Promise.all([getTranslations("Sheet"), getSiteImages(), signNames()]);
  const sign = venusNow().sign, tr = localTraits(s.venusTraits, sign, locale);
  const doors: [string, string, string, IconName][] = [["rising", t("doorRising"), t("doorRisingText"), "ascendant"], ["venus", t("doorVenus"), t("doorVenusText"), "venus"], ["mc", t("doorMc"), t("doorMcText"), "star"]];
  return (
    <section className="mx-auto max-w-[1440px] hov-x py-16 md:py-24">
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="font-display text-[clamp(2.5rem,6.4vw,5rem)] leading-[0.94]">{t("title")}</h2>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted">{t("lead")}</p>
          <ul className="mt-8 border-t border-hairline">
            {doors.map(([k, n, x, ic]) => (
              <li key={k} className="border-b border-hairline">
                <Link href={{ pathname: "/venus/style", query: { place: k } }} className="group flex min-h-[68px] items-center gap-4 py-3">
                  <Icon name={ic} className="h-6 w-6 shrink-0 text-gold transition-transform duration-700 group-hover:rotate-[360deg]" />
                  <span className="min-w-0 flex-1"><span className="block font-display text-2xl leading-tight">{n}</span><span className="block text-[15px] text-muted">{x}</span></span>
                  <Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <Link href={{ pathname: "/venus/style", query: { sign } }} className="group block overflow-hidden rounded-[22px] border border-black/10 bg-[#FBF7F0] text-[#1C1418] shadow-[0_40px_90px_-50px_rgba(40,15,25,.55)] transition-transform duration-700 hover:-translate-y-1">
          <span className="grid grid-cols-3 gap-1.5">
            <span className="relative col-span-2 row-span-2 block aspect-[4/5]"><Image src={im.looks[sign]!} alt="" fill sizes="(min-width:1024px) 420px, 62vw" className="object-cover object-top" /></span>
            <span className="relative block"><Image src={im.portraits[sign]!} alt="" fill sizes="(min-width:1024px) 210px, 31vw" className="object-cover" /></span>
            <span className="relative block"><Image src={im.stills[sign]!} alt="" fill sizes="(min-width:1024px) 210px, 31vw" className="object-cover" /></span>
          </span>
          <span className="block p-5 sm:p-7">
            <span className="block font-display text-3xl leading-none sm:text-4xl">{t("heading", { placement: t("doorVenus"), sign: signsIn[sign] })}</span>
            <span className="mt-4 grid grid-cols-6 gap-2">{tr.colours.slice(0, 6).map((c, i) => <span key={i} className="block h-12 rounded-lg border border-black/10 sm:h-16" style={swatchStyle(c)} />)}</span>
            <span className="mt-4 block text-[15px] leading-relaxed">{t(`signs.${sign}.pieces` as "signs.aries.pieces")}</span>
            <span className="mt-3 block text-[15px] font-medium text-[#8A6424]">{t("open")} →</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
