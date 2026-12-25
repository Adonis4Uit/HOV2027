import { pageMeta } from "@/lib/page-meta";
import { HeroBackSlot } from "@/components/ui/PageHero";
import { NextPages } from "@/components/ui/NextPages";
import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { getSiteImages, ph } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Atelier" });
  return pageMeta(t("metaTitle"), t("lead"), locale);
}

const STEP_ICONS: IconName[] = ["globe", "search", "atelier", "star"];

export default async function AtelierPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("atelier"))) notFound();
  const t = await getTranslations("Atelier");
  const steps = t.raw("steps") as { title: string; text: string }[];
  const { atelier: ATELIER_IMAGES } = await getSiteImages();
  const imgs = [ATELIER_IMAGES.archive, ATELIER_IMAGES.repair, ATELIER_IMAGES.fitting, ATELIER_IMAGES.packaging];
  return (
    <>
      <section className="relative min-h-[80svh] overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <Image src={ATELIER_IMAGES.repair} alt="" fill preload placeholder={ph(ATELIER_IMAGES.repair)} sizes="100vw" className="scale-110 object-cover opacity-60" data-parallax="0.12" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/40 to-transparent" />
        <div className="absolute inset-x-0 top-0"><HeroBackSlot /></div>
        <div className="relative mx-auto flex min-h-[80svh] max-w-[1440px] flex-col justify-end hov-x pb-16">
          <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h1 className="mt-6 max-w-[14ch] font-display hov-h1-cover">
            <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
          </h1>
          <p className="hov-rise mt-8 max-w-lg text-[15px] leading-relaxed text-[#EDE6DA]/75 [animation-delay:300ms]">{t("lead")}</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] hov-x pt-24">
        {steps.map((s, i) => (
          <div key={s.title} className="grid grid-cols-12 items-center gap-6 border-b border-hairline py-14 md:py-20">
            <span className="col-span-2 font-mono text-[11px] tracking-[0.24em] text-muted md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
            <div className="col-span-10 md:col-span-5">
              <h2 className="flex items-center gap-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-none" data-reveal="mask">
                <Icon name={STEP_ICONS[i]!} className="h-8 w-8 text-gold" />
                {s.title}
              </h2>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted" data-reveal>{s.text}</p>
            </div>
            <div className="relative col-span-12 aspect-[16/10] overflow-hidden md:col-span-5 md:col-start-8" data-reveal="curtain">
              <Image src={imgs[i]!} alt="" fill placeholder={ph(imgs[i]!)} sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
            </div>
          </div>
        ))}
      </section>
      <NextPages page="atelier" here="/atelier" />
    </>
  );
}
