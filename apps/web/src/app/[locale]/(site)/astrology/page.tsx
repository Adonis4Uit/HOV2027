import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { Orbits } from "@/components/ui/Orbits";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import type { SectionKey } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { getSiteImages, ph, type Img } from "@/lib/site-media";
import { BODY_GLYPH, skyNow } from "@/lib/sky";
import { ARCANA, placeholderFor } from "@/lib/tarot";

/** The planets move: refresh the page every hour. */
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Astrology" });
  return { title: t("metaTitle"), description: t("lead") };
}

const TOOLS: { key: SectionKey; href: string; icon: IconName }[] = [
  { key: "venus", href: "/venus", icon: "venus" },
  { key: "calculator", href: "/calculator", icon: "calculator" },
  { key: "matrix", href: "/matrix", icon: "matrix" },
  { key: "tarot", href: "/tarot", icon: "tarot" },
  { key: "numerology", href: "/numerology", icon: "numerology" },
  { key: "readings", href: "/readings", icon: "reading" },
];

export default async function AstrologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.sections.astrology) notFound();
  const t = await getTranslations("Astrology");
  const { signs } = await signNames();
  const imgs = await getSiteImages();
  const sky = skyNow();
  const phases = t.raw("phases") as string[];
  const tools = TOOLS.filter((x) => settings.sections[x.key]);
  const toolImage: Partial<Record<SectionKey, Img | undefined>> = {
    venus: imgs.looks.libra,
    calculator: imgs.portraits.taurus,
    matrix: ARCANA[16]?.image,
    tarot: ARCANA[2]?.image,
    numerology: imgs.stills.virgo,
    readings: imgs.oracle.scorpio,
  };

  return (
    <>
      {/* ——— Hero ——— */}
      <header className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <CosmicBackdrop wheel="right" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 px-6 pt-16 pb-16 md:pt-24 md:pb-24">
          <div className="col-span-12 lg:col-span-7">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display text-[clamp(3.2rem,8.5vw,8.5rem)] leading-[0.86] tracking-[-0.035em]">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
            <p className="hov-rise mt-8 max-w-xl text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
            <div className="hov-rise mt-10 flex flex-wrap gap-3 [animation-delay:400ms]">
              {settings.sections.calculator && (
                <Link href="/calculator" className="inline-flex h-12 items-center gap-3 bg-[#EDE6DA] px-8 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]">
                  <Icon name="calculator" className="h-4 w-4" /> {t("ctaPassport")}
                </Link>
              )}
              <a href="#sky" className="inline-flex h-12 items-center gap-3 border border-[#EDE6DA]/30 px-8 text-[11px] tracking-[0.24em] uppercase transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]">
                <Icon name="moon" className="h-4 w-4" /> {t("ctaSky")}
              </a>
            </div>
          </div>
          <div className="col-span-12 text-[#EDE6DA] lg:col-span-5">
            <Orbits className="mx-auto w-full max-w-[560px]" label />
          </div>
        </div>
      </header>

      {/* ——— The sky today ——— */}
      <section id="sky" className="scroll-mt-24 border-b border-hairline">
        <div className="mx-auto max-w-[1440px] px-6 py-20 md:py-28">
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 md:col-span-5">
              <p className="flex items-center gap-2 text-[11px] tracking-[0.3em] text-muted uppercase">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-gold" /></span>
                {t("skyKicker")}
              </p>
              <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("skyTitle")}</h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">{t("skyLead")}</p>
            </div>
            {/* Moon phase */}
            <div className="col-span-12 flex items-center gap-6 md:col-span-6 md:col-start-7 md:justify-end">
              <MoonDisc angle={sky.moon.angle} />
              <div>
                <p className="text-[10px] tracking-[0.28em] text-muted uppercase">{t("moonTitle")}</p>
                <p className="mt-2 font-display text-3xl leading-tight">{phases[sky.moon.step]}</p>
                <p className="mt-1 font-mono text-xs text-muted">{t("moonLit", { n: Math.round(sky.moon.illumination * 100) })}</p>
              </div>
            </div>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-4" data-stagger>
            {sky.planets.map((p, i) => (
              <li key={p.body} className="group relative bg-bg p-6 transition-colors hover:bg-surface" style={{ ["--i" as string]: i }}>
                <div className="flex items-start justify-between gap-4">
                  <span className={`font-display text-4xl leading-none ${p.body === "Venus" ? "text-gold" : ""}`}>{BODY_GLYPH[p.body]}{"︎"}</span>
                  <Link href={`/venus/${p.sign}`} aria-label={signs[p.sign]} className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline transition-transform duration-700 group-hover:rotate-[30deg] group-hover:border-gold">
                    <SignGlyph sign={p.sign} large className="h-8 w-8 text-gold" />
                  </Link>
                </div>
                <p className="mt-6 text-[10px] tracking-[0.28em] text-muted uppercase">{t(`bodies.${p.body}`)}</p>
                <p className="mt-1 font-display text-2xl leading-tight">
                  {signs[p.sign]} <span className="font-mono text-sm text-muted">{p.degree}°{String(p.minutes).padStart(2, "0")}′</span>
                </p>
                {p.retro && <p className="mt-2 inline-block border border-plum/40 px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] text-plum uppercase dark:border-gold/40 dark:text-gold">℞ {t("retro")}</p>}
                <p className="mt-4 text-sm leading-relaxed text-muted">{t(`rules.${p.body}`)}</p>
              </li>
            ))}
            <li className="hidden bg-[#0C0B0D] p-6 text-[#EDE6DA] lg:block">
              <Orbits className="h-full w-full opacity-80" />
            </li>
          </ol>
        </div>
      </section>

      {/* ——— Tools ——— */}
      {tools.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-6 py-20 md:py-28">
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("toolsKicker")}</p>
          <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("toolsTitle")}</h2>
          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((x, i) => {
              const src = toolImage[x.key];
              return (
                <Link key={x.key} href={x.href} className="group relative block overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]" data-cursor="view">
                  <div className="relative aspect-[4/5]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 3) * 90}ms` }}>
                    {src && <Image src={src} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" placeholder={ph(src)} className="object-cover opacity-80 transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/40 to-transparent" />
                    <span className="absolute top-5 left-5 font-mono text-[10px] tracking-[0.24em] text-[#EDE6DA]/60">0{i + 1}</span>
                    <span className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#EDE6DA]/25 backdrop-blur transition-colors group-hover:border-[#C9A46A] group-hover:text-[#C9A46A]">
                      <Icon name={x.icon} className="h-5 w-5" />
                    </span>
                    <div className="absolute inset-x-6 bottom-6">
                      <p className="font-display text-[clamp(1.8rem,2.6vw,2.4rem)] leading-none transition-[font-style] group-hover:italic">{t(`tools.${x.key}.title`)}</p>
                      <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#EDE6DA]/70">{t(`tools.${x.key}.text`)}</p>
                      <p className="mt-5 inline-flex items-center gap-3 border-b border-[#C9A46A] pb-1 text-[11px] tracking-[0.28em] uppercase transition-[gap] group-hover:gap-5">
                        {t("open")} <Icon name="arrow" className="h-4 w-4" />
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ——— Emblem wheel ——— */}
      {settings.sections.venus && (
        <section className="relative overflow-hidden bg-[#0C0B0D] py-20 text-[#EDE6DA] md:py-28">
          <CosmicBackdrop wheel="none" tone="gold" />
          <div className="relative mx-auto max-w-[1440px] px-6 text-center">
            <p className="text-[11px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("wheelKicker")}</p>
            <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95]" data-reveal="mask">{t("wheelTitle")}</h2>
            <p className="mx-auto mt-5 max-w-md text-[15px] text-[#EDE6DA]/65">{t("wheelLead")}</p>
            <div className="relative mx-auto mt-14 aspect-square w-full max-w-[640px]">
              <div className="hov-spin-slow absolute inset-0" style={{ animationDuration: "160s" }}>
                {SIGNS.map((s, k) => {
                  const a = (k / 12) * 360;
                  return (
                    <div key={s} className="absolute top-1/2 left-1/2 h-[18%] w-[18%]" style={{ transform: `translate(-50%, -50%) rotate(${a}deg) translateY(-205%) rotate(-${a}deg)` }}>
                      <div className="hov-spin-rev h-full w-full" style={{ animationDuration: "160s" }}>
                        <Link href={`/venus/${s}`} className="group block h-full w-full" aria-label={signs[s]}>
                          <SignGlyph sign={s} variant="emblem" className="h-full w-full transition-transform duration-500 group-hover:scale-125" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="absolute inset-[30%] flex items-center justify-center rounded-full border border-[#C9A46A]/25">
                <div className="relative h-[70%] w-[70%] overflow-hidden rounded-full">
                  <Image src={ARCANA[2]!.image} alt="" fill sizes="200px" placeholder={placeholderFor(ARCANA[2]!.image)} className="object-cover opacity-80" />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ——— Personal ——— */}
      <section className="mx-auto max-w-[1100px] px-6 pt-20 text-center md:pt-28">
        <Icon name="venus" className="mx-auto h-10 w-10 text-gold" />
        <h2 className="mt-6 font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-tight">{t("meTitle")}</h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{t("meText")}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/account/profile" className="inline-flex h-12 items-center gap-3 bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("meCta")}</Link>
          <Link href="/register" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("guestCta")}</Link>
        </div>
      </section>
    </>
  );
}

/** The Moon drawn at its phase: a lit disc with the shadow sliding across it. */
function MoonDisc({ angle }: { angle: number }) {
  // angle 0 = new, 180 = full. The terminator is an ellipse whose width follows cos(angle).
  const k = Math.cos((angle * Math.PI) / 180); // 1 new → -1 full
  const waxing = angle < 180;
  const rx = Math.abs(k) * 40;
  const litRight = waxing;
  const d = [
    "M 50 10",
    `A 40 40 0 0 ${litRight ? 1 : 0} 50 90`,
    `A ${rx} 40 0 0 ${(k > 0) === litRight ? 0 : 1} 50 10`,
    "Z",
  ].join(" ");
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" aria-hidden>
      <defs>
        <radialGradient id="hov-moon" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFF6DE" />
          <stop offset="100%" stopColor="#D9C08B" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="40" fill="currentColor" className="text-ink/10" />
      <path d={d} fill="url(#hov-moon)" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeOpacity="0.25" className="text-gold" />
    </svg>
  );
}
