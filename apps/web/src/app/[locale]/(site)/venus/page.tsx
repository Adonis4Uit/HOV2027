import { ELEMENT_OF, SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages, ph } from "@/lib/site-media";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Guide" });
  return { title: t("metaTitle"), description: t("lead") };
}

export default async function GuideIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { looks: GUIDE_LOOKS } = await getSiteImages();
  const t = await getTranslations("Guide");
  const tStyle = await getTranslations("Style");
  const tc = await getTranslations("Calculator");
  const { signs } = await signNames();
  return (
    <>
      <header className="bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="col-span-12 md:col-span-8">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display text-[clamp(3.2rem,8.5vw,8.5rem)] leading-[0.86] tracking-[-0.035em]">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
          </div>
          <div className="col-span-12 flex flex-col justify-end gap-8 md:col-span-4">
            <p className="hov-rise text-[15px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
            <Button href="/calculator" variant="pearl" className="hov-rise w-fit [animation-delay:400ms]">
              {t("calc")}
            </Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-6 pt-20">
        <ol className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {SIGNS.map((s, i) => (
            <li key={s}>
              <Link href={`/venus/${s}`} className="group block" data-cursor="view">
                <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 4) * 80}ms` }}>
                  <Image src={GUIDE_LOOKS[s]!} alt="" fill placeholder={ph(GUIDE_LOOKS[s]!)} sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 font-mono text-[10px] tracking-[0.2em] text-white/70">{NUMERALS[i]}</span>
                  <Icon name={ZODIAC_ICONS[s]} className="absolute top-3 right-3 h-6 w-6 text-[#C9A46A]" />
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-none transition-[font-style] group-hover:italic">{signs[s]}</p>
                    <p className="mt-2 text-[10px] tracking-[0.24em] text-white/70 uppercase">
                      {tStyle(`${s}.archetype`)} · {tc(`elements.${ELEMENT_OF[s]}`)}
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
