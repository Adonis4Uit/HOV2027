import { pageMeta } from "@/lib/page-meta";
import { LabStrip } from "@/components/lab/LabStrip";
import { Pillars } from "@/components/portrait/Pillars";
import { VenusWorld } from "@/components/venus/VenusWorld";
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
import { VenusSheet } from "@/components/venus/VenusSheet";
import { pageOn } from "@/lib/places";
import { sheetData } from "@/lib/venus-sheet";
import { Icon } from "@/components/icons/Icon";
import { VenusSelf } from "@/components/venus/VenusSelf";
import { venusNow } from "@/lib/sky";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { HouseDivider } from "@/components/ui/HouseDivider";
import { VenusBannerBig, VenusBannerLine, VenusBannerTile } from "@/components/venus/VenusBanner";
import { TurningBall } from "@/components/sky/SkyToday";
import { PopUpBook } from "@/components/venus/PopUpBook";
import { Pigments } from "@/components/play/Pigments";
import { VenusStar } from "@/components/sky/VenusStar";
import { venusStarYear } from "@/lib/venus-star";
import { VenusPerfume } from "@/components/astrology/VenusPerfume";
import { getOracle } from "@/lib/oracle";
import { applyArcanaPatches, pickLang } from "@/lib/tarot";


const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Guide" });
  return pageMeta(t("metaTitle"), t("lead"), locale);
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
  const st = await getSettings("venus");
  const grid = st.features.venusSignGrid !== false;
  const ringOn = (st.features as unknown as Record<string, boolean>).zodiacRing !== false;
  const pieces = ringOn && st.shopEnabled ? await available(locale) : [];
  const tr = await getTranslations("ZodiacRing");
  // The richer page (23/12): what is about Venus elsewhere in the house, and small bridges between one block and the next.
  const f = st.features, v = await getTranslations("VenusPage"), sec = st.sections, more = f.venusMore !== false, bridges = f.venusBridges !== false, day = new Date();
  const empress = bridges && sec.tarot ? applyArcanaPatches((await getOracle()).patches.tarot).find((a) => a.n === 3) : null;
  const sheetOn = f.styleSheet !== false, [sd, tsh, ttm, tfa] = await Promise.all([sheetOn ? sheetData(locale) : null, getTranslations("Sheet"), getTranslations("TwoMinutes"), getTranslations("Famous")]);
  const chapters = [...(sheetOn ? ["sheet"] : []), "signs", ...(more && f.pigments !== false ? ["pigments"] : []), ...(ringOn ? ["ring"] : []), ...(more && f.perfume !== false ? ["scent"] : []), "now", ...(more && f.popUpBook !== false ? ["book"] : []), "compat", ...(more && f.venusStar !== false ? ["star"] : []), ...(f.venusWorld !== false ? ["world"] : [])].map((id) => ({ id, label: v(`nav.${id}` as "nav.now") }));
  const box = "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-16 md:pt-24";
  return (
    <>
      <header className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <HeroBackSlot />
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image src={venusCover} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover object-[60%_30%] opacity-40" />
          <PageVideoLayer page="venus" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/70 to-[#0C0B0D]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-transparent to-transparent" />
        </div>
        <CosmicBackdrop wheel="right" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 gap-6 hov-x pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="col-span-12 lg:col-span-8">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display hov-h1-cover">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
          </div>
          <div className="col-span-12 flex flex-col justify-end gap-8 md:max-lg:max-w-xl lg:col-span-4">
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
          <div className={grid ? "mx-auto grid max-w-[1440px] grid-cols-4 gap-x-1 gap-y-4 hov-x py-6 sm:grid-cols-6 md:flex md:justify-between md:py-5" : "hov-noscrollbar mx-auto flex max-w-[1440px] gap-2 overflow-x-auto hov-x py-5 md:justify-between"} data-lenis-prevent>
            {SIGNS.map((s, i) => (
              <Link key={s} href={`/venus/${s}`} className="group flex min-w-0 shrink-0 flex-col items-center gap-2 px-1 text-[#EDE6DA]/70 md:px-2 transition hover:text-[#C9A46A]" style={{ ["--r" as string]: "0deg", animationDelay: `${i * 0.4}s` }}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 transition duration-500 group-hover:scale-110 group-hover:border-[#C9A46A]/60 group-hover:bg-[#C9A46A]/10">
                  <SignGlyph sign={s} large className="h-7 w-7 text-[#C9A46A]" />
                </span>
                <span className="max-w-full truncate font-mono text-[11px] tracking-[0.09em] uppercase">{signs[s]}</span>
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <OracleNav current="/venus" />
      {f.pageNav !== false && <SignChapterNav items={chapters} />}

      {/* Venus and dressing first (owner's request, 23/12): the style sheet, the twelve looks, the colours; then the sky. */}
      {sheetOn && sd && (
        <section id="sheet" className="mx-auto max-w-[1200px] scroll-mt-32 hov-x pt-12 md:pt-20">
          <h2 className="font-display text-[clamp(2.3rem,6vw,4.4rem)] leading-[0.96]">{tsh("title")}</h2>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{tsh("lead")}</p>
          <VenusSheet className="mt-8" traits={sd.traits} pics={sd.pics} signs={signs} signsIn={signsIn} shop={st.shopEnabled} />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {([["/venus/two-minutes", ttm("title"), "moon", f.twoMinutes], ["/venus/famous", tfa("band"), "users", f.famousVenus], ["/venus/style", tsh("whenTitle"), "star", true]] as const).filter((x) => x[3] !== false).map(([href, n, ic]) => (
              <Link key={href} href={href} className="group flex min-h-[72px] items-center gap-4 rounded-2xl border border-hairline bg-surface px-5 py-4 transition-colors hover:border-gold"><Icon name={ic} className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1 font-display text-xl leading-tight">{n}</span><Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" /></Link>
            ))}
          </div>
        </section>
      )}
      <HouseDivider className="pt-16 md:pt-24" />
      {pageOn("/portrait", f) && <Pillars cta className="mx-auto max-w-[1200px] hov-x pt-16 md:pt-24" />}
      <section id="signs" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-14">
        <ol className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {SIGNS.map((s, i) => (
            <li key={s}>
              <Link href={`/venus/${s}`} className="group block" data-cursor="view">
                <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 4) * 80}ms` }}>
                  <Image src={GUIDE_LOOKS[s]!} alt="" fill placeholder={ph(GUIDE_LOOKS[s]!)} sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 font-mono text-[11px] tracking-[0.16em] text-white/70">{NUMERALS[i]}</span>
                  <SignGlyph sign={s} large className="absolute top-3 right-3 h-9 w-9 text-[#C9A46A]" />
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-none transition-[font-style] group-hover:italic">{signs[s]}</p>
                    <p className="mt-2 text-[11px] tracking-[0.19em] text-white/70 uppercase">
                      {tStyle(`${s}.archetype`)} · {tc(`elements.${ELEMENT_OF[s]}`)}
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      {more && f.pigments !== false && <section id="pigments" className={box}><Pigments /></section>}
      {bridges && (st.shopEnabled || st.lab.wheel || st.lab.palette) && (
        <div className={box}>{st.shopEnabled ? <VenusBannerLine href="/shop/colours" title={v("shop.t")} text={v("shop.x")} cta={v("shop.c")} image={GUIDE_LOOKS[vn.sign]} className="mx-auto max-w-3xl" /> : <VenusBannerLine href="/wardrobe" title={v("wardrobe.t")} text={v("wardrobe.x")} cta={v("wardrobe.c")} image={GUIDE_LOOKS[vn.sign]} className="mx-auto max-w-3xl" />}</div>
      )}
      {ringOn && (
        <section id="ring" className={box}>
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
      {bridges && sec.calculator && (
        <div className={box}><VenusBannerBig href="/calculator" kicker={v("passport.k")} title={v("passport.t")} text={v("passport.x")} cta={v("passport.c")} art={<TurningBall map="venus_atmosphere.jpg" seconds={26} className="w-40 sm:w-56" />} /></div>
      )}
      {more && f.perfume !== false && (
        <section id="scent" className={`${box} grid items-center gap-8 md:grid-cols-2 md:gap-14`}>
          <div><h2 className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[0.98]">{v("scentT")}</h2><p className="mt-4 max-w-md text-[16px] leading-relaxed text-muted">{v("scentX", { sign: signsIn[vn.sign] ?? "" })}</p></div>
          <VenusPerfume sign={vn.sign} className="mx-auto w-full max-w-xl" />
        </section>
      )}
      {bridges && (
        <div className={`${box} grid grid-cols-2 gap-3 sm:gap-5`}>
          <VenusBannerTile href="/date-night" title={v("date.t")} text={v("date.x")} cta={v("date.c")} image={uiV["decor.coupes"]} />
          <VenusBannerTile href="/gifts" title={v("gifts.t")} text={v("gifts.x")} cta={v("gifts.c")} image={GUIDE_LOOKS.libra} />
        </div>
      )}
      <HouseDivider className="pt-16 md:pt-24" />
      <section id="now" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-14 md:pt-20">
        <VenusNow v={vn} emblem={imgsV.emblems[vn.sign]} signs={signs} signsIn={signsIn} />
      </section>
      {more && f.popUpBook !== false && <>
        <HouseDivider className="pt-16 md:pt-24" />
        <section id="book" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-12 md:pt-16"><PopUpBook /></section>
      </>}
      {empress && <div className={box}><VenusBannerLine href="/tarot/3" title={v("tarot.t", { card: empress.title[pickLang(locale)] })} text={v("tarot.x")} cta={v("tarot.c")} image={empress.image} tall className="mx-auto max-w-3xl" /></div>}
      <section id="compat" className="mx-auto max-w-[1440px] scroll-mt-[calc(var(--hov-header-h)+16px)] hov-x pt-16 md:pt-20">
        {f.coupleCompat !== false && <VenusCompat signs={signs} cover={uiV["decor.coupes"]} />}
        <VenusQuizTeaser className={f.coupleCompat !== false ? "mt-10" : ""} />
      </section>
      {more && f.venusStar !== false && <section id="star" className={box}><VenusStar year={venusStarYear(day)} from={day.toISOString()} /></section>}
      {bridges && sec.astrology && (
        <div className={`${box} grid grid-cols-2 gap-3 !pt-5 sm:gap-5`}>
          <VenusBannerTile href="/astrology/planets/venus" title={v("rose.t")} text={v("rose.x")} cta={v("rose.c")} image={uiV["planet.venus"]} badge />
          <VenusBannerTile href="/astrology#atlas" title={v("atlas.t")} text={v("atlas.x")} cta={v("atlas.c")} image={uiV["decor.orrery"]} badge />
        </div>
      )}
      {f.venusWorld !== false && <VenusWorld className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28" />}
      <LabStrip className="py-16 md:py-24" />
      <HubTiles hub="venus" here={"/venus"} />
    </>
  );
}
