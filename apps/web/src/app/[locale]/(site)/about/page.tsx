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
import { getSiteImages, ph } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "About" });
  return { title: t("metaTitle"), description: t("lead") };
}

const VALUE_ICONS: IconName[] = ["star", "venus", "globe", "heart"];
const PROCESS_ICONS: IconName[] = ["search", "chart", "settings", "truck"];

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.sections.about) notFound();
  const t = await getTranslations("About");
  const img = await getSiteImages();
  const chapters = t.raw("chapters") as { k: string; title: string; text: string }[];
  const values = t.raw("values") as { title: string; text: string }[];
  const numbers = t.raw("numbers") as { n: number; label: string }[];
  const process = t.raw("process") as { title: string; text: string }[];
  const chapterImages = [img.portraits.libra!, img.atelier.archive, img.looks.pisces!, img.atelier.repair];
  const c = settings.contact;

  return (
    <>
      {/* ——— Hero ——— */}
      <header className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <CosmicBackdrop wheel="left" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-10 px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="col-span-12 lg:col-span-6">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display text-[clamp(3.2rem,8vw,8rem)] leading-[0.88] tracking-[-0.035em]">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
            <p className="hov-rise mt-8 max-w-lg text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
          </div>
          <div className="col-span-12 lg:col-span-6">
            <ParallaxStack images={[img.hero, img.atelier.fitting, img.portraits.scorpio!]} />
          </div>
        </div>
      </header>

      {/* ——— Story: sticky title, chapters scrolling past ——— */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 px-6 py-24 md:py-32">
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
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-px px-6 md:grid-cols-4">
          {numbers.map((x) => (
            <div key={x.label} className="py-14 text-center md:py-20">
              <CountUp to={x.n} className="font-display text-[clamp(3.6rem,8vw,7rem)] leading-none text-plum dark:text-gold" />
              <p className="mx-auto mt-3 max-w-[16ch] text-[11px] tracking-[0.24em] text-muted uppercase">{x.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ——— Values: cards that turn on hover ——— */}
      <section className="mx-auto max-w-[1440px] px-6 py-24 md:py-32">
        <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("valuesKicker")}</p>
        <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("valuesTitle")}</h2>
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {values.map((v, i) => (
            <div key={v.title} className="group h-72 [perspective:1200px]" style={{ ["--i" as string]: i }}>
              <div className="relative h-full w-full transition-transform duration-700 ease-[var(--hov-ease)] [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] group-focus-within:[transform:rotateY(180deg)]" tabIndex={0}>
                <div className="absolute inset-0 flex flex-col justify-between border border-hairline bg-bg p-7 [backface-visibility:hidden]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 text-gold"><Icon name={VALUE_ICONS[i % 4]!} className="h-5 w-5" /></span>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.24em] text-muted">0{i + 1}</p>
                    <h3 className="mt-2 font-display text-3xl leading-tight">{v.title}</h3>
                  </div>
                </div>
                <div className="absolute inset-0 flex items-center bg-[#0C0B0D] p-7 text-[#EDE6DA] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <p className="font-display text-2xl leading-snug italic">{v.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ——— Process: a gold line drawn through four steps ——— */}
      <section className="relative overflow-hidden bg-[#0C0B0D] py-24 text-[#EDE6DA] md:py-32">
        <CosmicBackdrop wheel="none" tone="gold" />
        <div className="relative mx-auto max-w-[1440px] px-6">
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

      {/* ——— Contact ——— */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-6 pt-24 md:pt-32">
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
    </>
  );
}
