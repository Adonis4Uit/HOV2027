import { pageMeta } from "@/lib/page-meta";
import { Price } from "@/components/shop/Price";
import { pageOn } from "@/lib/places";
import { PopUpBook } from "@/components/venus/PopUpBook";
import { HeroBackSlot } from "@/components/ui/PageHero";
import { CapsuleMetals } from "@/components/venus/CapsuleMetals";
import { FabricAtelier } from "@/components/venus/FabricAtelier";
import { LooksDoor } from "@/components/venus/VenusLooks";
import { VenusSheet } from "@/components/venus/VenusSheet";
import { sheetData } from "@/lib/venus-sheet";
import { VenusTraits } from "@/components/venus/VenusTraits";
import { localTraits } from "@/lib/venus-traits-server";
import { HouseDivider } from "@/components/ui/HouseDivider";
import { Kaleidoscope } from "@/components/venus/Kaleidoscope";
import { Constellation } from "@/components/venus/Constellation";
import { MagicMirror } from "@/components/venus/MagicMirror";
import { SignGem } from "@/components/venus/SignGem";
import { sectionOn } from "@/lib/settings";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { HubTiles } from "@/components/ui/HubTiles";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SignDeepDive } from "@/components/guide/SignDeepDive";
import { VenusPerfume } from "@/components/astrology/VenusPerfume";
import { PaletteLab } from "@/components/guide/PaletteLab";
import { PiecesRail } from "@/components/guide/PiecesRail";
import { SignChapterNav } from "@/components/guide/SignChapterNav";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { ArrivalsGrid } from "@/components/home/ArrivalsGrid";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OracleCard } from "@/components/guide/OracleCard";
import { ELEMENT_ICONS, Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { available, forSign } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSiteImages, ph } from "@/lib/site-media";
import { COLOURS, PALETTES } from "@/lib/style";
import { BackLink } from "@/components/ui/BackLink";
import { Decans } from "@/components/venus/Decans";
import { ShareButton } from "@/components/ui/ShareButton";
import { SignTapestry } from "@/components/venus/SignTapestry";
import { StyleIconsBlock } from "@/components/venus/StyleIcons";
import { SignWardrobe } from "@/components/venus/SignWardrobe";
import { productImage } from "@/lib/media";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const isSign = (s: string): s is Sign => (SIGNS as readonly string[]).includes(s);

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => SIGNS.map((sign) => ({ locale, sign })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; sign: string }> }): Promise<Metadata> {
  const { locale, sign } = await params;
  if (!isSign(sign)) return {};
  const t = await getTranslations({ locale, namespace: "Shop.product" });
  const sIn = await getTranslations({ locale, namespace: "SignsIn" });
  const g = await getTranslations({ locale, namespace: "GuideSigns" });
  return pageMeta(`${t("venusIn", { sign: sIn(sign) })} · House of Venus`, g(`${sign}.intro`), locale);
}

export default async function SignPage({ params }: { params: Promise<{ locale: string; sign: string }> }) {
  const { locale, sign } = await params;
  if (!isSign(sign)) notFound();
  setRequestLocale(locale);
  if (!(await sectionOn("venus"))) notFound();
  const { looks: GUIDE_LOOKS, stills: GUIDE_STILLS, oracle: ORACLE_CARDS, portraits: VENUS_PORTRAITS, emblems: EMBLEMS } = await getSiteImages();
  const tsp = await getTranslations("SignPage");
  const tShop = await getTranslations("Shop");
  const tr = await getTranslations("SignRitual");
  const tdz = await getTranslations("Dossier");
  const tsd = await getTranslations("SignDeep");
  const t = await getTranslations("Guide");
  const tp = await getTranslations("Shop.product");
  const tStyle = await getTranslations("Style");
  const tg = await getTranslations("GuideSigns");
  const tc = await getTranslations("Calculator");
  const { signs, signsIn } = await signNames();
  const labels = await productCardLabels();
  const fmt = priceFormatter(locale);
  const i = SIGNS.indexOf(sign);
  const prev = SIGNS[(i + 11) % 12]!;
  const next = SIGNS[(i + 1) % 12]!;
  const element = ELEMENT_OF[sign];
  const stg = await getSettings("venus-sign");
  const shopOn = stg.shopEnabled;
  const wardrobeOn = (stg.features as unknown as Record<string, boolean>).signWardrobe !== false;
  const tw = await getTranslations("SignWardrobe");
  const scenes = await getTranslations("Scenes");
  const s2 = await getTranslations("Scenes2");
  const tk = await getTranslations("Constellation");
  const tt = await getTranslations("SignTapestry");
  const tapEmblem = (await getSiteImages()).emblems[sign] ?? null;
  const traits = localTraits(stg.venusTraits, sign, locale);
  const ttr = await getTranslations("Traits");
  const pieces = (await forSign(sign, locale)).slice(0, 12);
  const kin = SIGNS.filter((x) => x !== sign && ELEMENT_OF[x] === element);
  const also = (await available(locale)).filter((p) => !p.venus.includes(sign) && p.venus.some((v) => kin.includes(v))).slice(0, 8);
  const priceOf = (list: typeof pieces) => Object.fromEntries(list.map((p) => [p.slug, fmt.format(p.price)]));
  const wasOf = (list: typeof pieces) => Object.fromEntries(list.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)]));
  const RULER_DAY: Record<string, { day: number; planet: string }> = {
    aries: { day: 2, planet: "mars" }, taurus: { day: 5, planet: "venus" }, gemini: { day: 3, planet: "mercury" }, cancer: { day: 1, planet: "moon" },
    leo: { day: 0, planet: "sun" }, virgo: { day: 3, planet: "mercury" }, libra: { day: 5, planet: "venus" }, scorpio: { day: 2, planet: "mars" },
    sagittarius: { day: 4, planet: "jupiter" }, capricorn: { day: 6, planet: "saturn" }, aquarius: { day: 6, planet: "saturn" }, pisces: { day: 4, planet: "jupiter" },
  };
  const rd = RULER_DAY[sign]!;
  // 2023-01-01 was a Sunday: day n of the week in the visitor's language.
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(new Date(Date.UTC(2023, 0, 1 + rd.day, 12)));
  const capsule = tdz.raw(`capsules.${element}`) as string[];
  const rituals: { k: string; title: string; text: string; icon: "heart" | "star" | "drops" | "globe" | "calculator" | "eye" }[] = [
    { k: "love", title: tsp("love"), text: tr(`${sign}.love`), icon: "heart" },
    { k: "beauty", title: tsp("beauty"), text: tr(`${sign}.beauty`), icon: "star" },
    { k: "scent", title: tsp("scent"), text: tr(`${sign}.scent`), icon: "drops" },
    { k: "stone", title: tsp("stone"), text: tr(`${sign}.stone`), icon: "globe" },
    { k: "day", title: tsp("day"), text: tsp("dayText", { day: weekday.charAt(0).toUpperCase() + weekday.slice(1), planet: tsd(`planets.${rd.planet}`) }), icon: "calculator" },
    { k: "focus", title: tsp("focus"), text: tr(`${sign}.focus`), icon: "eye" },
  ];
  const sheetOn = stg.features.styleSheet !== false, sd = sheetOn ? await sheetData(locale) : null;
  const chapters = [
    ...(sheetOn ? [{ id: "sheet", label: tsp("nav.sheet") }] : []),
    { id: "wardrobe", label: tsp("nav.wardrobe") },
    { id: "palette", label: tsp("nav.palette") },
    { id: "fabrics", label: ttr("fabrics") },
    { id: "silhouette", label: ttr("silhouette") },
    { id: "rituals", label: tsp("nav.rituals") },
    ...(shopOn ? [{ id: "pieces", label: tsp("nav.pieces") }] : []),
    { id: "oracle", label: tsp("nav.oracle") },
    { id: "affinity", label: tsp("nav.affinity") },
  ];
  const [title1, title2] = tp.raw("venusIn").split("{sign}") as [string, string];

  return (
    <>
      {/* Hero: the look, the name, the archetype, the gilded emblem. */}
      <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 h-[640px] w-[640px] rounded-full opacity-40 blur-3xl" style={{ background: `radial-gradient(circle, ${PALETTES[sign][0]}55, transparent 65%)` }} />
        <HeroBackSlot />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6">
          <div className="col-span-12 flex flex-col justify-end gap-8 px-6 pt-10 pb-14 md:col-span-6 md:pt-16 md:pb-20">
            <p className="hov-rise flex items-center gap-3 font-mono text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">
              <Icon name={ZODIAC_ICONS[sign]} className="h-5 w-5" /> {t("chapter", { n: NUMERALS[i]! })}
            </p>
            <h1 className="font-display hov-h1-cover">
              <span className="hov-mask"><span>{title1.trim()}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{signsIn[sign]}</em></span>
              {title2 && <span className="hov-mask [--d:200ms]"><span>{title2}</span></span>}
            </h1>
            <p className="hov-rise font-display text-3xl italic [animation-delay:300ms]">{tStyle(`${sign}.archetype`)}</p>
            <p className="hov-rise max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/75 [animation-delay:380ms]">{tg(`${sign}.intro`)}</p>
            <div className="hov-rise flex flex-wrap items-center gap-4 [animation-delay:440ms]">
              {COLOURS[sign].map((hex) => (
                <span key={hex} className="h-10 w-10 rounded-full border border-[#EDE6DA]/20 transition-transform duration-500 hover:scale-125" style={{ background: hex }} title={hex} />
              ))}
              <span className="ml-2 flex items-center gap-2 text-[11px] tracking-[0.24em] text-[#EDE6DA]/60 uppercase">
                <Icon name={ELEMENT_ICONS[element]} className="h-4 w-4 text-[#C9A46A]" /> {tc(`elements.${element}`)}
              </span>
              <span className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-[#EDE6DA]/60 uppercase">
                <span className="text-[#C9A46A]">✦</span> {tr(`${sign}.stone`).split("·")[0]!.trim()}
              </span>
            </div>
          </div>
          <div className="relative col-span-12 aspect-[4/5] md:col-span-6 md:aspect-auto md:min-h-[88vh]">
            <div className="absolute inset-0 overflow-hidden" data-reveal="curtain">
              <Image src={GUIDE_LOOKS[sign]!} alt={tStyle(`${sign}.archetype`)} fill preload placeholder={ph(GUIDE_LOOKS[sign]!)} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-top" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-transparent to-transparent md:via-[#0C0B0D]/10" />
            {/* The sign's gilded emblem, floating over the seam between text and photo. */}
            <div aria-hidden className="absolute right-5 bottom-5 z-[2] w-[30%] max-w-[230px] md:right-auto md:bottom-[10%] md:left-0 md:w-[34%] md:-translate-x-1/3">
              <div className="absolute inset-[-30%] animate-[hov-spin_60s_linear_infinite] rounded-full border border-dashed border-[#C9A46A]/30" />
              <div className="absolute inset-[-12%] rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.35),transparent_65%)] blur-xl" />
              <div className="hov-float relative aspect-square">
                <Image src={EMBLEMS[sign]!} alt="" fill sizes="230px" className="object-contain drop-shadow-[0_20px_40px_rgba(201,164,106,0.5)]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <SignChapterNav items={chapters} />

      {sd && (
        <section className="mx-auto max-w-[1200px] scroll-mt-32 hov-x pt-14 md:pt-20" id="style">
          <VenusSheet fixedSign start={sign as Sign} traits={sd.traits} pics={sd.pics} signs={signs} signsIn={signsIn} shop={shopOn} />
        </section>
      )}

      <LooksDoor sign={sign as Sign} looks={pageOn("/venus/looks", stg.features, stg.placeOff)} beauty={pageOn("/venus/beauty", stg.features, stg.placeOff)} className="mx-auto max-w-[1200px] hov-x pt-12 md:pt-16" />

      {/* The wardrobe: words on the left, a bento of images on the right. */}
      <section id="wardrobe" className="mx-auto grid max-w-[1440px] scroll-mt-32 grid-cols-12 gap-x-6 gap-y-12 hov-x py-20 md:py-28">
        <div className="col-span-12 md:col-span-5 md:sticky md:top-40 md:self-start">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("wardrobe")}</p>
          <p className="mt-6 font-display text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.08] italic" data-reveal="mask">
            “{tStyle(`${sign}.essence`)}”
          </p>
          <dl className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2" data-stagger>
            {(
              [
                [tc("result.fabrics"), tStyle(`${sign}.fabrics`), "drops"],
                [t("silhouettes"), tg(`${sign}.silhouettes`), "atelier"],
                [t("eras"), tg(`${sign}.eras`), "sold"],
                [tc("result.signature"), tStyle(`${sign}.signature`), "star"],
              ] as const
            ).map(([k, v, ico], n) => (
              <div key={k} className="group border border-hairline p-5 transition-colors duration-500 hover:border-gold" style={{ ["--i" as string]: n }}>
                <Icon name={ico} className="h-5 w-5 text-gold transition-transform duration-500 group-hover:-rotate-12" />
                <dt className="mt-4 text-[11px] tracking-[0.22em] text-muted uppercase">{k}</dt>
                <dd className="mt-2 font-display text-xl leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="col-span-12 grid grid-cols-6 gap-4 md:col-span-6 md:col-start-7">
          <div className="relative col-span-6 aspect-[16/11] overflow-hidden" data-reveal="curtain">
            <Image src={GUIDE_STILLS[sign]!} alt="" fill placeholder={ph(GUIDE_STILLS[sign]!)} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-[2s] hover:scale-105" />
          </div>
          <div className="relative col-span-3 aspect-[3/4] overflow-hidden" data-reveal="curtain" style={{ ["--rd" as string]: "120ms" }}>
            <Image src={VENUS_PORTRAITS[sign]!} alt="" fill placeholder={ph(VENUS_PORTRAITS[sign]!)} sizes="25vw" className="object-cover transition-transform duration-[2s] hover:scale-105" />
          </div>
          <div className="relative col-span-3 flex aspect-[3/4] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#3b1d2c,#0C0B0D_72%)] p-6 text-center text-[#EDE6DA]" data-reveal="curtain" style={{ ["--rd" as string]: "200ms" }}>
            <div className="absolute inset-3 border border-[#C9A46A]/30" />
            <div className="hov-float relative aspect-square w-3/4">
              <Image src={EMBLEMS[sign]!} alt="" fill sizes="20vw" className="object-contain drop-shadow-[0_14px_30px_rgba(201,164,106,0.45)]" />
            </div>
            <p className="relative mt-4 font-display text-2xl text-[#F3E3BC] italic">{signs[sign]}</p>
            <p className="relative mt-1 text-[11px] tracking-[0.17em] text-[#C9A46A] uppercase">{NUMERALS[i]} · {tc(`elements.${element}`)}</p>
          </div>
          <div className="col-span-6 flex h-3 overflow-hidden">
            {PALETTES[sign].map((hex, n) => <span key={hex} style={{ background: hex, flexGrow: [6, 3, 1][n] }} />)}
          </div>
        </div>
      </section>

      {/* Wardrobe edition: colours and patterns, mixes, living fabrics, silhouette (the same block as in the passport). */}
      <div className="mx-auto max-w-[1440px] hov-x pb-16 md:pb-24"><VenusTraits from={signs[sign]} traits={traits} parts={["palette"]} anchors /></div>
      {stg.features.paletteLab !== false && <section id="lab" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pb-20 md:pb-28">
        <h2 className="font-display text-[clamp(1.8rem,3.4vw,2.8rem)] leading-none" data-reveal="mask">{tsp("paletteTitle")}</h2>
        <p className="mt-4 mb-10 max-w-xl text-sm text-muted">{tsp("paletteLead")}</p>
        <PaletteLab colors={[...PALETTES[sign]]} roles={tsp.raw("roles") as string[]} items={capsule} labels={{ formula: tsp("formula"), shuffle: tsp("shuffle"), copied: tsp("copied") }} />
      </section>}
      {stg.features.magicMirror !== false && <section id="mirror" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pb-20 md:pb-28"><MagicMirror colours={PALETTES[sign]} labels={s2.raw("mirror") as never} /></section>}
      <div className="mx-auto max-w-[1440px] hov-x pb-20 md:pb-28">
        <VenusTraits traits={traits} parts={["fabrics", "silhouette"]} anchors />
        <CapsuleMetals sign={sign} className="mt-16 md:mt-24" />
        <FabricAtelier sign={sign} className="mt-16 md:mt-24" />
        <Link href="/calculator" className="group mt-10 flex flex-col gap-2 rounded-[18px] border border-gold/50 bg-gold/5 p-6 transition-colors hover:border-gold md:flex-row md:items-center md:justify-between md:p-8">
          <span><span className="block font-display text-2xl leading-tight">{ttr("yours")} →</span><span className="mt-1 block text-sm text-muted">{ttr("yoursText")}</span></span>
        </Link>
      </div>

      {/* Rituals */}
      {stg.features.popUpBook !== false && <section id="book" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pb-20 md:pb-28"><PopUpBook sign={sign as Sign} /></section>}
      <section id="rituals" className="scroll-mt-32 bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] hov-x">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tsp("ritualsKicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.4rem)] leading-none" data-reveal="mask">{tsp("ritualsTitle")}</h2>
          <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-3" data-stagger>
            {rituals.map((r, n) => (
              <div key={r.k} className="group relative overflow-hidden bg-bg p-7 md:p-9" style={{ ["--i" as string]: n }}>
                <span aria-hidden className="absolute -top-6 -right-4 font-display text-[7rem] leading-none text-gold/[0.07] transition-transform duration-700 group-hover:-translate-y-2">0{n + 1}</span>
                <Icon name={r.icon} className="relative h-6 w-6 text-gold transition-transform duration-700 group-hover:scale-125" />
                <p className="relative mt-6 text-[11px] tracking-[0.22em] text-muted uppercase">{r.title}</p>
                <p className={`relative mt-3 leading-snug ${r.k === "scent" || r.k === "stone" ? "font-display text-2xl italic" : "font-display text-xl"}`}>{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {stg.features.signTapestry !== false && (
        <SignTapestry
          className="pt-20 md:pt-28" name={tp("venusIn", { sign: signsIn[sign] ?? sign })} emblem={tapEmblem} palette={PALETTES[sign]} story={tt(`story.${sign}`)}
          rows={[{ k: tt("fabrics"), v: tStyle(`${sign}.fabrics`) }, { k: tt("silhouettes"), v: tg(`${sign}.silhouettes`) }, { k: tt("stone"), v: tr(`${sign}.stone`) }]}
          labels={{ kicker: tt("kicker"), roll: tt("roll"), unroll: tt("unroll") }}
        />
      )}
      {stg.features.kaleidoscope !== false && <>
        <HouseDivider className="pt-20 md:pt-28" />
        <section id="kaleidoscope" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x py-14 md:py-20"><Kaleidoscope sign={sign as Sign} name={signs[sign] ?? sign} /></section>
        <HouseDivider />
      </>}
      {stg.features.constellation !== false && <section id="stars" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><Constellation sign={sign as Sign} name={signs[sign] ?? sign} labels={{ kicker: tk("kicker"), title: tk("title", { sign: signs[sign] ?? sign }), lead: tk("lead"), draw: tk("draw"), again: tk("again"), done: tk("done"), count: tk("count") }} /></section>}
      {stg.features.signGem !== false && <SignGem sign={sign as Sign} stones={Object.fromEntries(SIGNS.map((s) => [s, tr(`${s}.stone`)]))} signs={signs} signsIn={signsIn} labels={scenes.raw("gem") as never} shop={shopOn} className="pt-20 md:pt-28" />}
      {stg.features.iconsVenus !== false && <div id="icons" className="scroll-mt-32"><StyleIconsBlock sign={sign as Sign} allOn={stg.plus.tools.icons} className="pt-20 md:pt-28" /></div>}
      {/* Pieces: a rail to drag, then the pieces of the same element (only while the shop is open) */}
      {shopOn && (
      <section id="pieces" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tsp("piecesKicker")}</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.4rem)] leading-none" data-reveal="mask">{t("shopSign", { sign: signsIn[sign] })}</h2>
          </div>
          <Button href={`/shop?venus=${sign}`} variant="link">{tc("result.ctaShop", { sign: signsIn[sign] })} <span aria-hidden>→</span></Button>
        </div>
        {wardrobeOn && pieces.length > 0 && (
          <SignWardrobe
            className="mt-10"
            pieces={pieces.slice(0, 6).map((p) => ({ slug: p.slug, title: p.title, price: <Price pln={p.price} eur={p.priceEur} />, fabric: p.fabric, image: productImage(p) }))}
            labels={{ title: tw("title"), open: tw("open"), close: tw("close"), turn: tw("turn"), view: tw("view") }}
          />
        )}
        <div className="mt-10">
          <PiecesRail
            pieces={pieces}
            prices={priceOf(pieces)}
            was={wasOf(pieces)}
            signsIn={signsIn}
            labels={labels}
            hint={tsp("drag")}
            forYou={tShop("forYou")}
            extras={[
              { href: `/shop?venus=${sign}`, title: tsp("moreCta"), text: tsp("morePieces"), icon: "shop", image: GUIDE_LOOKS[sign] },
              { href: "/gifts", title: tsp("gifts"), text: tStyle(`${sign}.signature`), icon: "gift", image: GUIDE_STILLS[sign] },
              { href: "/scanner", title: tsp("scanner"), text: tStyle(`${sign}.fabrics`), icon: "scan", image: VENUS_PORTRAITS[sign] },
            ]}
          />
        </div>
        {also.length > 0 && (
          <div className="mt-24">
            <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tsp("alsoKicker")} · {tc(`elements.${element}`)}</p>
            <h3 className="mt-4 mb-10 font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-none">{tsp("alsoTitle")}</h3>
            <ArrivalsGrid pieces={also} prices={priceOf(also)} was={wasOf(also)} signsIn={signsIn} labels={labels} limit={8} />
          </div>
        )}
      </section>
      )}

      {/* Oracle card */}
      <section id="oracle" className="mt-24 scroll-mt-32 bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 hov-x py-24 md:py-32">
          <div className="col-span-12 md:col-span-5">
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("oracle")}</p>
            <h2 className="mt-6 font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-[0.95]" data-reveal="mask">
              {tStyle(`${sign}.archetype`)}
            </h2>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#EDE6DA]/70">{t("oracleLead")}</p>
            <p className="mt-10 max-w-sm border-l border-[#C9A46A]/60 pl-5 font-display text-xl leading-snug italic text-[#EDE6DA]/90">“{tStyle(`${sign}.essence`)}”</p>
          </div>
          <div className="col-span-12 flex justify-center md:col-span-6 md:col-start-7">
            <OracleCard image={ORACLE_CARDS[sign]!} title={signs[sign]} numeral={NUMERALS[i]!} icon={ZODIAC_ICONS[sign]} />
          </div>
        </div>
      </section>

      <SignDeepDive sign={sign} signIn={signsIn[sign] ?? sign} locale={locale} />

      {/* The three faces of the sign, and a way to send the chapter to someone. */}
      <section className="mx-auto max-w-[1440px] hov-x pt-20 md:pt-28">
        <VenusPerfume sign={sign as Sign} className="mx-auto max-w-xl" />
        <div className="mt-16"><Decans sign={sign} /></div>
        <div className="mt-10 flex justify-center"><ShareButton /></div>
      </section>

      {/* Previous / next sign, with their emblems. */}
      <nav className="mx-auto mt-28 grid max-w-[1440px] grid-cols-2 border-y border-hairline">
        {[
          [prev, t("prev"), "items-start text-left"],
          [next, t("next"), "items-end text-right border-l border-hairline"],
        ].map(([s, label, cls]) => (
          <Link key={label} href={`/venus/${s}`} className={`group relative flex flex-col gap-3 overflow-hidden px-6 py-10 md:py-14 ${cls}`}>
            <span aria-hidden className={`absolute top-1/2 h-40 w-40 -translate-y-1/2 opacity-10 transition-all duration-700 group-hover:scale-110 group-hover:opacity-30 ${s === prev ? "-right-8" : "-left-8"}`}>
              <Image src={EMBLEMS[s as Sign]!} alt="" fill sizes="160px" className="object-contain" />
            </span>
            <span className="font-mono text-[11px] tracking-[0.22em] text-muted uppercase">{label}</span>
            <span className="relative flex items-center gap-3 font-display text-[clamp(1.8rem,4vw,3.6rem)] leading-none transition-[font-style] group-hover:italic">
              <SignGlyph sign={s as Sign} className="h-6 w-6 text-gold" />
              {signs[s as Sign]}
            </span>
          </Link>
        ))}
      </nav>
      <div className="mx-auto max-w-[1440px] hov-x pt-10">
        <BackLink href="/venus">{t("allSigns")}</BackLink>
      </div>
      <HubTiles hub="venus" here={"/venus"} sign={sign} />
    </>
  );
}
