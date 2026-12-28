import { pageMeta } from "@/lib/page-meta";
import { SecondLife } from "@/components/shop/SecondLife";
import { HeroBackSlot } from "@/components/ui/PageHero";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { CountUp } from "@/components/ui/CountUp";
import { ParallaxStack } from "@/components/ui/ParallaxStack";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSiteImages, getUiMedia, ph } from "@/lib/site-media";
import { FlipValues } from "@/components/about/FlipValues";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "About" });
  return pageMeta(t("metaTitle"), t("lead"), locale);
}

const VALUE_ICONS: IconName[] = ["star", "venus", "globe", "heart"];
const PROCESS_ICONS: IconName[] = ["search", "chart", "settings", "truck"];

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("about"), cards = settings.features.valueCards !== false;
  if (!settings.sections.about) notFound();
  const t = await getTranslations("About"), tm = await getTranslations("Manifest"), tpr = await getTranslations("Press");
  const img = await getSiteImages();
  const [uiA, tl, tf] = await Promise.all([getUiMedia(), getTranslations("AboutTimeline"), getTranslations("AboutFaq")]);
  const chapters = t.raw("chapters") as { k: string; title: string; text: string }[];
  const values = t.raw("values") as { title: string; text: string }[];
  const numbers = t.raw("numbers") as { n: number; label: string }[];
  const process = t.raw("process") as { title: string; text: string }[];
  const chapterImages = [img.portraits.libra!, img.atelier.archive, img.looks.pisces!, img.pages.warsaw];
  const c = settings.contact;

  return (
    <>
      {/* ——— Hero ——— */}
      <header className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <CosmicBackdrop wheel="left" />
        <HeroBackSlot />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-x-6 gap-y-10 hov-x pt-10 lg:gap-x-10 pb-20 md:pt-16 md:pb-28">
          <div className="col-span-12 lg:col-span-6">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display hov-h1-cover">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
            <p className="hov-rise mt-8 max-w-lg text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
          </div>
          <div className="col-span-12 lg:col-span-6">
            <ParallaxStack images={[img.hero, img.looks.taurus!, img.portraits.scorpio!]} />
          </div>
        </div>
      </header>

      {/* ——— Story: sticky title, chapters scrolling past ——— */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 hov-x py-24 md:py-32">
        <div className="col-span-12 mb-12 md:col-span-4 md:mb-0">
          <div className="md:sticky md:top-[calc(var(--hov-header-h)+3rem)]">
            <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("storyKicker")}</p>
            <h2 className="mt-5 font-display text-[clamp(2.4rem,4.5vw,4.2rem)] leading-[0.95]" data-reveal="mask">{t("storyTitle")}</h2>
            <div className="mt-10 hidden h-px w-24 bg-gold md:block" />
          </div>
        </div>
        <ol className="col-span-12 space-y-20 md:col-span-7 md:col-start-6 md:space-y-28">
          {chapters.map((ch, i) => (
            <li key={ch.k} className="group grid grid-cols-1 items-center gap-8 sm:grid-cols-[1fr_1.1fr]">
              <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain">
                <Image src={chapterImages[i % chapterImages.length]!} alt="" fill sizes="(min-width: 768px) 25vw, 90vw" placeholder={ph(chapterImages[i % chapterImages.length]!)} className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
              </div>
              <div data-reveal="rise">
                <p className="font-display text-6xl leading-none text-gold/70 italic">{ch.k}</p>
                <h3 className="mt-4 font-display text-3xl leading-tight">{ch.title}</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-muted">{ch.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ——— Numbers ——— */}
      <section className="relative overflow-hidden border-y border-hairline bg-surface">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-px hov-x md:grid-cols-4">
          {numbers.map((x) => (
            <div key={x.label} className="py-14 text-center md:py-20">
              <CountUp to={x.n} className="font-display text-[clamp(3.6rem,8vw,7rem)] leading-none text-plum dark:text-gold" />
              <p className="mx-auto mt-3 max-w-[16ch] text-[11px] tracking-[0.24em] text-muted uppercase">{x.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ——— Values: cards that turn (tap or hover) ——— */}
      {cards && <section id="values" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x py-24 md:py-32">
        <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("valuesKicker")}</p>
        <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("valuesTitle")}</h2>
        <FlipValues values={values} icons={VALUE_ICONS as IconName[]} images={[img.stills.taurus!, img.stills.libra!, img.stills.pisces!, img.atelier.packaging]} hint={t("flipHint")} />
      </section>}

      {/* ——— Process: a gold line drawn through four steps ——— */}
      <section className="relative overflow-hidden bg-[#0C0B0D] py-24 text-[#EDE6DA] md:py-32">
        <CosmicBackdrop wheel="none" tone="gold" />
        <div className="relative mx-auto max-w-[1440px] hov-x">
          <p className="text-[11px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("processKicker")}</p>
          <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("processTitle")}</h2>
          <ol className="relative mt-16 grid grid-cols-1 gap-10 md:grid-cols-4" data-reveal="rise">
            <svg aria-hidden className="absolute top-6 left-0 hidden h-px w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 1">
              <line x1="0" y1="0.5" x2="100" y2="0.5" stroke="#C9A46A" strokeWidth="1" pathLength={1} className="hov-draw" vectorEffect="non-scaling-stroke" />
            </svg>
            {process.map((p, i) => (
              <li key={p.title} className="relative">
                <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A46A] bg-[#0C0B0D] text-[#C9A46A]"><Icon name={PROCESS_ICONS[i % 4]!} className="h-5 w-5" /></span>
                <h3 className="mt-6 font-display text-2xl">{p.title}</h3>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#EDE6DA]/65">{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ——— Timeline of the house ——— */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24 md:pt-32">
        <div className="grid items-end gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{tl("kicker")}</p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.95]" data-reveal="mask">{tl("title")}</h2>
          </div>
          {uiA["decor.trunk"] && (
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl" data-reveal="curtain">
              <Image src={uiA["decor.trunk"]} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
            </div>
          )}
        </div>
        <ol className="relative mt-14 grid gap-8 border-l border-gold/40 pl-8 md:grid-cols-4 md:border-t md:border-l-0 md:pt-10 md:pl-0" data-stagger>
          {(tl.raw("steps") as { y: string; t: string; d: string }[]).map((x, i) => (
            <li key={x.y + x.t} className="relative" style={{ ["--i" as string]: i }}>
              <span aria-hidden className="absolute top-1.5 -left-[37px] h-3 w-3 rounded-full bg-gold ring-4 ring-bg md:-top-[46px] md:left-0" />
              <p className="font-mono text-[11px] tracking-[0.2em] text-gold">{x.y}</p>
              <p className="mt-2 font-display text-2xl leading-tight">{x.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ——— Questions ——— */}
      <section className="mx-auto grid max-w-[1440px] gap-12 hov-x pt-24 md:pt-32 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{tf("kicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.95]" data-reveal="mask">{tf("title")}</h2>
          {uiA["decor.letters"] && (
            <div className="relative mt-8 hidden aspect-[4/3] overflow-hidden rounded-3xl lg:block" data-reveal="curtain">
              <Image src={uiA["decor.letters"]} alt="" fill sizes="40vw" className="object-cover" />
            </div>
          )}
        </div>
        <div className="divide-y divide-hairline border-y border-hairline">
          {(tf.raw("items") as { q: string; a: string }[]).map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl">
                {f.q}
                <span className="text-gold transition-transform duration-500 group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ——— Contact ——— */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 hov-x pt-24 md:pt-32">
        <div className="col-span-12 md:col-span-6">
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("contactKicker")}</p>
          <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("contactTitle")}</h2>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">{t("contactLead")}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            {settings.shopEnabled && <Link href="/shop" className="inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("shop")}</Link>}
            {settings.sections.calculator && <Link href="/calculator" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("calc")}</Link>}
          </div>
        </div>
        <dl className="col-span-12 grid grid-cols-1 gap-px self-end border border-hairline bg-hairline text-sm sm:grid-cols-2 md:col-span-5 md:col-start-8">
          {[
            ["mail", c.email, c.email ? `mailto:${c.email}` : ""],
            ["globe", c.address, ""],
            ["account", c.phone, c.phone ? `tel:${c.phone.replace(/\s/g, "")}` : ""],
            ["shield", c.legal_visible !== false ? [c.company, c.nip && `NIP ${c.nip}`, c.regon && `REGON ${c.regon}`].filter(Boolean).join(" · ") : "", ""],
          ]
            .filter(([, v]) => v)
            .map(([icon, v, href]) => (
              <div key={icon} className="flex items-start gap-3 bg-bg p-5">
                <Icon name={icon as IconName} className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                {href ? <a href={href} className="break-all hover:text-gold">{v}</a> : <span>{v}</span>}
              </div>
            ))}
        </dl>
      </section>
      {settings.features.manifestoPage !== false && <p className="mx-auto max-w-[1440px] hov-x pt-14 font-display text-[clamp(1.6rem,4vw,2.4rem)] leading-tight"><Link href="/about/manifesto" className="group inline-flex min-h-12 items-baseline gap-4 hover:text-gold">{tm("link")} <span aria-hidden className="transition-transform group-hover:translate-x-1.5">→</span></Link></p>}
      {settings.features.pressPage !== false && <p className="mx-auto max-w-[1440px] hov-x pt-10 text-[15px]"><Link href="/press" className="inline-flex min-h-12 items-center gap-2 border-b border-gold">{tpr("title")} <span aria-hidden>→</span></Link></p>}
      {settings.features.secondLife !== false && <SecondLife className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-24 md:pt-32" />}
      <NextPages page="about" here="/about" />
    </>
  );
}
