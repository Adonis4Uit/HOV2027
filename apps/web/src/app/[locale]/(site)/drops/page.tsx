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
import { DROP_CAPSULES } from "@/lib/imagery";
import { upcomingIngresses } from "@/lib/transit";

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
  if (!(await getSettings()).shopEnabled) return <ShopClosed />;
  const t = await getTranslations("Drops");
  const td = await getTranslations("Home.drop");
  const lang = await getLocale();
  const { signs, signsIn } = await signNames();
  const drops = upcomingIngresses(3);
  const fmt = new Intl.DateTimeFormat(lang, { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Warsaw" });
  return (
    <>
      <header className="bg-plum text-[#F4EFE6]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-6 pt-16 pb-20 md:pt-24">
          <div className="col-span-12 md:col-span-8">
            <p className="hov-rise text-[11px] tracking-[0.32em] uppercase opacity-70">{t("kicker")}</p>
            <h1 className="mt-6 font-display text-[clamp(3.2rem,8vw,8rem)] leading-[0.88] tracking-[-0.03em]">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal">{t("title2")}</em></span>
            </h1>
          </div>
          <p className="hov-rise col-span-12 self-end text-[15px] leading-relaxed opacity-80 [animation-delay:300ms] md:col-span-4">{t("lead")}</p>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-6">
        {drops.map((d, i) => {
          const img = DROP_CAPSULES[d.sign];
          return (
            <section key={d.date} className="grid grid-cols-12 items-center gap-6 border-b border-hairline py-16 md:py-24">
              <div className={`relative col-span-12 aspect-[4/5] overflow-hidden md:col-span-5 ${i % 2 ? "md:order-2 md:col-start-8" : ""}`} data-reveal="curtain">
                {img ? (
                  <Image src={img} alt="" fill placeholder="blur" sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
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
                  <p className="mt-3 text-3xl md:text-4xl">
                    <Countdown to={d.date} units={{ d: "d", h: "h", m: "m", s: "s" }} />
                  </p>
                  <Button href={`/venus/${d.sign}`} variant="outline" className="mt-8">
                    {signs[d.sign]} · {t("notify")}
                  </Button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
