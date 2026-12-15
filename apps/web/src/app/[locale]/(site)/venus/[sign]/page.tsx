import { sectionOn } from "@/lib/settings";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SignDeepDive } from "@/components/guide/SignDeepDive";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OracleCard } from "@/components/guide/OracleCard";
import { ELEMENT_ICONS, Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/components/ui/ProductCard";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { forSign } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSiteImages, ph } from "@/lib/site-media";
import { PALETTES } from "@/lib/style";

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
  return { title: `${t("venusIn", { sign: sIn(sign) })} · House of Venus`, description: g(`${sign}.intro`) };
}

export default async function SignPage({ params }: { params: Promise<{ locale: string; sign: string }> }) {
  const { locale, sign } = await params;
  if (!isSign(sign)) notFound();
  setRequestLocale(locale);
  if (!(await sectionOn("venus"))) notFound();
  const { looks: GUIDE_LOOKS, stills: GUIDE_STILLS, oracle: ORACLE_CARDS, portraits: VENUS_PORTRAITS } = await getSiteImages();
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
  const pieces = (await forSign(sign)).slice(0, 4);
  const [title1, title2] = tp.raw("venusIn").split("{sign}") as [string, string];

  return (
    <>
      {/* Hero: the look, the name, the archetype. */}
      <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6">
          <div className="col-span-12 flex flex-col justify-end gap-8 px-6 pt-16 pb-14 md:col-span-6 md:pt-24 md:pb-20">
            <p className="hov-rise flex items-center gap-3 font-mono text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">
              <Icon name={ZODIAC_ICONS[sign]} className="h-5 w-5" /> {t("chapter", { n: NUMERALS[i]! })}
            </p>
            <h1 className="font-display text-[clamp(3.2rem,8vw,8rem)] leading-[0.86] tracking-[-0.035em]">
              <span className="hov-mask"><span>{title1.trim()}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{signsIn[sign]}</em></span>
              {title2 && <span className="hov-mask [--d:200ms]"><span>{title2}</span></span>}
            </h1>
            <p className="hov-rise font-display text-3xl italic [animation-delay:300ms]">{tStyle(`${sign}.archetype`)}</p>
            <p className="hov-rise max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/75 [animation-delay:380ms]">{tg(`${sign}.intro`)}</p>
            <div className="hov-rise flex items-center gap-4 [animation-delay:440ms]">
              {PALETTES[sign].map((hex) => (
                <span key={hex} className="h-10 w-10 rounded-full border border-[#EDE6DA]/20" style={{ background: hex }} title={hex} />
              ))}
              <span className="ml-2 flex items-center gap-2 text-[11px] tracking-[0.24em] text-[#EDE6DA]/60 uppercase">
                <Icon name={ELEMENT_ICONS[element]} className="h-4 w-4 text-[#C9A46A]" /> {tc(`elements.${element}`)}
              </span>
            </div>
          </div>
          <div className="relative col-span-12 aspect-[4/5] md:col-span-6 md:aspect-auto md:min-h-[88vh]">
            <div className="absolute inset-0 overflow-hidden" data-reveal="curtain">
              <Image src={GUIDE_LOOKS[sign]!} alt={tStyle(`${sign}.archetype`)} fill preload placeholder={ph(GUIDE_LOOKS[sign]!)} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-top" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-transparent to-transparent md:via-[#0C0B0D]/10" />
          </div>
        </div>
      </section>

      {/* The wardrobe. */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-16 px-6 py-24 md:py-32">
        <div className="col-span-12 md:col-span-5">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("wardrobe")}</p>
          <p className="mt-6 font-display text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.08] italic" data-reveal="mask">
            “{tStyle(`${sign}.essence`)}”
          </p>
          <dl className="mt-12 grid gap-8 border-t border-hairline pt-8" data-stagger>
            {(
              [
                [tc("result.fabrics"), tStyle(`${sign}.fabrics`)],
                [t("silhouettes"), tg(`${sign}.silhouettes`)],
                [t("eras"), tg(`${sign}.eras`)],
                [tc("result.signature"), tStyle(`${sign}.signature`)],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] tracking-[0.28em] text-muted uppercase">{k}</dt>
                <dd className="mt-2 font-display text-2xl leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="col-span-12 grid grid-cols-2 gap-4 md:col-span-6 md:col-start-7">
          <div className="relative col-span-2 aspect-square overflow-hidden" data-reveal="curtain">
            <Image src={GUIDE_STILLS[sign]!} alt="" fill placeholder={ph(GUIDE_STILLS[sign]!)} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden" data-reveal="curtain" style={{ ["--rd" as string]: "120ms" }}>
            <Image src={VENUS_PORTRAITS[sign]!} alt="" fill placeholder={ph(VENUS_PORTRAITS[sign]!)} sizes="25vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-end gap-3 border border-hairline p-5">
            {PALETTES[sign].map((hex) => (
              <div key={hex} className="flex items-center gap-3">
                <span className="h-8 w-8 border border-hairline" style={{ background: hex }} />
                <span className="font-mono text-[11px] text-muted uppercase">{hex}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Oracle card. */}
      <section className="bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 px-6 py-24 md:py-32">
          <div className="col-span-12 md:col-span-5">
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("oracle")}</p>
            <h2 className="mt-6 font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-[0.95]" data-reveal="mask">
              {tStyle(`${sign}.archetype`)}
            </h2>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#EDE6DA]/70">{t("oracleLead")}</p>
          </div>
          <div className="col-span-12 flex justify-center md:col-span-6 md:col-start-7">
            <OracleCard image={ORACLE_CARDS[sign]!} title={signs[sign]} numeral={NUMERALS[i]!} icon={ZODIAC_ICONS[sign]} />
          </div>
        </div>
      </section>

      {pieces.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-6 pt-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] leading-none" data-reveal="mask">{t("shopSign", { sign: signsIn[sign] })}</h2>
            <Button href={`/shop?venus=${sign}`} variant="link">{tc("result.ctaShop", { sign: signsIn[sign] })} <span aria-hidden>→</span></Button>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
            {pieces.map((p) => (
              <ProductCard key={p.slug} product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} />
            ))}
          </div>
        </section>
      )}

      <SignDeepDive sign={sign} locale={locale} />

      {/* Previous / next sign. */}
      <nav className="mx-auto mt-28 grid max-w-[1440px] grid-cols-2 border-y border-hairline">
        {[
          [prev, t("prev"), "items-start text-left"],
          [next, t("next"), "items-end text-right border-l border-hairline"],
        ].map(([s, label, cls]) => (
          <Link key={label} href={`/venus/${s}`} className={`group flex flex-col gap-3 px-6 py-10 md:py-14 ${cls}`}>
            <span className="font-mono text-[10px] tracking-[0.28em] text-muted uppercase">{label}</span>
            <span className="flex items-center gap-3 font-display text-[clamp(1.8rem,4vw,3.6rem)] leading-none transition-[font-style] group-hover:italic">
              <Icon name={ZODIAC_ICONS[s as Sign]} className="h-6 w-6 text-gold" />
              {signs[s as Sign]}
            </span>
          </Link>
        ))}
      </nav>
      <div className="mx-auto max-w-[1440px] px-6 pt-10">
        <Link href="/venus" className="font-mono text-[11px] tracking-[0.2em] text-muted uppercase hover:text-ink">← {t("allSigns")}</Link>
      </div>
    </>
  );
}
