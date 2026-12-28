import { pageMeta } from "@/lib/page-meta";
import { DeckFace, DeckText } from "@/components/matrix/DeckBits";
import type { Metadata } from "next";
import Image from "next/image";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { PiecesRail } from "@/components/guide/PiecesRail";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { TodayMine } from "@/components/lab/TodayMine";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { skyNow } from "@/lib/sky";
import { COLOURS, PALETTES } from "@/lib/style";
import { pickLang } from "@/lib/tarot";

export const revalidate = 1800;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Lab.today" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

/** What to wear today: the real Moon of the day read as fabrics and colours, the couture card of the day and the pieces that answer both. */
export default async function TodayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.today) notFound();
  const now = new Date();
  const sky = skyNow(now);
  const moon = sky.planets.find((p) => p.body === "Moon")!.sign as Sign;
  const el = ELEMENT_OF[moon];
  const [t, ts, { signs, signsIn }, ui, fmt, oracle, products] = await Promise.all([getTranslations("Lab.today"), getTranslations("Style"), signNames(), getUiMedia(), getFormatter(), getOracle(), settings.shopEnabled ? available(locale) : Promise.resolve([])]);
  const lang = pickLang(locale);
  // The card of the day: the same for everyone, it turns at midnight (UTC).
  const day = Math.floor(now.getTime() / 864e5);
  const card = oracle.arcana[day % oracle.arcana.length]!;
  const price = priceFormatter(locale);
  const forMoon = products.filter((p) => p.venus.includes(moon));
  const sameEl = products.filter((p) => !forMoon.includes(p) && p.venus.some((s) => ELEMENT_OF[s as Sign] === el));
  const pieces = [...forMoon, ...sameEl].slice(0, 8);
  // Three pieces for the card: the closest in colour to its palette.
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const score = (signsOf: string[]) => Math.min(...signsOf.flatMap((s) => PALETTES[s as Sign]?.map((c) => { const a = rgb(c), b = rgb(card.palette[1]); return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!); }) ?? [999]));
  const cardPieces = [...products].sort((a, b) => score(a.venus) - score(b.venus)).slice(0, 3);
  const labels = await productCardLabels();
  const prices = Object.fromEntries(products.map((p) => [p.slug, price.format(p.price)]));
  const was = Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, price.format(p.was!)]));
  return (
    <>
      <PageHero page="today" image={ui["lab.today"]!} kicker={fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long" })} title1={t("title1")} title2={t("title2")} lead={t("lead")} />
      <div className="mx-auto max-w-[1440px] space-y-20 hov-x py-16 md:py-24">
        <section className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="relative overflow-hidden rounded-[28px] bg-[#0F0C16] p-7 text-[#F3ECE0] md:p-12">
            <div aria-hidden className="absolute inset-0 opacity-50" style={{ background: `radial-gradient(70% 90% at 85% 15%, ${PALETTES[moon][1]}, transparent 65%)` }} />
            {ui[`moon.${sky.moon.step}`] && <Image src={ui[`moon.${sky.moon.step}`]!} alt="" width={220} height={220} className="absolute -top-6 -right-6 h-44 w-44 animate-[spin_120s_linear_infinite] rounded-full object-cover opacity-80 md:h-56 md:w-56" />}
            <div className="relative max-w-xl">
              <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase"><Icon name="moon" className="h-4 w-4" /> {t("moonIn")} · {t(`phase.${sky.moon.step}`)} · {Math.round(sky.moon.illumination * 100)}%</p>
              <h2 className="mt-4 flex items-center gap-3 font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95]"><Icon name={ZODIAC_ICONS[moon]} className="h-10 w-10 text-[#C6A15B]" /> {signs[moon]}</h2>
              <p className="mt-5 text-[15px] leading-relaxed text-white/80">{t(`moon.${el}`)}</p>
              <dl className="mt-7 grid gap-5 sm:grid-cols-2">
                <div><dt className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("fabrics")}</dt><dd className="mt-1.5 text-sm">{ts(`${moon}.fabrics`)}</dd></div>
                <div><dt className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("colours")}</dt><dd className="mt-2 flex gap-2">{COLOURS[moon].map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-white/15" style={{ background: c }} />)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("piece")}</dt><dd className="mt-1.5 font-display text-2xl leading-tight">{ts(`${moon}.signature`)}</dd></div>
              </dl>
              <p className="mt-6 text-xs leading-relaxed text-white/55">{t(`phaseText.${sky.moon.step < 4 ? "waxing" : sky.moon.step === 4 ? "full" : "waning"}`)}</p>
            </div>
          </div>
          <div className="space-y-4">
            <TodayMine moon={moon} signs={signs} />
            <div className="flex gap-5 rounded-3xl border border-hairline p-5">
              <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl bg-[#0C0B0D]"><DeckFace n={card.n} sizes="112px" /></div>
              <div className="min-w-0">
                <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{t("cardKicker")} · {card.numeral}</p>
                <p className="mt-2 font-display text-2xl leading-tight"><DeckText n={card.n} field="title" /></p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{card.style[lang]}</p>
                <p className="mt-2 text-xs text-muted">{card.keywords[lang].join(" · ")}</p>
                <div className="mt-3 flex gap-1.5">{card.palette.map((c) => <span key={c} className="h-5 w-5 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}</div>
              </div>
            </div>
            {cardPieces.length > 0 && (
              <div className="rounded-3xl border border-hairline p-5">
                <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{t("cardPieces")}</p>
                <ul className="mt-3 grid grid-cols-3 gap-3">
                  {cardPieces.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/shop/${p.slug}`} className="group block">
                        <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[#0C0B0D]">{productImage(p) && <Image src={productImage(p)!} alt={p.title} fill sizes="140px" className="object-cover transition duration-700 group-hover:scale-105" />}</span>
                        <span className="mt-2 line-clamp-2 text-[13px] leading-snug">{p.title}</span>
                        <span className="mt-0.5 block text-[13px] text-muted">{prices[p.slug]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
        {pieces.length > 0 && (
          <section>
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("railKicker")}</p>
            <h2 className="mt-3 mb-8 font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-[0.98]">{t("railTitle", { sign: signs[moon]! })}</h2>
            <PiecesRail pieces={pieces} prices={prices} was={was} signsIn={signsIn} labels={labels} extras={[]} hint={t("railHint")} forYou={t("forYou")} />
          </section>
        )}
      </div>
      <HubTiles hub="sky" here={"/today"} />
    </>
  );
}
