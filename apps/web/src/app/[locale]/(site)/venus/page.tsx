import { LabStrip } from "@/components/lab/LabStrip";
import { OracleNav } from "@/components/oracle/OracleNav";
import { HubTiles } from "@/components/ui/HubTiles";
import { VenusQuizTeaser } from "@/components/quiz/VenusQuizTeaser";
import { getSettings, sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { ELEMENT_OF, SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { HeroBackSlot, PageVideoLayer } from "@/components/ui/PageHero";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages, getUiMedia, ph } from "@/lib/site-media";
import { VenusNow } from "@/components/sky/VenusNow";
import { ZodiacRing } from "@/components/venus/ZodiacRing";
import { available } from "@/lib/catalog";
import { productImage } from "@/lib/media";
import { PALETTES } from "@/lib/style";
import { VenusCompat } from "@/components/venus/VenusCompat";
import { VenusSelf } from "@/components/venus/VenusSelf";
import { venusNow } from "@/lib/sky";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Guide" });
  return { title: t("metaTitle"), description: t("lead") };
}

export const revalidate = 3600;

export default async function GuideIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("venus"))) notFound();
  const { looks: GUIDE_LOOKS, pages: { venus: venusCover } } = await getSiteImages();
  const t = await getTranslations("Guide");
  const tStyle = await getTranslations("Style");
  const tc = await getTranslations("Calculator");
  const { signs, signsIn } = await signNames();
  const [imgsV, uiV] = await Promise.all([getSiteImages(), getUiMedia()]);
  const vn = venusNow();
  const st = await getSettings();
  const grid = st.features.venusSignGrid !== false;
  const ringOn = (st.features as unknown as Record<string, boolean>).zodiacRing !== false;
  const pieces = ringOn && st.shopEnabled ? await available() : [];
  const tr = await getTranslations("ZodiacRing");
  return (
    <>
      <header className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <HeroBackSlot />
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image src={venusCover} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover opacity-40" />
          <PageVideoLayer page="venus" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/70 to-[#0C0B0D]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-transparent to-transparent" />
        </div>
        <CosmicBackdrop wheel="right" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-6 pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="col-span-12 md:col-span-8">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display text-[clamp(3.2rem,8.5vw,8.5rem)] leading-[0.86] tracking-[-0.035em]">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
          </div>
          <div className="col-span-12 flex flex-col justify-end gap-8 md:col-span-4">
            <p className="hov-rise text-[15px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
            <VenusSelf
              t={{
                kicker: t("selfKicker"), title: t.raw("selfTitle") as string, meta: t.raw("selfMeta") as string, sunMoon: t.raw("selfSunMoon") as string,
                wardrobe: t("selfWardrobe"), recalc: t("selfRecalc"), formKicker: t("selfFormKicker"), formLead: t("selfFormLead"),
                date: t("selfDate"), time: t("selfTime"), optional: t("selfOptional"), city: t("selfCity"),
                cityPlaceholder: tc("form.cityPlaceholder"), cityNone: tc("form.cityNone"), cityHint: tc("form.cityHint"),
                reveal: t("selfReveal"), needDate: t("selfNeedDate"),
              }}
              signs={signs}
              signsIn={signsIn}
              elements={{ fire: tc("elements.fire"), earth: tc("elements.earth"), air: tc("elements.air"), water: tc("elements.water") }}
              elementOf={ELEMENT_OF as Record<string, string>}
              emblems={imgsV.emblems as Record<string, string | import("next/image").StaticImageData | undefined>}
            />
          </div>
        </div>
        {/* Twelve signs as a quick rail, drifting slowly; each opens its chapter. */}
        <nav className="relative border-t border-white/10" aria-label={t("kicker")}>
          <div className={grid ? "mx-auto grid max-w-[1440px] grid-cols-4 gap-x-1 gap-y-4 px-4 py-6 sm:grid-cols-6 md:flex md:justify-between md:px-6 md:py-5" : "hov-noscrollbar mx-auto flex max-w-[1440px] gap-2 overflow-x-auto px-6 py-5 md:justify-between"} data-lenis-prevent>
            {SIGNS.map((s, i) => (
              <Link key={s} href={`/venus/${s}`} className="group flex min-w-0 shrink-0 flex-col items-center gap-2 px-1 text-[#EDE6DA]/70 md:px-2 transition hover:text-[#C9A46A]" style={{ ["--r" as string]: "0deg", animationDelay: `${i * 0.4}s` }}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 transition duration-500 group-hover:scale-110 group-hover:border-[#C9A46A]/60 group-hover:bg-[#C9A46A]/10">
                  <SignGlyph sign={s} large className="h-7 w-7 text-[#C9A46A]" />
                </span>
                <span className="max-w-full truncate font-mono text-[9px] tracking-[0.16em] uppercase">{signs[s]}</span>
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <OracleNav current="/venus" />

      <section className="mx-auto max-w-[1440px] px-6 pt-16 md:pt-20">
        <VenusNow v={vn} emblem={imgsV.emblems[vn.sign]} signs={signs} signsIn={signsIn} />
      </section>
      {ringOn && (
        <section className="mx-auto max-w-[1440px] px-4 pt-16 sm:px-6 md:pt-20">
          <ZodiacRing
            items={SIGNS.map((s) => ({
              sign: s, name: signs[s], archetype: tStyle(`${s}.archetype`), fabrics: tStyle(`${s}.fabrics`), signature: tStyle(`${s}.signature`),
              palette: PALETTES[s], emblem: imgsV.emblems[s] as string | import("next/image").StaticImageData | undefined,
              pieces: pieces.filter((p) => p.venus[0] === s).concat(pieces.filter((p) => p.venus[0] !== s && p.venus.includes(s))).slice(0, 3).map((p) => ({ slug: p.slug, title: p.title, image: productImage(p) })),
            }))}
            labels={{ title: tr("title"), lead: tr("lead"), prev: tr("prev"), next: tr("next"), colours: tr("colours"), fabrics: tr("fabrics"), signature: tr("signature"), pieces: tr("pieces"), open: tr("open"), hint: tr("hint") }}
          />
        </section>
      )}
      <section id="compat" className="mx-auto max-w-[1440px] scroll-mt-[calc(var(--hov-header-h)+16px)] px-6 pt-16 md:pt-20">
        <VenusCompat signs={signs} cover={uiV["decor.coupes"]} />
        <VenusQuizTeaser className="mt-10" />
      </section>
      <section className="mx-auto max-w-[1440px] px-6 pt-20">
        <ol className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {SIGNS.map((s, i) => (
            <li key={s}>
              <Link href={`/venus/${s}`} className="group block" data-cursor="view">
                <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 4) * 80}ms` }}>
                  <Image src={GUIDE_LOOKS[s]!} alt="" fill placeholder={ph(GUIDE_LOOKS[s]!)} sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 font-mono text-[10px] tracking-[0.2em] text-white/70">{NUMERALS[i]}</span>
                  <SignGlyph sign={s} large className="absolute top-3 right-3 h-9 w-9 text-[#C9A46A]" />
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
      <LabStrip className="py-16 md:py-24" />
      <HubTiles hub="venus" here={"/venus"} />
    </>
  );
}
