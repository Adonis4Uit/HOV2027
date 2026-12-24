import { Hourglass } from "@/components/extras/Hourglass";
import { NextPages } from "@/components/ui/NextPages";
import { notFound } from "next/navigation";
import { ShopClosed } from "@/components/shop/ShopClosed";
import { getSettings, sectionOn } from "@/lib/settings";
import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { Countdown } from "@/components/home/Countdown";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { signNames } from "@/lib/i18n-helpers";
import { upcomingIngresses } from "@/lib/transit";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";
import { AddToCalendar } from "@/components/ui/AddToCalendar";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Drops" });
  return { title: t("metaTitle"), description: t("lead") };
}

export default async function DropsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("drops"))) notFound();
  if (!(await getSettings("drops")).shopEnabled) return <ShopClosed />;
  const t = await getTranslations("Drops");
  const td = await getTranslations("Home.drop");
  const lang = await getLocale();
  const { signs, signsIn } = await signNames();
  const drops = upcomingIngresses(3);
  const fmt = new Intl.DateTimeFormat(lang, { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Warsaw" });
  const { pages: heroImg, drops: dropImgs } = await getSiteImages();
  return (
    <>
      <PageHero page="drops" image={heroImg.drops} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} />

      <div className="mx-auto max-w-[1440px] hov-x">
        {drops.map((d, i) => {
          const img = dropImgs[d.sign as keyof typeof dropImgs];
          return (
            <section key={d.date} className="grid grid-cols-12 items-center gap-6 border-b border-hairline py-16 md:py-24">
              <div className={`relative col-span-12 aspect-[4/5] overflow-hidden md:col-span-5 ${i % 2 ? "md:order-2 md:col-start-8" : ""}`} data-reveal="curtain">
                {img ? (
                  <Image src={img} alt="" fill placeholder={typeof img === "string" ? "empty" : "blur"} sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
                ) : (
                  <Placeholder tone="plum" className="absolute inset-0" />
                )}
              </div>
              <div className={`col-span-12 md:col-span-6 ${i % 2 ? "md:order-1" : "md:col-start-7"}`}>
                <p className="flex items-center gap-3 font-mono text-[11px] tracking-[0.24em] text-gold uppercase">
                  <Icon name={ZODIAC_ICONS[d.sign]} className="h-5 w-5" /> {i === 0 ? t("next") : t("then")} · {String(i + 1).padStart(2, "0")}
                </p>
                <h2 className="mt-6 font-display text-[clamp(2.6rem,5.6vw,5.4rem)] leading-[0.92]" data-reveal="mask">
                  {td("title", { sign: signsIn[d.sign] })}
                </h2>
                <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">{td("lead", { sign: signsIn[d.sign] })}</p>
                <div className="mt-10 border-t border-hairline pt-6">
                  <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("opens")} · {fmt.format(new Date(d.date))}</p>
                  <div className="mt-3 flex items-center gap-5">
                    {/* Venus stays about four weeks in a sign: the glass empties in that time. */}
                    {i === 0 && <Hourglass from={new Date(d.date).getTime() - 28 * 864e5} to={d.date} className="-ml-3 h-44 w-28 shrink-0" />}
                    <p className="text-3xl md:text-4xl"><Countdown to={d.date} units={{ d: "d", h: "h", m: "m", s: "s" }} /></p>
                  </div>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Button href={`/venus/${d.sign}`} variant="outline">
                      {signs[d.sign]} · {t("notify")}
                    </Button>
                    <AddToCalendar title={`House of Venus · ${td("title", { sign: signsIn[d.sign] })}`} start={d.date} description={td("lead", { sign: signsIn[d.sign] })} />
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <NextPages page="drops" here="/drops" />
    </>
  );
}
